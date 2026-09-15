import CoreGraphics
import Foundation

/// Diagnostic only. The tap writes bounded memory; the fixture reads it later.
enum InputProbe {
    private static let lock = NSLock()
    private static var rows: [[String: Any]] = []
    private static var sequence = 0
    private static var dropped = 0
    static weak var capture: KeyboardCapture?

    static func event(_ stage: String, type: CGEventType, event: CGEvent) {
        add(stage, ["type": type.rawValue,
                    "keyCode": event.getIntegerValueField(.keyboardEventKeycode),
                    "flags": event.flags.rawValue,
                    "tag": event.getIntegerValueField(.eventSourceUserData),
                    "eventTime": event.timestamp])
    }

    static func add(_ stage: String, _ fields: [String: Any] = [:]) {
        lock.lock()
        defer { lock.unlock() }
        sequence += 1
        var row = fields
        row["stage"] = stage
        row["seq"] = sequence
        row["time"] = Date().timeIntervalSince1970
        if rows.count == 512 { rows.removeFirst(); dropped += 1 }
        rows.append(row)
    }

    static func snapshot() -> [String: Any] {
        lock.lock()
        var result: [String: Any] = ["events": rows, "lastSequence": sequence, "dropped": dropped,
                "permissionWitness": PermissionWitness.snapshot()]
        lock.unlock()
        result["denialDelivery"] = DenialDeliveryWitness.snapshot()
        return result
    }
}
