import Foundation

@main
enum Check {
    static func main() {
        let gate = KeyboardPermissionGate()
        let initial = gate.ticket()!
        precondition(gate.permits(initial))
        precondition(gate.suspend())
        precondition(!gate.suspend(), "one cleanup per observed loss")
        precondition(gate.ticket() == nil && !gate.permits(initial))
        precondition(!gate.resume(), "cleanup precedes resumption")
        gate.finishCleanup()
        precondition(gate.ticket() == nil, "cleanup does not grant permission")
        precondition(gate.resume())
        precondition(!gate.permits(initial), "restoration cannot revive old work")
        let fresh = gate.ticket()!
        precondition(fresh != initial && gate.permits(fresh))
        precondition(gate.suspend())
        precondition(!gate.permits(fresh))
        gate.finishCleanup()
        precondition(gate.resume())
        precondition(!gate.permits(initial) && !gate.permits(fresh))
        print("permission generation: stale work, cleanup ordering and repeated loss checks pass")
    }
}
