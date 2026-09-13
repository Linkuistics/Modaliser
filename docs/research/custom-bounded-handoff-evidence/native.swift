import AppKit
import ApplicationServices
import Darwin
import Foundation

// Serial, single-group experiment only. Run in the owned guest from Modaliser.
// These limits guard the experiment; they are not production readiness values.
enum ExperimentError: Error {
  case refused(String)
  case staleElement(String)
}

func require(_ condition: Bool, _ why: String) throws {
  if !condition { throw ExperimentError.refused(why) }
}

final class Wire {
  let fd: Int32

  init(path: String) throws {
    fd = socket(AF_UNIX, SOCK_STREAM, 0)
    guard fd >= 0 else { throw ExperimentError.refused("socket") }
    var address = sockaddr_un()
    address.sun_family = sa_family_t(AF_UNIX)
    let bytes = Array(path.utf8) + [0]
    try require(bytes.count <= MemoryLayout.size(ofValue: address.sun_path), "socket path length")
    withUnsafeMutableBytes(of: &address.sun_path) { destination in
      destination.copyBytes(from: bytes)
    }
    let result = withUnsafePointer(to: &address) {
      $0.withMemoryRebound(to: sockaddr.self, capacity: 1) {
        Darwin.connect(fd, $0, socklen_t(MemoryLayout<sockaddr_un>.size))
      }
    }
    guard result == 0 else {
      close(fd)
      throw ExperimentError.refused("connect")
    }
    var enabled: Int32 = 1
    setsockopt(fd, SOL_SOCKET, SO_NOSIGPIPE, &enabled, socklen_t(MemoryLayout<Int32>.size))
  }

  deinit { close(fd) }

  func send(_ value: [String: Any]) throws {
    var bytes = try JSONSerialization.data(withJSONObject: value, options: [.sortedKeys])
    bytes.append(10)
    try bytes.withUnsafeBytes { buffer in
      var written = 0
      while written < buffer.count {
        let count = Darwin.write(
          fd, buffer.baseAddress!.advanced(by: written), buffer.count - written)
        try require(count > 0, "socket write")
        written += count
      }
    }
  }

  func receive() throws -> [String: Any] {
    let started = ProcessInfo.processInfo.systemUptime
    var data = Data()
    while data.count < 65536 {
      try require(ProcessInfo.processInfo.systemUptime - started < 30, "experiment frame timeout")
      var descriptor = pollfd(fd: fd, events: Int16(POLLIN), revents: 0)
      let result = poll(&descriptor, 1, 1000)
      if result == 0 { continue }
      try require(result > 0, "socket poll")
      var byte: UInt8 = 0
      try require(Darwin.read(fd, &byte, 1) == 1, "socket disconnected")
      if byte == 10 {
        guard let frame = try JSONSerialization.jsonObject(with: data) as? [String: Any] else {
          throw ExperimentError.refused("invalid frame")
        }
        return frame
      }
      data.append(byte)
    }
    throw ExperimentError.refused("frame size")
  }
}

struct Node {
  let element: AXUIElement
  let path: [Int]
}

final class Observation {
  let started = ProcessInfo.processInfo.systemUptime
  let pid: pid_t
  let app: AXUIElement
  var reads = 0
  var largestTree = 0
  var attempts: [[String: Any]] = []

  init() throws {
    try require(AXIsProcessTrusted(), "native helper is not trusted")
    guard let running = NSWorkspace.shared.frontmostApplication,
      running.bundleIdentifier == "com.microsoft.VSCode"
    else {
      throw ExperimentError.refused("foreground application is not Code")
    }
    pid = running.processIdentifier
    app = AXUIElementCreateApplication(pid)
    // Same native accessibility exposure used by the retained controls.
    let exposure = AXUIElementSetAttributeValue(
      app, "AXManualAccessibility" as CFString, kCFBooleanTrue)
    try require(exposure == .success, "native accessibility exposure: \(exposure.rawValue)")
  }

  func checkBudget() throws {
    try require(reads < 12000 && elapsed < 5, "native observation budget")
  }

  var elapsed: Double { ProcessInfo.processInfo.systemUptime - started }

  func attribute(_ element: AXUIElement, _ name: String) throws -> CFTypeRef? {
    try checkBudget()
    reads += 1
    var value: CFTypeRef?
    let error = AXUIElementCopyAttributeValue(element, name as CFString, &value)
    if error == .invalidUIElement { throw ExperimentError.staleElement(name) }
    if error == .attributeUnsupported || error == .noValue { return nil }
    try require(error == .success, "\(name): \(error.rawValue)")
    return value
  }

  func reference(_ value: CFTypeRef?, _ why: String) throws -> AXUIElement {
    guard let value, CFGetTypeID(value) == AXUIElementGetTypeID() else {
      throw ExperimentError.refused(why)
    }
    return unsafeBitCast(value, to: AXUIElement.self)
  }

  func children(_ element: AXUIElement) throws -> [AXUIElement] {
    guard let value = try attribute(element, "AXChildren") else { return [] }
    guard let children = value as? [AXUIElement] else {
      throw ExperimentError.refused("children shape")
    }
    return children
  }

  func tree(_ root: AXUIElement) throws -> [Node] {
    var nodes: [Node] = []
    func walk(_ element: AXUIElement, _ path: [Int]) throws {
      if nodes.contains(where: { CFEqual($0.element, element) }) { return }
      try require(nodes.count < 1500 && path.count <= 50, "native traversal bound")
      nodes.append(Node(element: element, path: path))
      for (index, child) in try children(element).enumerated() { try walk(child, path + [index]) }
    }
    try walk(root, [])
    largestTree = max(largestTree, nodes.count)
    return nodes
  }

  func one(_ nodes: [Node], _ why: String) throws -> Node {
    try require(nodes.count == 1, "\(why): \(nodes.count)")
    return nodes[0]
  }

  func text(_ node: Node, _ name: String) throws -> String? {
    try attribute(node.element, name) as? String
  }

  func hasClass(_ node: Node, _ name: String) throws -> Bool {
    (try attribute(node.element, "AXDOMClassList") as? [String])?.contains(name) == true
  }

  func under(_ candidate: Node, _ ancestor: Node) -> Bool {
    candidate.path.starts(with: ancestor.path)
  }

  func resolve(_ payload: [String: Any]) throws -> (window: AXUIElement, image: AXUIElement) {
    try require(
      NSWorkspace.shared.frontmostApplication?.processIdentifier == pid, "foreground changed")
    guard let marker = payload["marker"] as? String,
      let tabs = payload["tabs"] as? [[String: Any]],
      let slot = payload["slot"] as? Int,
      let name = payload["name"] as? String,
      let layout = payload["layout"] as? [String: Any],
      let branches = layout["groups"] as? [[String: Any]],
      branches.count == 1, branches[0]["groups"] == nil,
      payload["column"] as? Int == 1
    else {
      throw ExperimentError.refused("unsupported public single-group shape")
    }
    try require(
      tabs.indices.contains(slot) && tabs[slot]["name"] as? String == name,
      "public saved slot/name")
    let window = try reference(attribute(app, "AXFocusedWindow"), "focused window missing")
    let nodes = try tree(window)
    _ = try one(nodes.filter { try text($0, "AXDOMIdentifier") == marker }, "invocation marker")
    let editor = try one(
      nodes.filter { try text($0, "AXDOMIdentifier") == "workbench.parts.editor" },
      "editor landmark")
    let tabStrip = try one(
      nodes.filter { try under($0, editor) && hasClass($0, "tabs-container") },
      "single native tab strip")
    let nativeTabs = try children(tabStrip.element)
    try require(nativeTabs.count == tabs.count, "native/public tab count")
    for (index, tab) in nativeTabs.enumerated() {
      try require(attribute(tab, "AXSubrole") as? String == "AXTabButton", "native tab role")
      try require(attribute(tab, "AXSelected") as? Bool == (index == slot), "native selected slot")
      let tabNode = try one(nodes.filter { CFEqual($0.element, tab) }, "native tab identity")
      let label = try one(
        nodes.filter { try under($0, tabNode) && hasClass($0, "monaco-icon-label-container") },
        "native tab label")
      let values = try nodes.filter { try under($0, label) && text($0, "AXRole") == "AXStaticText" }
        .map { try text($0, "AXValue") }
      try require(values == [tabs[index]["name"] as? String], "native/public exact name")
    }
    let placeholder = try one(
      nodes.filter {
        try under($0, editor)
          && text($0, "AXDOMIdentifier")?.hasPrefix("webview-editor-element-") == true
      }, "current image placeholder")
    guard let links = try attribute(placeholder.element, "AXLinkedUIElements") as? [AXUIElement],
      links.count == 1
    else {
      throw ExperimentError.refused("current content link")
    }
    let container = try one(
      nodes.filter { CFEqual($0.element, links[0]) }, "linked container in window")
    try require(!under(container, editor), "content was not detached")
    let image = try one(
      nodes.filter {
        try under($0, container) && text($0, "AXRole") == "AXWebArea"
          && text($0, "AXTitle") == "Image Preview"
      }, "linked image web area")
    for element in [placeholder.element, container.element, image.element] {
      let owner = try reference(attribute(element, "AXWindow"), "target owning window")
      try require(CFEqual(owner, window), "foreign target window")
    }
    return (window, image.element)
  }

  func observeReady(_ payload: [String: Any]) throws -> (window: AXUIElement, image: AXUIElement) {
    while true {
      try checkBudget()
      do {
        let target = try resolve(payload)
        attempts.append(["elapsedMs": elapsed * 1000, "reads": reads, "result": "resolved"])
        return target
      } catch ExperimentError.refused(let reason) {
        attempts.append(["elapsedMs": elapsed * 1000, "reads": reads, "result": reason])
        // Actual runs observed the new marker and linked content appear
        // at different times. Only these absences earn another scan.
        guard ["invocation marker: 0", "linked image web area: 0"].contains(reason) else {
          throw ExperimentError.refused(reason)
        }
      } catch ExperimentError.staleElement(let attribute) {
        // A retained node became invalid while enumerating a changing
        // native tree. Discard the whole observation; never reuse it.
        attempts.append([
          "elapsedMs": elapsed * 1000, "reads": reads,
          "result": "stale element: \(attribute)",
        ])
      }
    }
  }
}

let args = CommandLine.arguments
try require(
  args.count == 5 && args[1] == "--owned-guest",
  "usage: --owned-guest peer token validate|matched|observe|focus")
guard let token = Int(args[3]) else { throw ExperimentError.refused("integer token") }
let mode = args[4]
try require(["validate", "matched", "observe", "focus"].contains(mode), "unknown comparison mode")
let wire = try Wire(path: args[2])
var record: [String: Any] = [
  "started": Date().timeIntervalSince1970, "helperPid": getpid(),
  "parentPid": getppid(), "peer": args[2], "token": token, "mode": mode,
]
do {
  try wire.send(["method": "focus-editor-native", "params": ["token": token]])
  let prepared = try wire.receive()
  record["prepared"] = prepared
  try require(prepared["phase"] as? String == "ready", "native phase not ready")
  let observation = try Observation()
  record["exposureReturned"] = Date().timeIntervalSince1970
  defer {
    record["codePid"] = observation.pid
    record["reads"] = observation.reads
    record["nodes"] = observation.largestTree
    record["attempts"] = observation.attempts
    record["nativeElapsedMs"] = observation.elapsed * 1000
  }
  if mode == "validate" || mode == "matched" {
    // Causal controls only: same public validation/worker, no native tree reads.
    // The timed arm approximates the previous 235–361 ms observation cohort.
    // It is deliberately a diagnostic delay, never a readiness proposal.
    if mode == "matched" {
      record["diagnosticDelayMs"] = 300
      Thread.sleep(forTimeInterval: max(0, 0.150 - observation.elapsed))
    }
    record["validationStarted"] = Date().timeIntervalSince1970
    try wire.send(["phase": "validate"])
    let permission = try wire.receive()
    record["validationReturned"] = Date().timeIntervalSince1970
    try require(permission["phase"] as? String == "allow", "companion refused validation")
    if mode == "matched" {
      Thread.sleep(forTimeInterval: max(0, 0.300 - observation.elapsed))
    }
    record["reads"] = observation.reads
    record["nativeElapsedMs"] = observation.elapsed * 1000
    record["ok"] = true
    try wire.send(["phase": "done", "result": record])
    record["ack"] = try wire.receive()
  } else {
    let first = try observation.observeReady(prepared)
    try wire.send(["phase": "validate"])
    let permission = try wire.receive()
    try require(permission["phase"] as? String == "allow", "companion refused validation")
    // Serial experiment: broader cancellation/dispatch semantics remain unearned.
    let final = try observation.resolve(prepared)
    try require(
      CFEqual(first.window, final.window) && CFEqual(first.image, final.image),
      "native target changed")
    try observation.checkBudget()
    record["codePid"] = observation.pid
    record["reads"] = observation.reads
    record["nodes"] = observation.largestTree
    record["beforeFocus"] = try observation.attribute(final.image, "AXFocused") as? Bool
    if mode == "focus" {
      record["setterStarted"] = Date().timeIntervalSince1970
      let result = AXUIElementSetAttributeValue(
        final.image, "AXFocused" as CFString, kCFBooleanTrue)
      record["setterReturned"] = Date().timeIntervalSince1970
      record["setterResult"] = result.rawValue
      record["ok"] = result == .success
    } else {
      record["ok"] = true
    }
    record["nativeElapsedMs"] = observation.elapsed * 1000
    try wire.send(["phase": "done", "result": record])
    record["ack"] = try wire.receive()
  }
} catch {
  record["ok"] = false
  record["error"] = String(describing: error)
  do { try wire.send(["phase": "done", "result": record]) } catch {
    record["completionError"] = String(describing: error)
  }
}
record["ended"] = Date().timeIntervalSince1970
var output = try JSONSerialization.data(withJSONObject: record, options: [.sortedKeys])
output.append(10)
FileHandle.standardOutput.write(output)
