import Foundation

/// Current-process permission generation. No event or selection is replayed.
final class KeyboardPermissionGate {
    private let lock = NSLock()
    private var generation: UInt64 = 0
    private var suspended = false
    private var cleaned = true
    private var cleanupRequested = false
    private var observationRevision: UInt64 = 0
    private var usableRevision: UInt64?

    func ticket() -> UInt64? {
        lock.lock()
        defer { lock.unlock() }
        return suspended ? nil : generation
    }

    func permits(_ ticket: UInt64) -> Bool {
        lock.lock()
        defer { lock.unlock() }
        return !suspended && ticket == generation
    }

    func suspend() -> Bool {
        lock.lock()
        defer { lock.unlock() }
        // Every loss fences a probe already in flight, even while suspended.
        if observationRevision < UInt64.max { observationRevision += 1 }
        usableRevision = nil
        guard !suspended else { return false }
        suspended = true
        cleaned = false
        cleanupRequested = true
        if generation < UInt64.max { generation += 1 }
        return true
    }

    func finishCleanup() {
        lock.lock()
        defer { lock.unlock() }
        cleaned = true
    }

    // Consumed on the tap thread after any preceding callback has returned.
    func takeCleanupRequest() -> Bool {
        lock.lock()
        defer { lock.unlock() }
        let requested = cleanupRequested
        cleanupRequested = false
        return requested
    }

    func beginObservation() -> UInt64 {
        lock.lock()
        defer { lock.unlock() }
        return observationRevision
    }

    @discardableResult
    func observedUsableAccess(_ revision: UInt64) -> Bool {
        lock.lock()
        defer { lock.unlock() }
        guard suspended, revision == observationRevision, revision < UInt64.max else { return false }
        usableRevision = revision
        return true
    }

    /// Tap-thread recovery requires both a current native success and cleanup.
    func resume() -> Bool {
        lock.lock()
        defer { lock.unlock() }
        guard suspended, cleaned, !cleanupRequested, generation < UInt64.max,
            usableRevision == observationRevision
        else { return false }
        suspended = false
        return true
    }
}
