import AppKit
import ApplicationServices
import Foundation

enum BindingRefusal: Error { case refused(String) }

// Bounded source observation, including accessibility enabling. A source marker must be in the captured native window, whose
// process and focused-window identity are checked on every complete pass.
final class BindingObservation {
  private let current: () -> Bool
  let pid: pid_t
  let window: AXUIElement
  let application: AXUIElement
  let started = ProcessInfo.processInfo.systemUptime
  var reads = 0
  var attempts = 0
  var largestTree = 0
  var passes: [[String: Any]] = []
  let pollInterval: Double =
    ((try? String(contentsOfFile: "/tmp/k145-acquisition-mode.txt", encoding: .utf8))?
      .trimmingCharacters(in: .whitespacesAndNewlines) == "paced") ? 0.02 : 0

  init(pid: pid_t, window: AXUIElement, current: @escaping () -> Bool) {
    self.current = current
    self.pid = pid
    self.window = window
    application = AXUIElementCreateApplication(pid)
  }

  deinit { LifetimeProbe.shared.releasedObject("source-observation") }

  var elapsed: Double { ProcessInfo.processInfo.systemUptime - started }
  func require(_ value: Bool, _ reason: String) throws {
    if !value { throw BindingRefusal.refused(reason) }
  }
  func read(_ element: AXUIElement, _ attribute: String) throws -> CFTypeRef? {
    try require(current(), "source-cancelled")
    try require(reads < 12000 && elapsed < 3, "native-observation-bound")
    reads += 1
    LifetimeProbe.shared.count("source-read")
    var result: CFTypeRef?
    let error = AXUIElementCopyAttributeValue(element, attribute as CFString, &result)
    LifetimeProbe.shared.count("source-os-return")
    if error == .apiDisabled { PermissionLossRoute.shared.observedLoss("source-read-apiDisabled") }
    LifetimeProbe.shared.checkpoint("source-read")
    if error == .noValue || error == .attributeUnsupported { return nil }
    try require(error == .success, "AX read \(attribute): \(error.rawValue)")
    return result
  }
  func focusedWindow() throws -> AXUIElement {
    try require(current(), "source-cancelled")
    try require(
      NSWorkspace.shared.frontmostApplication?.processIdentifier == pid, "native-process-changed")
    guard let value = try read(application, "AXFocusedWindow"),
      CFGetTypeID(value) == AXUIElementGetTypeID()
    else { throw BindingRefusal.refused("native-window-missing") }
    let current = unsafeBitCast(value, to: AXUIElement.self)
    try require(CFEqual(current, window), "native-window-changed")
    return current
  }
  func find(_ marker: String) throws {
    try require(current(), "source-cancelled")
    let trusted = AXIsProcessTrusted()
    if !trusted { PermissionLossRoute.shared.observedLoss("source-trust") }
    try require(trusted, "native-permission-unavailable")
    // This synchronous check claims the immediately following call. Cancellation
    // after the check cannot retract that call; no hop or wait intervenes.
    try require(current(), "source-cancelled")
    LifetimeProbe.shared.count("source-enable")
    let exposed = AXUIElementSetAttributeValue(
      application, "AXManualAccessibility" as CFString, kCFBooleanTrue)
    if exposed == .apiDisabled { PermissionLossRoute.shared.observedLoss("source-enable-apiDisabled") }
    try require(exposed == .success, "native-exposure: \(exposed.rawValue)")
    while true {
      try require(current(), "source-cancelled")
      _ = try focusedWindow()
      attempts += 1
      let passStarted = elapsed
      let passReads = reads
      var visited: [AXUIElement] = []
      var matches: [AXUIElement] = []
      func walk(_ element: AXUIElement, _ depth: Int) throws {
        if visited.contains(where: { CFEqual($0, element) }) { return }
        try require(current(), "source-cancelled")
        try require(visited.count < 1500 && depth <= 50, "native-traversal-bound")
        visited.append(element)
        if try read(element, "AXDOMIdentifier") as? String == marker { matches.append(element) }
        if let children = try read(element, "AXChildren") as? [AXUIElement] {
          for child in children { try walk(child, depth + 1) }
        }
      }
      try walk(window, 0)
      largestTree = max(largestTree, visited.count)
      if passes.count < 512 {
        passes.append([
          "attempt": attempts, "started": passStarted, "ended": elapsed,
          "reads": reads - passReads, "nodes": visited.count, "matches": matches.count,
        ])
      }
      try require(matches.count <= 1, "ambiguous-source-marker")
      if let match = matches.first {
        guard let owner = try read(match, "AXWindow"), CFGetTypeID(owner) == AXUIElementGetTypeID()
        else {
          throw BindingRefusal.refused("marker-window-missing")
        }
        try require(
          CFEqual(unsafeBitCast(owner, to: AXUIElement.self), window), "marker-window-mismatch")
        _ = try focusedWindow()
        return
      }
      // Cadence is not readiness: every repeat revalidates the source.
      // The original cumulative limits still bound all observations.
      if pollInterval > 0 {
        try require(current(), "source-cancelled")
        let remaining = 3 - elapsed
        try require(remaining > 0 && reads < 12000, "native-observation-bound")
        Thread.sleep(forTimeInterval: min(pollInterval, remaining))
      }
    }
  }
}
