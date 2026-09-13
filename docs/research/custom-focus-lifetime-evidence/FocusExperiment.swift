import AppKit
import ApplicationServices
import Foundation
import LispKit

// Retained experiment, compiled into a temporary Modaliser build. The command
// file and journal are instrumentation, never proposed product interfaces.
private final class EventJournal {
    private let lock = NSLock()
    private var rows: [[String: Any]] = []
    private var sequence = 0
    private var dropped = 0

    func add(_ name: String, _ fields: [String: Any] = [:]) {
        lock.lock()
        defer { lock.unlock() }
        sequence += 1
        if rows.count == 2048 { dropped += 1; return }
        var row = fields
        row["seq"] = sequence
        row["name"] = name
        row["time"] = Date().timeIntervalSince1970
        rows.append(row)
    }

    func snapshot() -> [String: Any] {
        lock.lock()
        defer { lock.unlock() }
        return ["events": rows, "lastSequence": sequence, "dropped": dropped]
    }
}

final class FocusEventExperimentLibrary: NativeLibrary {
    private lazy var experiment = FocusEventExperiment()
    override class var name: [String] { ["modaliser", "focus-event-experiment-native"] }
    override func dependencies() { self.`import`(from: ["lispkit", "base"], "define") }
    override func declarations() {
        define(Procedure("focus-event-experiment-start", start))
        define(Procedure("focus-event-experiment-admit", admit))
    }
    private func start() -> Expr {
        let experiment = experiment
        experiment.evaluate = { [weak self] code in
            guard let self else { return }
            let result = self.context.withEvalLock {
                self.context.evaluator.execute { machine in
                    try machine.eval(str: code, sourceId: SourceManager.consoleSourceId, in: self.context.global)
                }
            }
            if case .error(let error) = result { throw error }
        }
        DispatchQueue.main.async { experiment.beginControls() }
        return .void
    }
    private func admit(_ peer: Expr, _ token: Expr) throws -> Expr {
        experiment.admit(try peer.asString(), try token.asInt64())
        return .void
    }
}

private final class FocusEventExperiment {
    var evaluate: ((String) throws -> Void)?
    private let journal = EventJournal()
    private let lock = NSLock()
    private let queue = DispatchQueue(label: "modaliser.focus-event-experiment.worker")
    private var ready = false
    private var disposed = false
    private var retained = 0
    private var nativeMode = false
    private var paused = false
    private var queued: (() -> Void)?
    private var release: DispatchSemaphore?
    private var staleScope: HostAdmission.Scope?
    private var timer: Foundation.Timer?
    private var lastCommand = ""
    // The following state is used only by the main run loop.
    private var workspaceObservers: [NSObjectProtocol] = []
    private var axObserver: AXObserver?
    private var axApplication: AXUIElement?
    private var windowCookie: UInt?
    private var previousCookie: UInt?
    private var notification = kAXFocusedWindowChangedNotification as CFString
    private var watchedPID: pid_t = 0
    private var generation = 0
    private var initialFocus: [String: Any] = [:]
    private var lastFailure: String?

    private lazy var owner = HostAdmission(
        schedule: { [weak self] job in self?.schedule(job) },
        run: { [weak self] target, scope, returned in self?.run(target, scope, returned) }
    )

    private func state<T>(_ body: () -> T) -> T {
        lock.lock()
        defer { lock.unlock() }
        return body()
    }

    func admit(_ peer: String, _ token: Int64) {
        let accepted = state { () -> Bool in
            guard ready && !disposed else { return false }
            retained += 1
            return true
        }
        guard accepted else {
            owner.focusLost()
            journal.add("refused-unavailable", ["token": token])
            return
        }
        journal.add("admitted", ["token": token, "peer": peer])
        owner.submit(.init(peer: peer, token: token)) { [weak self] outcome in
            guard let self else { return }
            self.journal.add("result-\(outcome)", ["token": token])
            self.state { self.retained -= 1 }
        }
    }

    private func schedule(_ job: @escaping () -> Void) {
        let held = state { () -> Bool in
            if paused { precondition(queued == nil); queued = job; return true }
            return false
        }
        journal.add("scheduled", ["held": held])
        if !held { queue.async(execute: DispatchWorkItem(block: job)) }
    }

    private func run(_ target: HostAdmission.Target, _ scope: HostAdmission.Scope, _ returned: @escaping (Bool) -> Void) {
        let gate = DispatchSemaphore(value: 0)
        let native = state { () -> Bool in release = gate; staleScope = scope; return nativeMode }
        journal.add("worker-enter", ["token": target.token])
        scope.onCancel { [journal] in journal.add("cancel-signal", ["token": target.token]) }
        if native {
            let result = scope.focus {
                journal.add("native-enter", ["token": target.token])
                returned(false)
                journal.add("runner-return", ["token": target.token])
                gate.wait()
                journal.add("native-return", ["token": target.token])
            }
            journal.add("native-result-\(result)", ["token": target.token])
            if result == .refused { returned(false) }
        } else {
            gate.wait()
            returned(false)
            journal.add("runner-return", ["token": target.token])
        }
        state { release = nil }
    }

    func beginControls() {
        precondition(Thread.isMainThread)
        guard timer == nil else { return }
        journal.add("boot", ["pid": getpid(), "trusted": AXIsProcessTrusted()])
        timer = Foundation.Timer.scheduledTimer(withTimeInterval: 0.05, repeats: true) { [weak self] _ in self?.tick() }
    }

    private func tick() {
        precondition(Thread.isMainThread)
        do {
            let url = URL(fileURLWithPath: "/tmp/k129-command.json")
            if FileManager.default.fileExists(atPath: url.path) {
                let data = try Data(contentsOf: url)
                guard data.count < 4096 else { throw NSError(domain: "oversized-command", code: 1) }
                if let command = try JSONSerialization.jsonObject(with: data) as? [String: Any],
                    let id = command["id"] as? String, id != lastCommand
                {
                    lastCommand = id
                    try control(command)
                    journal.add("command-return", ["id": id])
                }
            }
            if state({ disposed && retained == 0 }) && !workspaceObservers.isEmpty { stopWatching() }
            var value = journal.snapshot()
            let status = state { (ready, disposed, retained, queued != nil) }
            value["ready"] = status.0
            value["disposed"] = status.1
            value["retained"] = status.2
            value["queued"] = status.3
            value["focus"] = initialFocus
            value["command"] = lastCommand
            value["error"] = lastFailure ?? NSNull()
            let data = try JSONSerialization.data(withJSONObject: value, options: [.sortedKeys])
            try data.write(to: URL(fileURLWithPath: "/tmp/k129-events.json"), options: .atomic)
        } catch {
            lastFailure = String(describing: error)
            journal.add("instrument-error", ["error": String(describing: error)])
        }
    }

    private func control(_ command: [String: Any]) throws {
        let op = command["op"] as? String ?? ""
        switch op {
        case "watch": startWatching()
        case "watch-bad": startWatching(notificationName: "AXK127UnsupportedNotification" as CFString)
        case "rewatch":
            precondition(state { retained == 0 && !disposed })
            stopWatching()
            startWatching()
        case "stale-event":
            let delivered = FocusCallbackRoute.shared.deliver(previousCookie.flatMap { UnsafeMutableRawPointer(bitPattern: $0) })
            journal.add(delivered ? "raw-cookie-delivered" : "stale-window-event", ["cookie": previousCookie ?? 0])
        case "rewatch-many":
            precondition(state { retained == 0 && !disposed })
            for _ in 0..<32 { stopWatching(); startWatching() }
        case "watch-fail": startWatching(failAfterRoute: true)
        case "admit":
            guard let token = command["token"] as? Int64 else { return }
            try evaluate?("(code:focus-editor-tab! '((peer . \"/inert/k129-peer.sock\") (token . \(token))))")
        case "release": _ = state { release?.signal() }
        case "native": state { nativeMode = true }
        case "pause": state { paused = true }
        case "resume":
            let job = state { () -> (() -> Void)? in paused = false; let job = queued; queued = nil; return job }
            if let job { queue.async(execute: DispatchWorkItem(block: job)) }
        case "dispose":
            state { disposed = true; ready = false }
            owner.dispose()
        case "stale-scope":
            let scope = state { staleScope }
            let result = scope?.focus { journal.add("forbidden-stale-native") }
            journal.add("stale-scope", ["result": String(describing: result)])
        case "snapshot": break
        default: throw NSError(domain: "unknown-command", code: 1)
        }
    }

    private func startWatching(notificationName: CFString = kAXFocusedWindowChangedNotification as CFString, failAfterRoute: Bool = false) {
        precondition(workspaceObservers.isEmpty)
        guard let app = NSWorkspace.shared.frontmostApplication, app.bundleIdentifier == "com.microsoft.VSCode" else {
            journal.add("watch-refused", ["reason": "Code must be frontmost"])
            return
        }
        watchedPID = app.processIdentifier
        generation += 1
        let current = generation
        let application = AXUIElementCreateApplication(watchedPID)
        guard let cookie = FocusCallbackRoute.shared.install({ [weak self] in self?.windowChanged(current) }) else {
            journal.add("watch-refused", ["reason": "route-unavailable"])
            return
        }
        var observer: AXObserver?
        let created = AXObserverCreate(watchedPID, { _, _, _, refcon in
            guard let refcon else { return }
            FocusCallbackRoute.shared.deliver(refcon)
        }, &observer)
        guard created == .success, let observer else {
            FocusCallbackRoute.shared.retire(cookie)
            journal.add("watch-refused", ["reason": "create", "error": created.rawValue])
            return
        }
        if failAfterRoute {
            FocusCallbackRoute.shared.retire(cookie)
            previousCookie = cookie
            journal.add("watch-refused", ["reason": "injected-after-route", "cookie": cookie])
            return
        }
        let registered = AXObserverAddNotification(observer, application, notificationName, UnsafeMutableRawPointer(bitPattern: cookie))
        guard registered == .success else {
            FocusCallbackRoute.shared.retire(cookie)
            journal.add("watch-refused", ["reason": "register", "error": registered.rawValue])
            return
        }
        axObserver = observer
        axApplication = application
        windowCookie = cookie
        notification = notificationName
        CFRunLoopAddSource(CFRunLoopGetMain(), AXObserverGetRunLoopSource(observer), .commonModes)
        let center = NSWorkspace.shared.notificationCenter
        for name in [NSWorkspace.didDeactivateApplicationNotification, NSWorkspace.didTerminateApplicationNotification] {
            workspaceObservers.append(center.addObserver(forName: name, object: nil, queue: .main) { [weak self] note in
                guard let self, current == self.generation,
                    let changed = note.userInfo?[NSWorkspace.applicationUserInfoKey] as? NSRunningApplication,
                    changed.processIdentifier == self.watchedPID else { return }
                self.journal.add("app-departure", ["pid": changed.processIdentifier, "notification": name.rawValue])
                if name == NSWorkspace.didTerminateApplicationNotification { self.state { self.ready = false } }
                self.owner.focusLost()
            })
        }
        var window: CFTypeRef?
        let result = AXUIElementCopyAttributeValue(application, kAXFocusedWindowAttribute as CFString, &window)
        initialFocus = ["pid": watchedPID, "read": result.rawValue, "trusted": AXIsProcessTrusted()]
        state { ready = result == .success }
        if result != .success {
            stopWatching()
            journal.add("watch-refused", ["reason": "initial-read", "error": result.rawValue])
            return
        }
        journal.add("watch-ready", ["pid": watchedPID, "generation": current, "mode": "app-and-window", "registered": registered.rawValue])
    }

    fileprivate func windowChanged(_ eventGeneration: Int) {
        precondition(Thread.isMainThread)
        guard eventGeneration == generation else {
            journal.add("stale-window-event", ["generation": eventGeneration])
            return
        }
        journal.add("window-event", ["generation": eventGeneration])
        owner.focusLost()
    }

    private func stopWatching() {
        precondition(Thread.isMainThread)
        state { ready = false }
        generation += 1
        if let cookie = windowCookie { FocusCallbackRoute.shared.retire(cookie) }
        if let axObserver {
            CFRunLoopRemoveSource(CFRunLoopGetMain(), AXObserverGetRunLoopSource(axObserver), .commonModes)
            if let axApplication { AXObserverRemoveNotification(axObserver, axApplication, notification) }
        }
        axObserver = nil
        axApplication = nil
        previousCookie = windowCookie
        windowCookie = nil
        for observer in workspaceObservers { NSWorkspace.shared.notificationCenter.removeObserver(observer) }
        workspaceObservers.removeAll()
        journal.add("watch-stopped", ["generation": generation])
    }
}
