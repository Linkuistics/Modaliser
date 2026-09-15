import Foundation

/// Experiment evidence only. No decision reads this bounded journal. Counters
/// may wrap without affecting authority; a verifier must reject reused IDs.
enum PermissionWitness {
    private static let lock = NSLock()
    private static var rows: [[String: Any]] = []
    private static var sequence: UInt64 = 0
    private static var observation: UInt64 = 0
    private static var dropped: UInt64 = 0

    static func begin(_ revision: UInt64) -> UInt64 {
        lock.lock()
        defer { lock.unlock() }
        observation &+= 1
        append("observation-start", ["observation": String(observation), "revision": String(revision)])
        return observation
    }

    static func add(_ stage: String, _ fields: [String: Any] = [:]) {
        lock.lock()
        defer { lock.unlock() }
        append(stage, fields)
    }

    private static func append(_ stage: String, _ fields: [String: Any]) {
        sequence &+= 1
        var row = fields
        row["stage"] = stage
        row["seq"] = String(sequence)
        row["time"] = Date().timeIntervalSince1970
        row["mainThread"] = Thread.isMainThread
        if rows.count == 512 {
            rows.removeFirst()
            dropped &+= 1
        }
        rows.append(row)
    }

    static func snapshot() -> [String: Any] {
        lock.lock()
        defer { lock.unlock() }
        return ["events": rows, "lastSequence": String(sequence), "dropped": String(dropped)]
    }
}

/// Current-process permission generation. No event or selection is replayed.
final class KeyboardPermissionGate {
    private let lock = NSLock()
    private var generation: UInt64 = 0
    private var suspended = false
    private var cleaned = true
    private var cleanupRequested = false
    private var observationRevision: UInt64 = 0
    private var usableRevision: UInt64?
    // Correlation only: neither field is consulted by an authority predicate.
    private var usableObservation: UInt64?
    private var resumedWitness: [String: Any] = [:]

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
        usableObservation = nil
        PermissionWitness.add("loss", ["revision": String(observationRevision), "alreadySuspended": suspended])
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
        PermissionWitness.add("cleanup-finished", ["revision": String(observationRevision)])
    }

    // Consumed on the tap thread after any preceding callback has returned.
    func takeCleanupRequest() -> Bool {
        lock.lock()
        defer { lock.unlock() }
        let requested = cleanupRequested
        cleanupRequested = false
        if requested { PermissionWitness.add("tap-cleanup-taken", ["revision": String(observationRevision)]) }
        return requested
    }

    func beginObservation() -> UInt64 {
        lock.lock()
        defer { lock.unlock() }
        return observationRevision
    }

    @discardableResult
    func observedUsableAccess(_ revision: UInt64, observation: UInt64? = nil) -> Bool {
        lock.lock()
        defer { lock.unlock() }
        let accepted = suspended && revision == observationRevision && revision < UInt64.max
        PermissionWitness.add(
            "usable-admission",
            [
                "observation": observation.map(String.init) as Any? ?? NSNull(),
                "revision": String(revision), "currentRevision": String(observationRevision),
                "accepted": accepted,
            ])
        guard suspended, revision == observationRevision, revision < UInt64.max else { return false }
        usableRevision = revision
        usableObservation = observation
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
        resumedWitness = [
            "observation": usableObservation.map(String.init) as Any? ?? NSNull(),
            "revision": String(observationRevision), "cleaned": cleaned,
            "cleanupRequested": cleanupRequested,
        ]
        PermissionWitness.add("resume-admitted", resumedWitness)
        return true
    }

    /// Called only for diagnostics after resume, on that same tap thread.
    func lastResumeWitness() -> [String: Any] {
        lock.lock()
        defer { lock.unlock() }
        return resumedWitness
    }
}

/// Separate diagnostic stream. Call only after releasing owner locks.
enum DenialDeliveryWitness {
    private static let lock = NSLock()
    private static var events: [[String: Any]] = []
    private static var sequence: UInt64 = 0
    private static var dropped: UInt64 = 0

    static func add(_ stage: String, _ fields: [String: Any]) {
        lock.lock()
        defer { lock.unlock() }
        sequence &+= 1
        var row = fields
        row["stage"] = stage
        row["seq"] = String(sequence)
        row["time"] = Date().timeIntervalSince1970
        row["mainThread"] = Thread.isMainThread
        if events.count == 512 { events.removeFirst(); dropped &+= 1 }
        events.append(row)
    }

    static func snapshot() -> [String: Any] {
        lock.lock()
        defer { lock.unlock() }
        return ["events": events, "lastSequence": String(sequence), "dropped": String(dropped)]
    }
}
