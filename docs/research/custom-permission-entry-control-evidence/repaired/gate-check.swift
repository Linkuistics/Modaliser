import Foundation

@main
enum Check {
    static func main() {
        let trustOnly = KeyboardPermissionGate()
        precondition(trustOnly.suspend())
        precondition(trustOnly.takeCleanupRequest())
        trustOnly.finishCleanup()
        precondition(!trustOnly.resume(), "completed cleanup plus trust alone is insufficient")

        let gate = KeyboardPermissionGate()
        let initial = gate.ticket()!
        precondition(gate.permits(initial))
        precondition(gate.suspend())
        precondition(!gate.suspend(), "one cleanup per observed loss")
        precondition(gate.ticket() == nil && !gate.permits(initial))
        precondition(!gate.resume(), "cleanup precedes resumption")
        gate.finishCleanup()
        precondition(gate.ticket() == nil, "cleanup does not grant permission")
        precondition(!gate.resume(), "positive trust alone cannot restore capture")
        let beforeLoss = gate.beginObservation()
        precondition(!gate.suspend())
        precondition(!gate.observedUsableAccess(beforeLoss), "every loss fences an entered probe")
        precondition(gate.observedUsableAccess(gate.beginObservation()))
        precondition(!gate.resume(), "tap cleanup request must be consumed")
        precondition(gate.takeCleanupRequest())
        precondition(!gate.takeCleanupRequest())
        precondition(gate.resume())
        precondition(!gate.permits(initial), "restoration cannot revive old work")
        let fresh = gate.ticket()!
        precondition(fresh != initial && gate.permits(fresh))
        precondition(gate.suspend())
        precondition(!gate.permits(fresh))
        precondition(gate.takeCleanupRequest())
        precondition(gate.observedUsableAccess(gate.beginObservation()))
        precondition(!gate.resume(), "native success cannot bypass canonical cleanup")
        gate.finishCleanup()
        precondition(gate.resume())
        precondition(!gate.permits(initial) && !gate.permits(fresh))
        print("permission generation: stale work, native success, tap/canonical cleanup and repeated loss pass")
    }
}
