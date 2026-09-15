import AppKit
import ApplicationServices
import Darwin
import Foundation

// Independent experiment observer. No permission requests, AX setters, input,
// foreground activation, candidate IPC, verdict or authority mutation.
final class Journal {
  private var sequence = 0
  private let session = UUID().uuidString
  private let origin = ProcessInfo.processInfo.systemUptime

  var milliseconds: Int { Int((ProcessInfo.processInfo.systemUptime - origin) * 1000) }

  func emit(_ fields: [String: Any]) {
    sequence += 1
    var row = fields
    row["version"] = 1
    row["session"] = session
    row["seq"] = sequence
    if row["ms"] == nil { row["ms"] = milliseconds }
    if row["wallMs"] == nil { row["wallMs"] = Int(Date().timeIntervalSince1970 * 1000) }
    do {
      var data = try JSONSerialization.data(withJSONObject: row, options: [.sortedKeys])
      data.append(10)
      try FileHandle.standardOutput.write(contentsOf: data)
    } catch {
      fputs(
        "{\"code\":\"JOURNAL_WRITE_FAILED\",\"reason\":\"Preserve incomplete output; no retry\"}\n",
        stderr)
      exit(1)
    }
  }
}

final class Monitor: NSObject {
  let journal: Journal
  let codeBundle: String
  let candidateBundle: String
  private var known: [pid_t: [String: Any]] = [:]
  private var observations: [NSObjectProtocol] = []
  private var runningObservation: NSKeyValueObservation?
  private var axObserver: AXObserver?
  private var observedPID: pid_t?
  private var windows: [AXUIElement] = []
  private var baseline = true
  private var timer: Timer?

  init(journal: Journal, codeBundle: String, candidateBundle: String) {
    self.journal = journal
    self.codeBundle = codeBundle
    self.candidateBundle = candidateBundle
  }

  func failure(_ reason: String) { journal.emit(["kind": "error", "reason": reason]) }

  func identity(_ app: NSRunningApplication) -> [String: Any]? {
    var info = proc_bsdinfo()
    let size = Int32(MemoryLayout<proc_bsdinfo>.size)
    // Kernel start time distinguishes PID reuse. SDK libproc.h/proc_info.h;
    // https://github.com/apple-oss-distributions/xnu/blob/main/bsd/sys/proc_info.h
    let count = proc_pidinfo(app.processIdentifier, PROC_PIDTBSDINFO, 0, &info, size)
    guard count == size, info.pbi_start_tvsec > 0 else {
      failure("proc_pidinfo failed for PID \(app.processIdentifier): \(errno)")
      return nil
    }
    return [
      "pid": app.processIdentifier,
      "start": "\(info.pbi_start_tvsec):\(info.pbi_start_tvusec)",
      "bundle": app.bundleIdentifier ?? "",
    ]
  }

  func reconcile() {
    var current: [pid_t: [String: Any]] = [:]
    for app in NSWorkspace.shared.runningApplications {
      if let value = identity(app) { current[app.processIdentifier] = value }
    }
    for (pid, old) in known {
      if current[pid] == nil || current[pid]?["start"] as? String != old["start"] as? String {
        journal.emit(["kind": "app-exit", "identity": old])
        if pid == observedPID {
          if let observer = axObserver {
            CFRunLoopRemoveSource(
              CFRunLoopGetMain(), AXObserverGetRunLoopSource(observer), .commonModes)
          }
          axObserver = nil
          observedPID = nil
          // Retain window objects: tokens may never be reused in this session.
        }
      }
    }
    for (pid, value) in current {
      if known[pid] == nil || known[pid]?["start"] as? String != value["start"] as? String {
        if !baseline { journal.emit(["kind": "app-launch", "identity": value]) }
      }
    }
    known = current
    if observedPID == nil,
      let app = NSWorkspace.shared.runningApplications.first(where: {
        $0.bundleIdentifier == codeBundle
      })
    {
      observeWindows(app)
    }
  }

  func observeWindows(_ app: NSRunningApplication) {
    observedPID = app.processIdentifier
    var observer: AXObserver?
    let status = AXObserverCreate(
      app.processIdentifier,
      { _, _, notification, context in
        guard let context else { return }
        let owner = Unmanaged<Monitor>.fromOpaque(context).takeUnretainedValue()
        owner.journal.emit(["kind": "window-change", "notification": notification as String])
      }, &observer)
    guard status == .success, let observer else {
      failure("AXObserverCreate: \(status.rawValue)")
      return
    }
    axObserver = observer
    let appElement = AXUIElementCreateApplication(app.processIdentifier)
    var valid = true
    // SDK AXUIElement.h: notifications are registered on a per-process observer.
    // https://developer.apple.com/documentation/applicationservices/axobserveraddnotification(_:_:_:_:)
    for name in [
      kAXFocusedWindowChangedNotification, kAXMainWindowChangedNotification,
      kAXWindowCreatedNotification,
    ] {
      let result = AXObserverAddNotification(
        observer, appElement, name as CFString,
        Unmanaged.passUnretained(self).toOpaque())
      if result != .success {
        valid = false
        failure("AXObserverAddNotification \(name): \(result.rawValue)")
      }
    }
    CFRunLoopAddSource(CFRunLoopGetMain(), AXObserverGetRunLoopSource(observer), .commonModes)
    if valid, let value = known[app.processIdentifier] {
      journal.emit(["kind": "window-observer", "identity": value])
    }
  }

  func window(_ app: NSRunningApplication) -> Any {
    var value: CFTypeRef?
    let result = AXUIElementCopyAttributeValue(
      AXUIElementCreateApplication(app.processIdentifier),
      kAXFocusedWindowAttribute as CFString, &value)
    // An app may legitimately have no focused window during startup. The
    // offline protected-interval check refuses a missing target window.
    if result == .noValue { return NSNull() }
    guard result == .success, let value, CFGetTypeID(value) == AXUIElementGetTypeID() else {
      failure("focused window unavailable: \(result.rawValue)")
      return NSNull()
    }
    let element = unsafeBitCast(value, to: AXUIElement.self)
    if let index = windows.firstIndex(where: { CFEqual($0, element) }) { return String(index + 1) }
    windows.append(element)
    if let observer = axObserver {
      let status = AXObserverAddNotification(
        observer, element, kAXUIElementDestroyedNotification as CFString,
        Unmanaged.passUnretained(self).toOpaque())
      if status != .success { failure("window destruction subscription: \(status.rawValue)") }
    }
    return String(windows.count)
  }

  func sample() {
    let started = journal.milliseconds
    reconcile()
    let apps = NSWorkspace.shared.runningApplications
    let codes = apps.filter { $0.bundleIdentifier == codeBundle }
    let candidates = apps.filter { $0.bundleIdentifier == candidateBundle }
    if codes.count > 1 || candidates.count > 1 { failure("ambiguous target process") }
    let frontmostStarted = journal.milliseconds
    let frontmostApp = NSWorkspace.shared.frontmostApplication
    let frontmostCompleted = journal.milliseconds
    let front = frontmostApp.flatMap { identity($0) }
    let code = codes.first.flatMap { identity($0) }
    let candidate = candidates.first.flatMap { identity($0) }
    let token: Any = codes.first.map { window($0) } ?? NSNull()
    journal.emit([
      "kind": "sample", "startedMs": started,
      "frontmostStartedMs": frontmostStarted, "frontmostCompletedMs": frontmostCompleted,
      "frontmost": front as Any? ?? NSNull(), "code": code as Any? ?? NSNull(),
      "candidate": candidate as Any? ?? NSNull(), "window": token,
    ])
  }

  func start() {
    let initial = NSWorkspace.shared.runningApplications.filter {
      $0.bundleIdentifier == codeBundle || $0.bundleIdentifier == candidateBundle
    }.map { ["pid": $0.processIdentifier, "bundle": $0.bundleIdentifier ?? ""] as [String: Any] }
    journal.emit(["kind": "start", "ms": 0, "mode": "native", "initialTargets": initial])
    if !initial.isEmpty { failure("start monitor before candidate and Code launches") }
    // Notifications alone omit LSUIElement/background applications. KVO is
    // Apple's documented supplement, with polling as independent samples.
    // https://developer.apple.com/documentation/appkit/nsworkspace/didlaunchapplicationnotification
    let center = NSWorkspace.shared.notificationCenter
    for (name, kind) in [
      (NSWorkspace.didActivateApplicationNotification, "activate"),
      (NSWorkspace.didDeactivateApplicationNotification, "deactivate"),
    ] {
      observations.append(
        center.addObserver(forName: name, object: nil, queue: nil) { [weak self] note in
          guard let self else { return }
          guard
            let app = note.userInfo?[NSWorkspace.applicationUserInfoKey] as? NSRunningApplication
          else {
            self.failure("workspace notification missing application")
            return
          }
          if let value = self.identity(app) {
            self.journal.emit(["kind": kind, "identity": value])
          }
        })
    }
    for name in [
      NSWorkspace.didLaunchApplicationNotification, NSWorkspace.didTerminateApplicationNotification,
    ] {
      observations.append(
        center.addObserver(forName: name, object: nil, queue: nil) { [weak self] _ in
          self?.reconcile()
        })
    }
    runningObservation = NSWorkspace.shared.observe(\.runningApplications, options: [.new]) {
      [weak self] _, _ in
      self?.reconcile()
    }
    reconcile()
    baseline = false
    journal.emit(["kind": "baseline", "identities": known.keys.sorted().compactMap { known[$0] }])
    journal.emit(["kind": "ready"])
    sample()
    timer = Timer.scheduledTimer(withTimeInterval: 0.1, repeats: true) { [weak self] _ in
      self?.sample()
    }
    timer?.tolerance = 0
  }

  func stop() {
    timer?.invalidate()
    sample()
    journal.emit(["kind": "end"])
  }
}

let args = Array(CommandLine.arguments.dropFirst())
if args == ["--help"] {
  print(
    """
    Independent guest-local lifecycle monitor. JSONL stdout; no GUI actions or consent requests.
    Usage: monitor --record SECONDS CODE_BUNDLE CANDIDATE_BUNDLE
           monitor --replay < synthetic-events.jsonl
    Start recording BEFORE Code/candidate launches in an owned guest only.
    --replay uses the same encoder, assigns sequence/session, and accesses no desktop.
    Exit 0: recording ended (inspect error rows offline). Exit 1: I/O. Exit 2: usage.
    Examples: monitor --record 1200 com.microsoft.VSCode com.modaliser > lifecycle.jsonl
              monitor --replay < fixture.jsonl > replay.jsonl
    See LIFECYCLE.md for archives, controls, observation limits and native admission.
    """)
} else if args == ["--replay"] {
  let journal = Journal()
  do {
    while let line = readLine() {
      guard let bytes = line.data(using: .utf8),
        var row = try JSONSerialization.jsonObject(with: bytes) as? [String: Any]
      else {
        throw NSError(domain: "Invalid replay JSON object", code: 1)
      }
      if row["kind"] as? String == "start" { row["mode"] = "synthetic" }
      journal.emit(row)
    }
  } catch {
    fputs(
      "{\"code\":\"INVALID_REPLAY\",\"reason\":\"Expected JSONL objects; preserve partial output\"}\n",
      stderr)
    exit(1)
  }
} else if args.count == 4, args[0] == "--record", let seconds = Int(args[1]), seconds > 0,
  seconds <= 3600,
  !args[2].isEmpty, !args[3].isEmpty, args[2] != args[3]
{
  let monitor = Monitor(journal: Journal(), codeBundle: args[2], candidateBundle: args[3])
  monitor.start()
  RunLoop.main.run(until: Date(timeIntervalSinceNow: Double(seconds)))
  monitor.stop()
} else {
  fputs("{\"code\":\"USAGE\",\"reason\":\"Use --help; seconds must be 1...3600\"}\n", stderr)
  exit(2)
}
