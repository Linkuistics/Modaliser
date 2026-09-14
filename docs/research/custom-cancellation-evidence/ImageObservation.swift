import AppKit
import ApplicationServices
import Darwin
import Foundation

// Serial, single-group experiment only. Run in the owned guest from Modaliser.
// These limits guard the experiment; they are not production readiness values.
enum ImageError: Error {
  case refused(String)
  case staleElement(String)
}

func imageRequire(_ condition: Bool, _ why: String) throws {
  if !condition { throw ImageError.refused(why) }
}

struct ImageNode {
  let element: AXUIElement
  let path: [Int]
}

final class ImageObservation {
  let started = ProcessInfo.processInfo.systemUptime
  let pid: pid_t
  let app: AXUIElement
  var reads = 0
  var largestTree = 0
  var attempts: [[String: Any]] = []

  let expectedWindow: AXUIElement
  let current: () -> Bool
  init(pid: pid_t, window: AXUIElement, current: @escaping () -> Bool) throws {
    try imageRequire(AXIsProcessTrusted() && current(), "native permission or invocation unavailable")
    self.pid = pid
    self.expectedWindow = window
    self.current = current
    self.app = AXUIElementCreateApplication(pid)
  }

  deinit { LifetimeProbe.shared.releasedObject("image-observation") }

  func checkBudget() throws {
    try imageRequire(current(), "image preparation cancelled")
    try imageRequire(reads < 12000 && elapsed < 5, "native observation budget")
  }

  var elapsed: Double { ProcessInfo.processInfo.systemUptime - started }

  func attribute(_ element: AXUIElement, _ name: String) throws -> CFTypeRef? {
    try checkBudget()
    reads += 1
    LifetimeProbe.shared.count("image-read")
    var value: CFTypeRef?
    let error = AXUIElementCopyAttributeValue(element, name as CFString, &value)
    LifetimeProbe.shared.checkpoint("image-read")
    if error == .invalidUIElement { throw ImageError.staleElement(name) }
    if error == .attributeUnsupported || error == .noValue { return nil }
    try imageRequire(error == .success, "\(name): \(error.rawValue)")
    return value
  }

  func reference(_ value: CFTypeRef?, _ why: String) throws -> AXUIElement {
    guard let value, CFGetTypeID(value) == AXUIElementGetTypeID() else {
      throw ImageError.refused(why)
    }
    return unsafeBitCast(value, to: AXUIElement.self)
  }

  func children(_ element: AXUIElement) throws -> [AXUIElement] {
    guard let value = try attribute(element, "AXChildren") else { return [] }
    guard let children = value as? [AXUIElement] else {
      throw ImageError.refused("children shape")
    }
    return children
  }

  func tree(_ root: AXUIElement) throws -> [ImageNode] {
    var nodes: [ImageNode] = []
    func walk(_ element: AXUIElement, _ path: [Int]) throws {
      if nodes.contains(where: { CFEqual($0.element, element) }) { return }
      try imageRequire(nodes.count < 1500 && path.count <= 50, "native traversal bound")
      nodes.append(ImageNode(element: element, path: path))
      for (index, child) in try children(element).enumerated() { try walk(child, path + [index]) }
    }
    try walk(root, [])
    largestTree = max(largestTree, nodes.count)
    return nodes
  }

  func one(_ nodes: [ImageNode], _ why: String) throws -> ImageNode {
    try imageRequire(nodes.count == 1, "\(why): \(nodes.count)")
    return nodes[0]
  }

  func text(_ node: ImageNode, _ name: String) throws -> String? {
    try attribute(node.element, name) as? String
  }

  func hasClass(_ node: ImageNode, _ name: String) throws -> Bool {
    (try attribute(node.element, "AXDOMClassList") as? [String])?.contains(name) == true
  }

  func under(_ candidate: ImageNode, _ ancestor: ImageNode) -> Bool {
    candidate.path.starts(with: ancestor.path)
  }

  func resolve(_ payload: [String: Any]) throws -> (window: AXUIElement, image: AXUIElement) {
    try imageRequire(
      NSWorkspace.shared.frontmostApplication?.processIdentifier == pid, "foreground changed")
    guard let marker = payload["marker"] as? String,
      let tabs = payload["tabs"] as? [[String: Any]],
      let slot = payload["slot"] as? Int,
      let name = payload["name"] as? String,
      let layout = payload["layout"] as? [String: Any],
      let branches = layout["groups"] as? [[String: Any]],
      payload["groupCount"] as? Int == 1,
      branches.count == 1, branches[0]["groups"] == nil,
      payload["column"] as? Int == 1
    else {
      throw ImageError.refused("unsupported public single-group shape")
    }
    try imageRequire(
      tabs.indices.contains(slot) && tabs[slot]["name"] as? String == name,
      "public saved slot/name")
    let window = try reference(attribute(app, "AXFocusedWindow"), "focused window missing")
    try imageRequire(CFEqual(window, expectedWindow), "source window changed")
    let nodes = try tree(window)
    _ = try one(nodes.filter { try text($0, "AXDOMIdentifier") == marker }, "invocation marker")
    let editor = try one(
      nodes.filter { try text($0, "AXDOMIdentifier") == "workbench.parts.editor" },
      "editor landmark")
    let tabStrip = try one(
      nodes.filter { try under($0, editor) && hasClass($0, "tabs-container") },
      "single native tab strip")
    let nativeTabs = try children(tabStrip.element)
    try imageRequire(nativeTabs.count == tabs.count, "native/public tab count")
    for (index, tab) in nativeTabs.enumerated() {
      try imageRequire(attribute(tab, "AXSubrole") as? String == "AXTabButton", "native tab role")
      try imageRequire(attribute(tab, "AXSelected") as? Bool == (index == slot), "native selected slot")
      let tabNode = try one(nodes.filter { CFEqual($0.element, tab) }, "native tab identity")
      let label = try one(
        nodes.filter { try under($0, tabNode) && hasClass($0, "monaco-icon-label-container") },
        "native tab label")
      let values = try nodes.filter { try under($0, label) && text($0, "AXRole") == "AXStaticText" }
        .map { try text($0, "AXValue") }
      try imageRequire(values == [tabs[index]["name"] as? String], "native/public exact name")
    }
    let placeholder = try one(
      nodes.filter {
        try under($0, editor)
          && text($0, "AXDOMIdentifier")?.hasPrefix("webview-editor-element-") == true
      }, "current image placeholder")
    guard let links = try attribute(placeholder.element, "AXLinkedUIElements") as? [AXUIElement],
      links.count == 1
    else {
      throw ImageError.refused("current content link")
    }
    let container = try one(
      nodes.filter { CFEqual($0.element, links[0]) }, "linked container in window")
    try imageRequire(!under(container, editor), "content was not detached")
    let image = try one(
      nodes.filter {
        try under($0, container) && text($0, "AXRole") == "AXWebArea"
          && text($0, "AXTitle") == "Image Preview"
      }, "linked image web area")
    for element in [placeholder.element, container.element, image.element] {
      let owner = try reference(attribute(element, "AXWindow"), "target owning window")
      try imageRequire(CFEqual(owner, window), "foreign target window")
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
      } catch ImageError.refused(let reason) {
        attempts.append(["elapsedMs": elapsed * 1000, "reads": reads, "result": reason])
        // Actual runs observed the new marker and linked content appear
        // at different times. Only these absences earn another scan.
        guard ["invocation marker: 0", "linked image web area: 0"].contains(reason) else {
          throw ImageError.refused(reason)
        }
      } catch ImageError.staleElement(let attribute) {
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
