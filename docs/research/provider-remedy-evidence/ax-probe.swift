import AppKit
import ApplicationServices
import Foundation

// Guest-only diagnostic. It must never be run against the user's desktop.
func attribute(_ element: AXUIElement, _ name: String) -> CFTypeRef? {
    var value: CFTypeRef?
    guard AXUIElementCopyAttributeValue(element, name as CFString, &value) == .success else { return nil }
    return value
}

func inspect(_ element: AXUIElement, path: [Int], depth: Int) -> [String: Any] {
    var row: [String: Any] = ["path": path]
    for key in ["AXRole", "AXSubrole", "AXTitle", "AXDescription", "AXIdentifier", "AXDOMIdentifier", "AXDOMClassList", "AXFocused", "AXEnabled"] {
        if let value = attribute(element, key) { row[key] = value }
    }
    if let value = attribute(element, "AXValue") as? String { row["AXValue"] = String(value.prefix(160)) }
    for (key, type) in [("AXPosition", AXValueType.cgPoint), ("AXSize", AXValueType.cgSize)] {
        if let value = attribute(element, key), CFGetTypeID(value) == AXValueGetTypeID() {
            let axValue = unsafeBitCast(value, to: AXValue.self)
            if type == .cgPoint {
                var point = CGPoint.zero
                if AXValueGetValue(axValue, type, &point) { row[key] = [point.x, point.y] }
            } else {
                var size = CGSize.zero
                if AXValueGetValue(axValue, type, &size) { row[key] = [size.width, size.height] }
            }
        }
    }
    var focusedSettable = DarwinBoolean(false)
    row["focusSettableResult"] = AXUIElementIsAttributeSettable(element, "AXFocused" as CFString, &focusedSettable).rawValue
    row["focusSettable"] = focusedSettable.boolValue
    if depth < 45, let children = attribute(element, "AXChildren") as? [AXUIElement] {
        row["children"] = children.enumerated().map { inspect($0.element, path: path + [$0.offset], depth: depth + 1) }
    }
    return row
}

guard CommandLine.arguments.contains("--owned-guest") else {
    fatalError("Run only through TestAnyware in the owned guest, with --owned-guest")
}
guard let app = NSRunningApplication.runningApplications(withBundleIdentifier: "com.microsoft.VSCode").first else {
    fatalError("Code is not running in this guest")
}
let element = AXUIElementCreateApplication(app.processIdentifier)
var output: [String: Any] = ["trusted": AXIsProcessTrusted(), "pid": app.processIdentifier]
if CommandLine.arguments.contains("--enable") {
    output["manualAccessibilityResult"] = AXUIElementSetAttributeValue(element, "AXManualAccessibility" as CFString, kCFBooleanTrue).rawValue
}
let windows = attribute(element, "AXWindows") as? [AXUIElement] ?? []
output["windows"] = windows.enumerated().map { inspect($0.element, path: [$0.offset], depth: 0) }
let data = try JSONSerialization.data(withJSONObject: output, options: [.prettyPrinted, .sortedKeys])
FileHandle.standardOutput.write(data)
