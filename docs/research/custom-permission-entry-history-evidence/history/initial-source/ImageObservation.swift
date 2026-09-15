import AppKit
import ApplicationServices
import Darwin
import Foundation

// Owned-guest current-layout experiment. No shipping resolver is installed.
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
  private struct AttributeKey: Hashable {
    let element: AXUIElement
    let name: String
    static func == (lhs: Self, rhs: Self) -> Bool {
      lhs.name == rhs.name && CFEqual(lhs.element, rhs.element)
    }
    func hash(into hasher: inout Hasher) {
      hasher.combine(CFHash(element))
      hasher.combine(name)
    }
  }
  private struct ReadValue { let value: CFTypeRef? }
  private var pass: [AttributeKey: ReadValue]?
  var mapping: [String: Any] = [:]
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
    let key = AttributeKey(element: element, name: name)
    if let cached = pass?[key] { return cached.value }
    reads += 1
    LifetimeProbe.shared.count("image-read")
    var value: CFTypeRef?
    let error = AXUIElementCopyAttributeValue(element, name as CFString, &value)
    LifetimeProbe.shared.checkpoint("image-read")
    if error == .invalidUIElement { throw ImageError.staleElement(name) }
    if error == .attributeUnsupported || error == .noValue {
      pass?[key] = ReadValue(value: nil)
      return nil
    }
    try imageRequire(error == .success, "\(name): \(error.rawValue)")
    pass?[key] = ReadValue(value: value)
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
    // One resolution is a bounded snapshot; validation takes a wholly fresh pass.
    pass = [:]
    defer { pass = nil }
    try imageRequire(
      NSWorkspace.shared.frontmostApplication?.processIdentifier == pid, "foreground changed")
    guard let marker = payload["marker"] as? String,
      let tabs = payload["tabs"] as? [[String: Any]],
      let slot = payload["slot"] as? Int,
      let name = payload["name"] as? String,
      let layout = payload["layout"] as? [String: Any],
      let branches = layout["groups"] as? [[String: Any]],
      let orientation = layout["orientation"] as? Int,
      [0, 1].contains(orientation),
      let groups = payload["groups"] as? [[String: Any]],
      payload["groupCount"] as? Int == groups.count,
      let column = payload["column"] as? Int,
      column > 0 && column <= groups.count
    else {
      throw ImageError.refused("unsupported public layout shape")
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
    func direct(_ parent: ImageNode) -> [ImageNode] {
      nodes.filter { under($0, parent) && $0.path.count == parent.path.count + 1 }
    }
    func owned(_ node: ImageNode) throws {
      let owner = try reference(attribute(node.element, "AXWindow"), "grid owning window")
      try imageRequire(CFEqual(owner, window), "foreign grid window")
    }
    let grid = try one(direct(editor).filter { try hasClass($0, "monaco-grid-view") }, "native grid")
    let root = try one(direct(grid).filter { try hasClass($0, "monaco-split-view2") }, "native root split")
    var leaves: [ImageNode] = []
    func walk(_ split: ImageNode, _ publicBranches: [[String: Any]], _ axis: Int, _ depth: Int) throws {
      try imageRequire(depth <= 50, "public layout depth")
      try imageRequire(hasClass(split, axis == 0 ? "horizontal" : "vertical"), "grid orientation mismatch")
      let container = try one(direct(split).filter { try hasClass($0, "split-view-container") }, "split container")
      let views = direct(container)
      try imageRequire(!views.isEmpty && views.count == publicBranches.count, "grid branch count mismatch")
      for (index, view) in views.enumerated() {
        try imageRequire(hasClass(view, "split-view-view") && hasClass(view, "visible"), "incomplete native grid")
        try owned(view)
        guard let size = try attribute(view.element, "AXSize"), CFGetTypeID(size) == AXValueGetTypeID(),
          let expected = publicBranches[index]["size"] as? Double, expected.isFinite && expected > 0
        else { throw ImageError.refused("grid size unavailable") }
        var actual = CGSize.zero
        try imageRequire(AXValueGetValue(unsafeBitCast(size, to: AXValue.self), .cgSize, &actual), "native grid size")
        try imageRequire((axis == 0 ? actual.width : actual.height) == expected, "grid size mismatch")
        let nested = try direct(view).filter { try hasClass($0, "monaco-split-view2") }
        if let children = publicBranches[index]["groups"] {
          guard let children = children as? [[String: Any]] else { throw ImageError.refused("public branch shape") }
          try walk(one(nested, "nested split"), children, 1 - axis, depth + 1)
        } else {
          try imageRequire(nested.isEmpty, "unexpected native branch")
          leaves.append(view)
        }
      }
    }
    try walk(root, branches, orientation, 0)
    try imageRequire(leaves.count == groups.count, "public groups span another editor part")
    let ordered = groups.sorted { ($0["column"] as? Int ?? 0) < ($1["column"] as? Int ?? 0) }
    try imageRequire(ordered.enumerated().allSatisfy { $0.element["column"] as? Int == $0.offset + 1 }, "nonlocal public columns")
    try imageRequire(ordered.filter { $0["active"] as? Bool == true }.count == 1 && ordered[column - 1]["active"] as? Bool == true, "public active group mismatch")
    for (groupIndex, group) in ordered.enumerated() {
      guard let publicTabs = group["tabs"] as? [[String: Any]] else { throw ImageError.refused("public tab shape") }
      let strips = try nodes.filter { try under($0, leaves[groupIndex]) && hasClass($0, "tabs-container") }
      let nativeTabs = try direct(one(strips, "native group tab strip"))
      try imageRequire(nativeTabs.count == publicTabs.count, "native/public tab count")
      for (index, tab) in nativeTabs.enumerated() {
        try imageRequire(text(tab, "AXSubrole") == "AXTabButton", "native tab role")
        guard let active = publicTabs[index]["active"] as? Bool,
          let exactName = publicTabs[index]["name"] as? String
        else { throw ImageError.refused("public tab fields") }
        try imageRequire(attribute(tab.element, "AXSelected") as? Bool == active, "native selected slot")
        let label = try one(nodes.filter { try under($0, tab) && hasClass($0, "monaco-icon-label-container") }, "native tab label")
        let values = try nodes.filter { try under($0, label) && text($0, "AXRole") == "AXStaticText" }
          .map { try text($0, "AXValue") }
        try imageRequire(values == [exactName], "native/public exact name")
      }
      if groupIndex == column - 1 {
        try imageRequire(publicTabs.count == tabs.count && publicTabs.indices.allSatisfy {
          publicTabs[$0]["name"] as? String == tabs[$0]["name"] as? String &&
            publicTabs[$0]["active"] as? Bool == ($0 == slot)
        }, "saved group strip mismatch")
      }
    }
    let leaf = leaves[column - 1]
    let placeholder = try one(
      nodes.filter {
        try under($0, leaf)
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
    mapping = ["column": column, "groups": groups.count, "slot": slot, "name": name,
      "leafPath": leaf.path, "placeholder": try text(placeholder, "AXDOMIdentifier") ?? "",
      "container": try text(container, "AXDOMIdentifier") ?? ""]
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
