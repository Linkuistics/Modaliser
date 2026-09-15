// TestAnyware guest-only stimulus. Acts on the real Settings permission switch
// without activating Settings or invoking a Modaliser cancellation fixture.
import AppKit
import ApplicationServices
import Foundation

enum StimulusFailure: Error { case refused(String), staleElement(String) }

func attribute(_ element: AXUIElement, _ name: String) throws -> CFTypeRef? {
    var value: CFTypeRef?
    let error = AXUIElementCopyAttributeValue(element, name as CFString, &value)
    if error == .noValue || error == .attributeUnsupported { return nil }
    if error == .invalidUIElement { throw StimulusFailure.staleElement(name) }
    guard error == .success else { throw StimulusFailure.refused("\(name): \(error.rawValue)") }
    return value
}

func run() throws -> [String: Any] {
    guard (2...3).contains(CommandLine.arguments.count),
          ["inspect", "off", "on"].contains(CommandLine.arguments[1])
    else { throw StimulusFailure.refused("expected inspect, off or on") }
    let mode = CommandLine.arguments[1]
    let permission = CommandLine.arguments.count == 3 ? CommandLine.arguments[2] : "accessibility"
    guard ["accessibility", "listen"].contains(permission) else {
        throw StimulusFailure.refused("expected accessibility or listen permission")
    }
    let pane = permission == "listen" ? "Input Monitoring" : "Accessibility"
    guard let settings = NSRunningApplication.runningApplications(withBundleIdentifier: "com.apple.systempreferences").first
    else { throw StimulusFailure.refused("Settings must already be open") }
    let app = AXUIElementCreateApplication(settings.processIdentifier)
    guard let windows = try attribute(app, "AXWindows") as? [AXUIElement]
    else { throw StimulusFailure.refused("Settings windows unavailable") }
    var candidates: [AXUIElement] = []
    var count = 0
    var staleNodes = 0
    func walk(_ element: AXUIElement, depth: Int) throws {
        count += 1
        guard count <= 1200, depth <= 24 else { throw StimulusFailure.refused("bounded Settings tree exceeded") }
        do {
            if try attribute(element, "AXIdentifier") as? String == "Modaliser_Toggle" {
                candidates.append(element)
            }
            if let children = try attribute(element, "AXChildren") as? [AXUIElement] {
                for child in children { try walk(child, depth: depth + 1) }
            }
        } catch StimulusFailure.staleElement {
            // A discarded Settings descendant has no identity to act on.
            // Only discovery skips it; target validation and action still fail closed.
            staleNodes += 1
        }
    }
    for window in windows where try attribute(window, "AXTitle") as? String == pane {
        try walk(window, depth: 0)
    }
    guard candidates.count == 1, let target = candidates.first,
          try attribute(target, "AXRole") as? String == "AXCheckBox",
          let oldValue = try attribute(target, "AXValue") as? NSNumber
    else { throw StimulusFailure.refused("expected one identified Modaliser permission checkbox") }
    let front = NSWorkspace.shared.frontmostApplication
    var result: [String: Any] = [
        "mode": mode, "permission": permission, "pane": pane,
        "before": oldValue.intValue, "nodes": count, "staleNodes": staleNodes,
        "settingsPID": settings.processIdentifier, "helperTrusted": AXIsProcessTrusted(),
        "frontBefore": front?.bundleIdentifier ?? "", "pidBefore": front?.processIdentifier ?? 0,
        "started": Date().timeIntervalSince1970,
    ]
    // Emit before entering each fallible native operation. If a later read
    // throws or never returns, actions.jsonl retains the completed prefix.
    func journal(_ phase: String) throws {
        var entry = result
        entry["phase"] = phase
        let data = try JSONSerialization.data(withJSONObject: entry, options: [.sortedKeys])
        FileHandle.standardError.write(data + Data([10]))
    }
    if mode != "inspect" {
        guard front?.bundleIdentifier == "com.microsoft.VSCode" else {
            throw StimulusFailure.refused("Code must remain frontmost for the permission-first control")
        }
        let desired = mode == "on" ? 1 : 0
        guard oldValue.intValue != desired else { throw StimulusFailure.refused("switch already in requested state") }
        try journal("action-enter")
        result["action"] = AXUIElementPerformAction(target, kAXPressAction as CFString).rawValue
        result["actionReturned"] = Date().timeIntervalSince1970
        try journal("action-return")
    }
    var observations: [[String: Any]] = []
    let limit = ProcessInfo.processInfo.systemUptime + 2
    let desired = mode == "off" ? 0 : 1
    var actual = -1
    for _ in 0..<100 {
        try journal("read-enter")
        actual = (try attribute(target, "AXValue") as? NSNumber)?.intValue ?? -1
        observations.append(["time": Date().timeIntervalSince1970, "value": actual])
        result["observations"] = observations
        try journal("read-return")
        if mode == "inspect" || actual == desired || ProcessInfo.processInfo.systemUptime >= limit { break }
        // Settings may publish its new value after the successful press returns.
        // Only reads repeat. This guard cannot interrupt an entered AX read.
        Thread.sleep(forTimeInterval: 0.02)
    }
    result["after"] = actual
    result["observations"] = observations
    result["frontAfter"] = NSWorkspace.shared.frontmostApplication?.bundleIdentifier ?? ""
    result["pidAfter"] = NSWorkspace.shared.frontmostApplication?.processIdentifier ?? 0
    result["ended"] = Date().timeIntervalSince1970
    return result
}

do {
    let result = try run()
    let data = try JSONSerialization.data(withJSONObject: result, options: [.sortedKeys])
    print(String(decoding: data, as: UTF8.self))
} catch {
    fputs("Permission stimulus refused: \(error)\n", stderr)
    exit(1)
}
