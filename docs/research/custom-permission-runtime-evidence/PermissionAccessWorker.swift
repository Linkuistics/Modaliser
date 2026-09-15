import Foundation

enum PermissionAccessVerdict { case usable, denied, unknown }

/// One serial entered probe. Cancellation never replaces an outstanding call.
/// The injectable read is the only blocking operation; no lock spans it.
final class PermissionAccessWorker {
    private let lock = NSLock()
    private let queue = DispatchQueue(label: "modaliser.permission-access")
    private let gate: KeyboardPermissionGate
    private let read: () -> PermissionAccessVerdict
    private let loss: () -> Void
    private var running = false
    private var stopped = false

    init(
        gate: KeyboardPermissionGate, read: @escaping () -> PermissionAccessVerdict,
        loss: @escaping () -> Void
    ) {
        self.gate = gate
        self.read = read
        self.loss = loss
    }

    func request() {
        lock.lock()
        guard !running && !stopped else {
            lock.unlock()
            return
        }
        running = true
        let revision = gate.beginObservation()
        lock.unlock()
        queue.async {
            let result = self.read()
            self.lock.lock()
            if !self.stopped, case .usable = result {
                self.gate.observedUsableAccess(revision)
            }
            let denied =
                !self.stopped
                && {
                    if case .denied = result { return true }
                    return false
                }()
            self.lock.unlock()
            // Keep the occupied slot through delivery of the memory-only loss.
            if denied { self.loss() }
            self.lock.lock()
            self.running = false
            self.lock.unlock()
        }
    }

    func stop() {
        lock.lock()
        stopped = true
        lock.unlock()
    }

    var pending: Bool {
        lock.lock()
        defer { lock.unlock() }
        return running
    }
}
