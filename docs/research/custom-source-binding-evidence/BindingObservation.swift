import AppKit
import ApplicationServices
import Foundation

enum BindingRefusal: Error { case refused(String) }

// Reads only. A source marker must be in the captured native window, whose
// process and focused-window identity are checked on every complete pass.
final class BindingObservation {
    let pid: pid_t
    let window: AXUIElement
    let application: AXUIElement
    let started = ProcessInfo.processInfo.systemUptime
    var reads = 0
    var attempts = 0
    var largestTree = 0

    init(pid: pid_t, window: AXUIElement) {
        self.pid = pid
        self.window = window
        application = AXUIElementCreateApplication(pid)
    }

    var elapsed: Double { ProcessInfo.processInfo.systemUptime - started }
    func require(_ value: Bool, _ reason: String) throws {
        if !value { throw BindingRefusal.refused(reason) }
    }
    func read(_ element: AXUIElement, _ attribute: String) throws -> CFTypeRef? {
        try require(reads < 12000 && elapsed < 3, "native-observation-bound")
        reads += 1
        var result: CFTypeRef?
        let error = AXUIElementCopyAttributeValue(element, attribute as CFString, &result)
        if error == .noValue || error == .attributeUnsupported { return nil }
        try require(error == .success, "AX read \(attribute): \(error.rawValue)")
        return result
    }
    func focusedWindow() throws -> AXUIElement {
        try require(NSWorkspace.shared.frontmostApplication?.processIdentifier == pid, "native-process-changed")
        guard let value = try read(application, "AXFocusedWindow"),
            CFGetTypeID(value) == AXUIElementGetTypeID()
        else { throw BindingRefusal.refused("native-window-missing") }
        let current = unsafeBitCast(value, to: AXUIElement.self)
        try require(CFEqual(current, window), "native-window-changed")
        return current
    }
    func find(_ marker: String, current: () -> Bool) throws {
        try require(AXIsProcessTrusted(), "native-permission-unavailable")
        let exposed = AXUIElementSetAttributeValue(application, "AXManualAccessibility" as CFString, kCFBooleanTrue)
        try require(exposed == .success, "native-exposure: \(exposed.rawValue)")
        while true {
            try require(current(), "source-cancelled")
            _ = try focusedWindow()
            attempts += 1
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
            try require(matches.count <= 1, "ambiguous-source-marker")
            if let match = matches.first {
                guard let owner = try read(match, "AXWindow"), CFGetTypeID(owner) == AXUIElementGetTypeID() else {
                    throw BindingRefusal.refused("marker-window-missing")
                }
                try require(CFEqual(unsafeBitCast(owner, to: AXUIElement.self), window), "marker-window-mismatch")
                _ = try focusedWindow()
                return
            }
            // No readiness delay. A complete missing-marker pass may repeat
            // only while this experiment's cumulative read/time bounds permit.
        }
    }
}
