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
    private var skips: [String: Int] = [:]
    private var counters: [String: Int] = [:]
    private var cleanup: (() -> Void)?
    private var publication: (() -> Void)?
    private var deferCancellation = false

    private func record(_ name: String, _ stage: String) {
        sequence += 1
        if rows.count == 256 { rows.removeFirst() }
        rows.append(["sequence": sequence, "name": name, "stage": stage,
                     "time": ProcessInfo.processInfo.systemUptime, "counters": counters])
    }

    func arm(_ stage: String, skip: Int = 0) {
        condition.lock()
        defer { condition.unlock() }
        precondition(["source-read", "source-return", "image-read", "native-queue", "prepared-return", "focus-return", "source-reply", "registration-cleanup", "source-publication"].contains(stage))
        precondition(!held.contains(stage))
        armed.insert(stage)
        skips[stage] = skip
        record("armed", stage)
    }

    func release(_ stage: String) {
        condition.lock()
        armed.remove(stage)
        held.remove(stage)
        record("released", stage)
        let completion = stage == "registration-cleanup" ? cleanup : (stage == "source-publication" ? publication : nil)
        if stage == "registration-cleanup" { cleanup = nil }
        if stage == "source-publication" { publication = nil }
        condition.broadcast()
        condition.unlock()
        completion?()
    }

    var registrationCancellationDeferred: Bool {
        condition.lock()
        defer { condition.unlock() }
        return deferCancellation
    }

    func deferRegistrationCancellation(_ value: Bool) {
        condition.lock()
        deferCancellation = value
        record(value ? "deferred-cancellation-control" : "synchronous-cancellation", "registration")
        condition.unlock()
    }

    // An executable scheduling control: hold the already queued cleanup without
    // blocking the main loop or the real source/native workers.
    func enqueueCleanup(_ body: @escaping () -> Void) {
        DispatchQueue.main.async {
            self.condition.lock()
            if self.armed.remove("registration-cleanup") != nil {
                precondition(self.cleanup == nil)
                self.cleanup = body
                self.held.insert("registration-cleanup")
                self.record("held", "registration-cleanup")
                self.condition.unlock()
            } else {
                self.condition.unlock()
                body()
            }
        }
    }

    func checkpoint(_ stage: String) {
        condition.lock()
        defer { condition.unlock() }
        guard armed.contains(stage) else { return }
        if let skip = skips[stage], skip > 0 { skips[stage] = skip - 1; return }
        armed.remove(stage)
        precondition(!Thread.isMainThread)
        held.insert(stage)
        record("held", stage)
        while held.contains(stage) { condition.wait() }
        record("returned", stage)
    }

    // Hold the already enqueued readiness closure without blocking the main
    // loop or its source worker. Release invokes that exact closure on main.
    func enqueuePublication(_ body: @escaping () -> Void) {
        DispatchQueue.main.async {
            self.condition.lock()
            if self.armed.remove("source-publication") != nil {
                precondition(self.publication == nil)
                self.publication = body
                self.held.insert("source-publication")
                self.record("held", "source-publication")
                self.condition.unlock()
            } else {
                self.condition.unlock()
                body()
            }
        }
    }

    func count(_ name: String) {
        condition.lock()
        counters[name, default: 0] += 1
        condition.unlock()
    }

    func mark(_ name: String) {
        condition.lock()
        record(name, "owner")
        condition.unlock()
    }

    func publish() {
        let value = snapshot()
        do {
            let data = try JSONSerialization.data(withJSONObject: value, options: [.sortedKeys])
            try data.write(to: URL(fileURLWithPath: "/tmp/k153-lifetime.json"), options: .atomic)
        } catch { preconditionFailure("lifetime journal failed: \(error)") }
    }

    // Instrument control survives a deliberately released controller. No closure
    // in this timer owns that controller; it can only release an armed test gate.
    func pollRelease() {
        let path = "/tmp/k153-release.json"
        if let data = FileManager.default.contents(atPath: path),
           let stage = String(data: data, encoding: .utf8) {
            try? FileManager.default.removeItem(atPath: path)
            release(stage)
        }
        publish()
    }

    func releasedObject(_ stage: String) {
        condition.lock()
        record("object-released", stage)
        condition.unlock()
    }

    func snapshot() -> [String: Any] {
        condition.lock()
        defer { condition.unlock() }
        return ["armed": armed.sorted(), "held": held.sorted(), "events": rows, "sequence": sequence, "counters": counters]
    }
}
