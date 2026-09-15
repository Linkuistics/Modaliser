import Foundation

enum PermissionAccessVerdict { case usable, denied, unknown }

/// One serial entered probe. Cancellation never replaces an outstanding call.
/// The injectable read is the only blocking operation; no lock spans it.
final class PermissionAccessWorker {
    private let lock = NSLock()
    private let queue = DispatchQueue(label: "modaliser.permission-access")
    private let gate: KeyboardPermissionGate
    private let read: (UInt64, UInt64) -> PermissionAccessVerdict
    private let loss: (UInt64, UInt64, [String: Any]) -> Void
    private let origin: () -> [String: Any]
    private var running = false
    private var stopped = false

    convenience init(
        gate: KeyboardPermissionGate, read: @escaping () -> PermissionAccessVerdict,
        loss: @escaping () -> Void
    ) {
        self.init(gate: gate, readObservation: { _, _ in read() }, loss: loss)
    }

    init(
        gate: KeyboardPermissionGate, readObservation: @escaping (UInt64, UInt64) -> PermissionAccessVerdict,
        loss: @escaping () -> Void
    ) {
        self.gate = gate
        self.read = readObservation
        self.loss = { _, _, _ in loss() }
        self.origin = { [:] }
    }

    init(
        gate: KeyboardPermissionGate, readObservation: @escaping (UInt64, UInt64) -> PermissionAccessVerdict,
        origin: @escaping () -> [String: Any],
        lossObservation: @escaping (UInt64, UInt64, [String: Any]) -> Void
    ) {
        self.gate = gate
        self.read = readObservation
        self.loss = lossObservation
        self.origin = origin
    }

    func request() {
        lock.lock()
        guard !running && !stopped else {
            lock.unlock()
            return
        }
        running = true
        let revision = gate.beginObservation()
        let observation = PermissionWitness.begin(revision)
        lock.unlock()
        queue.async {
            let origin = self.origin()
            let result = self.read(observation, revision)
            self.lock.lock()
            PermissionWitness.add(
                "worker-result",
                [
                    "observation": String(observation), "revision": String(revision),
                    "verdict": String(describing: result), "stopped": self.stopped,
                ])
            if !self.stopped, case .usable = result {
                self.gate.observedUsableAccess(revision, observation: observation)
            }
            let denied =
                !self.stopped
                && {
                    if case .denied = result { return true }
                    return false
                }()
            self.lock.unlock()
            // Keep the occupied slot through delivery of the memory-only loss.
            if denied {
                self.loss(observation, revision, origin)
                DenialDeliveryWitness.add("delivery-return", [
                    "observation": String(observation), "revision": String(revision),
                ])
            }
            self.lock.lock()
            PermissionWitness.add(
                "observation-finished",
                [
                    "observation": String(observation), "revision": String(revision), "denialDelivered": denied,
                ])
            self.running = false
            self.lock.unlock()
        }
    }

    func stop() {
        lock.lock()
        stopped = true
        PermissionWitness.add("worker-stopped", ["pending": running])
        lock.unlock()
    }

    var pending: Bool {
        lock.lock()
        defer { lock.unlock() }
        return running
    }
}
