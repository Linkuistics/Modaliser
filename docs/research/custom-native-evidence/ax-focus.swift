import AppKit
import ApplicationServices
import Foundation

// A single-window, single-image diagnostic. Run only in the owned guest.
// This does not implement a peer/group binding or a production handoff.
func attribute(_ element: AXUIElement, _ name: String) -> CFTypeRef? {
    var value: CFTypeRef?
    guard AXUIElementCopyAttributeValue(element, name as CFString, &value) == .success else { return nil }
    return value
}

func descendants(_ root: AXUIElement, depth: Int = 0) -> [AXUIElement] {
    guard depth < 45 else { return [] }
    let children = attribute(root, "AXChildren") as? [AXUIElement] ?? []
    return [root] + children.flatMap { descendants($0, depth: depth + 1) }
}

func reading(_ element: AXUIElement) -> [String: Any] {
    var result: [String: Any] = [:]
    for key in ["AXRole", "AXTitle", "AXDescription", "AXFocused", "AXDOMIdentifier"] {
        if let value = attribute(element, key) { result[key] = value }
    }
    var settable = DarwinBoolean(false)
    result["settableResult"] = AXUIElementIsAttributeSettable(element, "AXFocused" as CFString, &settable).rawValue
    result["settable"] = settable.boolValue
    return result
}

enum ProbeError: Error { case usage, untrusted, wrongApplication, missingWindow, wrongWindow, ambiguousImage(Int) }

let args = CommandLine.arguments
guard args.count == 5, args[1] == "--owned-guest", let pid = Int32(args[2]),
      ["read", "self", "application"].contains(args[4]) else { throw ProbeError.usage }
guard AXIsProcessTrusted() else { throw ProbeError.untrusted }
guard NSWorkspace.shared.frontmostApplication?.processIdentifier == pid,
      NSRunningApplication(processIdentifier: pid)?.bundleIdentifier == "com.microsoft.VSCode" else {
    throw ProbeError.wrongApplication
}
let app = AXUIElementCreateApplication(pid)
guard let rawWindow = attribute(app, "AXFocusedWindow"), CFGetTypeID(rawWindow) == AXUIElementGetTypeID() else {
    throw ProbeError.missingWindow
}
let window = unsafeBitCast(rawWindow, to: AXUIElement.self)
guard attribute(window, "AXTitle") as? String == args[3] else { throw ProbeError.wrongWindow }
let candidates = descendants(window).filter {
    attribute($0, "AXRole") as? String == "AXWebArea" && attribute($0, "AXTitle") as? String == "Image Preview"
}
guard candidates.count == 1, let target = candidates.first else { throw ProbeError.ambiguousImage(candidates.count) }
let images = descendants(target).filter { attribute($0, "AXRole") as? String == "AXImage" }
guard images.count == 1,
      (attribute(images[0], "AXDescription") as? String)?.hasPrefix("/focus.svg?version") == true else {
    throw ProbeError.ambiguousImage(images.count)
}
var output: [String: Any] = [
    "pid": pid, "mode": args[4], "window": reading(window), "before": reading(target),
    "images": images.map(reading), "time": Date().timeIntervalSince1970,
]
// Revalidate the known native owner immediately before the single action.
guard NSWorkspace.shared.frontmostApplication?.processIdentifier == pid,
      let current = attribute(app, "AXFocusedWindow"), CFEqual(current, window),
      attribute(window, "AXTitle") as? String == args[3] else { throw ProbeError.wrongWindow }
if args[4] == "self" {
    output["actionResult"] = AXUIElementSetAttributeValue(target, "AXFocused" as CFString, kCFBooleanTrue).rawValue
} else if args[4] == "application" {
    output["actionResult"] = AXUIElementSetAttributeValue(app, "AXFocusedUIElement" as CFString, target).rawValue
}
output["after"] = reading(target)
let data = try JSONSerialization.data(withJSONObject: output, options: [.prettyPrinted, .sortedKeys])
FileHandle.standardOutput.write(data)
