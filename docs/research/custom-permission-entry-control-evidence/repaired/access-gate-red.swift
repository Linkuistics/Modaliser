import Foundation

@main
enum AccessGateRegression {
    static func main() {
        let gate = KeyboardPermissionGate()
        precondition(gate.suspend())
        gate.finishCleanup()
        // Calling resume after cleanup supplies no successful AX observation.
        // The inherited gate nevertheless accepts this trust-only recovery.
        precondition(!gate.resume(), "native denial must not recover on trust alone")
    }
}
