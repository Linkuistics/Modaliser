import Foundation

// Controlled return seams for this experiment only. A gate holds one actual
// worker inside its call; it never manufactures a return or cancellation.
final class LifetimeProbe {
    static let shared = LifetimeProbe()
    private let condition = NSCondition()
    private var armed: Set<String> = []
    private var held: Set<String> = []
    private var rows: [[String: Any]] = []
    private var sequence = 0

    private func record(_ name: String, _ stage: String) {
        sequence += 1
        if rows.count == 256 { rows.removeFirst() }
        rows.append(["sequence": sequence, "name": name, "stage": stage,
                     "time": ProcessInfo.processInfo.systemUptime])
    }

    func arm(_ stage: String) {
        condition.lock()
        defer { condition.unlock() }
        precondition(["source-read", "source-return", "image-read", "native-queue", "focus-return"].contains(stage))
        precondition(!held.contains(stage))
        armed.insert(stage)
        record("armed", stage)
    }

    func release(_ stage: String) {
        condition.lock()
        armed.remove(stage)
        held.remove(stage)
        record("released", stage)
        condition.broadcast()
        condition.unlock()
    }

    func checkpoint(_ stage: String) {
        condition.lock()
        defer { condition.unlock() }
        guard armed.remove(stage) != nil else { return }
        precondition(!Thread.isMainThread)
        held.insert(stage)
        record("held", stage)
        while held.contains(stage) { condition.wait() }
        record("returned", stage)
    }

    func releasedObject(_ stage: String) {
        condition.lock()
        record("object-released", stage)
        condition.unlock()
    }

    func snapshot() -> [String: Any] {
        condition.lock()
        defer { condition.unlock() }
        return ["armed": armed.sorted(), "held": held.sorted(), "events": rows, "sequence": sequence]
    }
}
