import Foundation

/// Current-process permission generation. No event or selection is replayed.
final class KeyboardPermissionGate {
    private let lock = NSLock()
    private var generation: UInt64 = 0
    private var suspended = false
    private var cleaned = true

    func ticket() -> UInt64? {
        lock.lock(); defer { lock.unlock() }
        return suspended ? nil : generation
    }

    func permits(_ ticket: UInt64) -> Bool {
        lock.lock(); defer { lock.unlock() }
        return !suspended && ticket == generation
    }

    func suspend() -> Bool {
        lock.lock(); defer { lock.unlock() }
        guard !suspended else { return false }
        suspended = true
        cleaned = false
        if generation < UInt64.max { generation += 1 }
        return true
    }

    func finishCleanup() {
        lock.lock(); defer { lock.unlock() }
        cleaned = true
    }

    /// Called only after a fresh granted observation on the tap thread.
    func resume() -> Bool {
        lock.lock(); defer { lock.unlock() }
        guard suspended, cleaned, generation < UInt64.max else { return false }
        suspended = false
        return true
    }
}
