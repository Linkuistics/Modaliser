import Foundation

// Test deadlines fail the test; they never cancel or replace an entered read.
private func waitUntil(_ message: String, _ condition: () -> Bool) {
    let deadline = Date().addingTimeInterval(5)
    while !condition() {
        precondition(Date() < deadline, message)
        Thread.sleep(forTimeInterval: 0.001)
    }
}

private final class ReadControl {
    let entered = DispatchSemaphore(value: 0)
    let release = DispatchSemaphore(value: 0)
    private let lock = NSLock()
    private var count = 0
    let verdict: PermissionAccessVerdict

    init(_ verdict: PermissionAccessVerdict) { self.verdict = verdict }

    func read() -> PermissionAccessVerdict {
        precondition(!Thread.isMainThread, "native work cannot run on the requesting main thread")
        lock.lock()
        count += 1
        lock.unlock()
        entered.signal()
        precondition(release.wait(timeout: .now() + 5) == .success, "read release never arrived")
        return verdict
    }

    func awaitEntry() {
        precondition(entered.wait(timeout: .now() + 5) == .success, "read never entered")
    }

    var calls: Int {
        lock.lock()
        defer { lock.unlock() }
        return count
    }
}

private func cleanedGate() -> KeyboardPermissionGate {
    let gate = KeyboardPermissionGate()
    precondition(gate.suspend())
    precondition(gate.takeCleanupRequest())
    gate.finishCleanup()
    return gate
}

@main
enum AccessWorkerCheck {
    static func main() {
        // One occupied slot spans the actual read and delivery. Competing
        // callers cannot allocate a replacement while that read is held.
        do {
            let gate = cleanedGate()
            let control = ReadControl(.usable)
            let worker = PermissionAccessWorker(
                gate: gate, read: control.read,
                loss: {
                    preconditionFailure("usable read cannot report denial")
                })
            worker.request()
            control.awaitEntry()
            DispatchQueue.concurrentPerform(iterations: 100) { _ in worker.request() }
            precondition(worker.pending && control.calls == 1)
            precondition(!gate.resume(), "pending read is not usable access")
            control.release.signal()
            waitUntil("worker stayed occupied after return") { !worker.pending }
            precondition(gate.resume())
            worker.stop()
        }

        // Loss while an older positive read is held fences its eventual result,
        // including repeated loss while capture is already suspended.
        do {
            let gate = cleanedGate()
            let control = ReadControl(.usable)
            let worker = PermissionAccessWorker(gate: gate, read: control.read, loss: {})
            worker.request()
            control.awaitEntry()
            precondition(!gate.suspend())
            control.release.signal()
            waitUntil("stale read did not return") { !worker.pending }
            precondition(!gate.resume(), "stale positive revived capture")
            worker.request()
            control.awaitEntry()
            control.release.signal()
            waitUntil("fresh read did not return") { !worker.pending }
            precondition(control.calls == 2 && gate.resume())
            worker.stop()
        }

        // Stopping admission preserves ownership until the blocking read really
        // returns. Its late success cannot grant the stopped worker's gate.
        do {
            let gate = cleanedGate()
            let control = ReadControl(.usable)
            var worker: PermissionAccessWorker? = PermissionAccessWorker(gate: gate, read: control.read, loss: {})
            weak var retained = worker
            worker!.request()
            control.awaitEntry()
            worker!.stop()
            worker!.request()
            precondition(worker!.pending && control.calls == 1)
            worker = nil
            precondition(retained != nil, "entered probe lost its owner")
            control.release.signal()
            waitUntil("owner survived completed read") { retained == nil }
            precondition(!gate.resume(), "stopped worker granted recovery")
        }

        // Unknown is neither a success nor permission denial. An actual denied
        // verdict cancels memory outside the worker lock and holds its slot
        // through that delivery (reentrant request must not deadlock or replace).
        do {
            let gate = cleanedGate()
            let control = ReadControl(.unknown)
            let worker = PermissionAccessWorker(
                gate: gate, read: control.read,
                loss: {
                    preconditionFailure("unknown was treated as denial")
                })
            worker.request()
            control.awaitEntry()
            control.release.signal()
            waitUntil("unknown read did not return") { !worker.pending }
            precondition(!gate.resume())
            worker.stop()
        }
        do {
            let gate = KeyboardPermissionGate()
            let old = gate.ticket()!
            let control = ReadControl(.denied)
            let delivered = DispatchSemaphore(value: 0)
            var worker: PermissionAccessWorker!
            worker = PermissionAccessWorker(
                gate: gate, read: control.read,
                loss: {
                    precondition(worker.pending)
                    worker.request()
                    _ = gate.suspend()
                    delivered.signal()
                })
            worker.request()
            control.awaitEntry()
            control.release.signal()
            precondition(delivered.wait(timeout: .now() + 5) == .success)
            waitUntil("loss delivery did not return") { !worker.pending }
            precondition(control.calls == 1 && !gate.permits(old) && gate.ticket() == nil)
            worker.stop()
            worker = nil
        }
        print(
            "serial access worker: exclusion, real-return lifetime, stop, unknown, reentrant denial and stale success pass"
        )
    }
}
