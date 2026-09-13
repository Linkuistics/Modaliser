// Separate agent-launched, read-only control. Never used as the event source.
import AppKit
import ApplicationServices
import Foundation

var result: [String: Any] = ["trusted": AXIsProcessTrusted()]
if let app = NSWorkspace.shared.frontmostApplication {
    result["pid"] = app.processIdentifier
    result["bundle"] = app.bundleIdentifier ?? ""
    let element = AXUIElementCreateApplication(app.processIdentifier)
    var window: CFTypeRef?
    let status = AXUIElementCopyAttributeValue(element, kAXFocusedWindowAttribute as CFString, &window)
    result["windowRead"] = status.rawValue
    if let window, CFGetTypeID(window) == AXUIElementGetTypeID() {
        var title: CFTypeRef?
        let status = AXUIElementCopyAttributeValue(window as! AXUIElement, kAXTitleAttribute as CFString, &title)
        result["titleRead"] = status.rawValue
        result["title"] = title as? String ?? ""
    }
}
let data = try JSONSerialization.data(withJSONObject: result, options: .sortedKeys)
FileHandle.standardOutput.write(data)
