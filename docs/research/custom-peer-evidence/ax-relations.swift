import AppKit
import ApplicationServices
import Foundation

// Read-only native relationship diagnostic. Execute only in the owned guest.
func attribute(_ element: AXUIElement, _ name: String) -> (AXError, CFTypeRef?) {
    var value: CFTypeRef?
    let error = AXUIElementCopyAttributeValue(element, name as CFString, &value)
    return (error, value)
}

func summary(_ element: AXUIElement) -> [String: Any] {
    var row: [String: Any] = [:]
    for name in ["AXRole", "AXSubrole", "AXTitle", "AXDescription", "AXDOMIdentifier", "AXFocused"] {
        if let value = attribute(element, name).1 { row[name] = value }
    }
    var pid: pid_t = 0
    row["pidResult"] = AXUIElementGetPid(element, &pid).rawValue
    row["pid"] = pid
    return row
}

enum ProbeError: Error { case usage, untrusted, missingApplication, windows(AXError) }
guard CommandLine.arguments == [CommandLine.arguments[0], "--owned-guest"] else { throw ProbeError.usage }
guard AXIsProcessTrusted() else { throw ProbeError.untrusted }
guard let app = NSRunningApplication.runningApplications(withBundleIdentifier: "com.microsoft.VSCode").first else {
    throw ProbeError.missingApplication
}
let application = AXUIElementCreateApplication(app.processIdentifier)
let (windowError, windowValue) = attribute(application, "AXWindows")
guard windowError == .success, let windows = windowValue as? [AXUIElement] else {
    throw ProbeError.windows(windowError)
}
var elements: [AXUIElement] = []
var paths: [[Int]] = []
var gaps: [[String: Any]] = []
func collect(_ element: AXUIElement, path: [Int]) {
    if elements.contains(where: { CFEqual($0, element) }) { return }
    guard elements.count < 5000, path.count <= 60 else {
        gaps.append(["path": path, "reason": "traversal bound"])
        return
    }
    elements.append(element)
    paths.append(path)
    let (error, value) = attribute(element, "AXChildren")
    if error == .success, let children = value as? [AXUIElement] {
        for (index, child) in children.enumerated() { collect(child, path: path + [index]) }
    } else if error != .attributeUnsupported && error != .noValue {
        gaps.append(["path": path, "reason": "children read", "error": error.rawValue])
    }
}
for (index, window) in windows.enumerated() { collect(window, path: [index]) }

func encode(_ value: CFTypeRef) -> Any {
    if CFGetTypeID(value) == AXUIElementGetTypeID() {
        let element = unsafeBitCast(value, to: AXUIElement.self)
        var result = summary(element)
        if let index = elements.firstIndex(where: { CFEqual($0, element) }) { result["node"] = index }
        return result
    }
    if CFGetTypeID(value) == AXValueGetTypeID() {
        let ax = unsafeBitCast(value, to: AXValue.self)
        switch AXValueGetType(ax) {
        case .cgPoint:
            var point = CGPoint.zero
            if AXValueGetValue(ax, .cgPoint, &point) { return [point.x, point.y] }
        case .cgSize:
            var size = CGSize.zero
            if AXValueGetValue(ax, .cgSize, &size) { return [size.width, size.height] }
        default: break
        }
        return String(describing: value)
    }
    if let array = value as? [AnyObject] { return array.map { encode($0) } }
    if let text = value as? String { return text }
    if let number = value as? NSNumber { return number }
    if let url = value as? URL { return url.absoluteString }
    return String(describing: value)
}

let rows: [[String: Any]] = elements.enumerated().map { index, element in
    var names: CFArray?
    let error = AXUIElementCopyAttributeNames(element, &names)
    var attributes: [String: Any] = [:]
    for name in names as? [String] ?? [] {
        let (readError, value) = attribute(element, name)
        var reading: [String: Any] = ["error": readError.rawValue]
        if let value { reading["value"] = encode(value) }
        attributes[name] = reading
    }
    return ["node": index, "path": paths[index], "attributeNamesError": error.rawValue, "attributes": attributes]
}
let output: [String: Any] = [
    "time": Date().timeIntervalSince1970, "pid": app.processIdentifier,
    "frontmostPid": NSWorkspace.shared.frontmostApplication?.processIdentifier ?? -1,
    "windowCount": windows.count, "nodeCount": rows.count, "gaps": gaps, "nodes": rows,
    "focusedWindow": attribute(application, "AXFocusedWindow").1.map(encode) ?? NSNull(),
    "focusedElement": attribute(application, "AXFocusedUIElement").1.map(encode) ?? NSNull(),
]
let data = try JSONSerialization.data(withJSONObject: output, options: [.sortedKeys])
FileHandle.standardOutput.write(data)
