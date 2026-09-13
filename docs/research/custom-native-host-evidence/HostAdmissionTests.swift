import Darwin
import Foundation
import LispKit
import Testing

@testable import Modaliser

// This fixture imports the actual library and exercises its row operation.
// It never installs root.scm, dials a peer, starts an app or calls AX.
final class HostAdmissionExperimentLibrary: NativeLibrary {
    var owner: HostAdmission?

    override class var name: [String] { ["modaliser", "host-admission-native"] }
    override func dependencies() { self.`import`(from: ["lispkit", "base"], "define") }
    override func declarations() {
        define(Procedure("host-admit-native", admit))
    }
    private func admit(_ peer: Expr, _ token: Expr) throws -> Expr {
        let target = HostAdmission.Target(peer: try peer.asString(), token: try token.asInt64())
        owner?.submit(target)
        return .void
    }
}

private final class Box<Value>: @unchecked Sendable {
    private let lock = NSLock()
    private var value: Value
    init(_ value: Value) { self.value = value }
    func read() -> Value {
        lock.lock()
        defer { lock.unlock() }
        return value
    }
    func change(_ body: (inout Value) -> Void) {
        lock.lock()
        defer { lock.unlock() }
        body(&value)
    }
}

private final class Jobs: @unchecked Sendable {
    private let jobs = Box<[() -> Void]>([])
    var count: Int { jobs.read().count }
    func enqueue(_ job: @escaping () -> Void) { jobs.change { $0.append(job) } }
    func run() {
        var job: (() -> Void)?
        jobs.change { if !$0.isEmpty { job = $0.removeFirst() } }
        job?()
    }
}

private struct Invocation {
    let target: HostAdmission.Target
    let scope: HostAdmission.Scope
    let returned: (Bool) -> Void
}

private func target(_ token: Int64) -> HostAdmission.Target {
    HostAdmission.Target(peer: "/inert/peer-\(token).sock", token: token)
}

private func loaded(_ owner: HostAdmission) throws -> SchemeEngine {
    let engine = try SchemeEngine()
    try engine.context.libraries.register(libraryType: HostAdmissionExperimentLibrary.self)
    try engine.context.environment.import(HostAdmissionExperimentLibrary.name)
    let instance = try engine.context.libraries.lookup(HostAdmissionExperimentLibrary.self)
    let library = try #require(instance)
    library.owner = owner
    try engine.evaluate(
        """
        (import (prefix (modaliser apps vscode) code:))
        (define other-notifications '())
        (code:current-vscode-notify-runner
          (lambda (peer method params)
            (set! other-notifications (cons (list peer method params) other-notifications))))
        (define original-notify (code:current-vscode-notify-runner))
        (code:current-vscode-notify-runner
          (lambda (peer method params)
            (if (string=? method "focus-editor")
                (host-admit-native peer (cdr (assoc "token" params)))
                (original-notify peer method params))))
        """)
    return engine
}

@Suite("Native host admission experiment", .serialized)
struct NativeHostAdmissionTests {
    // Break: queue admission itself, launch every row, or re-read the pointer.
    @Test func schemeAdmissionPrecedesQueuedWork() throws {
        let jobs = Jobs()
        let calls = Box<[Invocation]>([])
        let owner = HostAdmission(schedule: jobs.enqueue) { target, scope, returned in
            calls.change { $0.append(Invocation(target: target, scope: scope, returned: returned)) }
        }
        let engine = try loaded(owner)
        try engine.evaluate(
            """
            (code:focus-editor-tab! '((peer . "/inert/image.sock") (token . 41)))
            """)
        #expect(jobs.count == 1, "admission schedules the active worker synchronously")
        #expect(calls.read().isEmpty)
        // The row operation carries no kind filter: an ordinary editor replaces
        // an image through the same entry, even before the first worker starts.
        try engine.evaluate(
            """
            (code:focus-editor-tab! '((peer . "/inert/text.sock") (token . 42)))
            (code:focus-editor-tab! '((peer . "/inert/latest.sock") (token . 43)))
            (code:focus-terminal! '((peer . "/inert/terminal.sock") (token . 44)))
            """)
        #expect(jobs.count == 1, "waiting rows allocate no queued worker")
        #expect(try engine.evaluate("(length other-notifications)") == .fixnum(1))
        jobs.run()  // The cancelled, not-yet-entered active worker retires.
        #expect(calls.read().isEmpty)
        #expect(jobs.count == 1)
        jobs.run()
        let call = try #require(calls.read().first)
        #expect(call.target == HostAdmission.Target(peer: "/inert/latest.sock", token: 43))
        #expect(calls.read().count == 1)
        call.returned(false)
        #expect(jobs.count == 0)
    }

    // Break: publish the new waiting row after invoking cancellation callbacks.
    @Test func reentrantCancellationKeepsTheNewestSelection() throws {
        let jobs = Jobs()
        let calls = Box<[Invocation]>([])
        let outcomes = Box<[String]>([])
        let owner = HostAdmission(schedule: jobs.enqueue) { t, s, r in
            calls.change { $0.append(Invocation(target: t, scope: s, returned: r)) }
        }
        owner.submit(target(1))
        jobs.run()
        let first = try #require(calls.read().first)
        first.scope.onCancel { owner.submit(target(3)) }
        owner.submit(target(2)) { outcome in outcomes.change { $0.append("two:\(outcome)") } }
        #expect(outcomes.read() == ["two:cancelled"])
        first.returned(false)
        jobs.run()
        #expect(calls.read().map(\.target.token) == [1, 3])
        calls.read().last?.returned(false)
    }

    // Break: retire on runner return, or drop cancellation when scope closes.
    @Test func nativeReturnOutlivesRunnerReturn() throws {
        let jobs = Jobs()
        let calls = Box<[Invocation]>([])
        let cancellations = Box(0)
        let outcomes = Box<[HostAdmission.Outcome]>([])
        let owner = HostAdmission(schedule: jobs.enqueue) { t, s, r in
            calls.change { $0.append(Invocation(target: t, scope: s, returned: r)) }
        }
        owner.submit(target(1)) { outcome in outcomes.change { $0.append(outcome) } }
        jobs.run()
        let first = try #require(calls.read().first)
        first.scope.onCancel { cancellations.change { $0 += 1 } }
        let entered = DispatchSemaphore(value: 0)
        let release = DispatchSemaphore(value: 0)
        let returned = DispatchSemaphore(value: 0)
        let nativeOutcome = Box<HostAdmission.FocusOutcome?>(nil)
        DispatchQueue.global().async {
            let result = first.scope.focus {
                entered.signal()
                _ = release.wait(timeout: .now() + 10)
            }
            nativeOutcome.change { $0 = result }
            returned.signal()
        }
        defer { release.signal() }
        try #require(entered.wait(timeout: .now() + 5) == .success)
        first.returned(false)
        owner.submit(target(2))
        owner.submit(target(3))
        #expect(cancellations.read() == 1, "cancellation stays live after runner return")
        #expect(jobs.count == 0, "pending native call retains the active slot")
        #expect(outcomes.read().isEmpty)
        release.signal()
        try #require(returned.wait(timeout: .now() + 5) == .success)
        #expect(nativeOutcome.read() == .returned)
        #expect(outcomes.read() == [.cancelled])
        #expect(jobs.count == 1)
        jobs.run()
        #expect(calls.read().map(\.target.token) == [1, 3])
        let forbidden = Box(0)
        #expect(first.scope.focus { forbidden.change { $0 += 1 } } == .refused)
        first.returned(false)  // stale duplicate cannot release the successor
        #expect(forbidden.read() == 0)
        #expect(jobs.count == 0)
        calls.read().last?.returned(false)
    }

    // Break: cancel only active work, then revive a waiting row when it starts.
    @Test func focusLossCancelsWaitingFromAdmission() throws {
        let jobs = Jobs()
        let calls = Box<[Invocation]>([])
        let waiting = Box<[HostAdmission.Outcome]>([])
        let owner = HostAdmission(schedule: jobs.enqueue) { t, s, r in
            calls.change { $0.append(Invocation(target: t, scope: s, returned: r)) }
        }
        owner.submit(target(1))
        jobs.run()
        owner.submit(target(2)) { result in waiting.change { $0.append(result) } }
        owner.focusLost()
        #expect(waiting.read() == [.cancelled], "focus loss consumes the waiting selection")
        let first = try #require(calls.read().first)
        #expect(first.scope.focus {} == .refused)
        first.returned(false)
        #expect(jobs.count == 0)
        owner.submit(target(3))  // A new explicit selection is a new lifetime.
        jobs.run()
        #expect(calls.read().map(\.target.token) == [1, 3])
        calls.read().last?.returned(false)
    }

    // Break: queue call entry after the claim, permit duplicate focus, or lose errors.
    @Test func focusCallEntersSynchronouslyAndFailsOnce() throws {
        enum Failure: Error { case native }
        let jobs = Jobs()
        let calls = Box<[Invocation]>([])
        let outcomes = Box<[HostAdmission.Outcome]>([])
        let owner = HostAdmission(schedule: jobs.enqueue) { t, s, r in
            calls.change { $0.append(Invocation(target: t, scope: s, returned: r)) }
        }
        owner.submit(target(1)) { outcome in outcomes.change { $0.append(outcome) } }
        jobs.run()
        let first = try #require(calls.read().first)
        var entered = false
        let thread = pthread_self()
        let result = first.scope.focus {
            #expect(pthread_equal(pthread_self(), thread) != 0, "call entry stays on the claiming thread")
            entered = true
            throw Failure.native
        }
        #expect(result == .failed)
        #expect(entered, "native entry occurs inside the synchronous focus invocation")
        #expect(first.scope.focus { Issue.record("second native call entered") } == .refused)
        first.returned(false)
        #expect(outcomes.read() == [.failed])
    }

    // Break: disposal releases an already entered native call or starts waiting work.
    @Test func disposalRetainsEnteredNativeWork() throws {
        let jobs = Jobs()
        let calls = Box<[Invocation]>([])
        let outcomes = Box<[HostAdmission.Outcome]>([])
        let cancellations = Box(0)
        let owner = HostAdmission(schedule: jobs.enqueue) { t, s, r in
            calls.change { $0.append(Invocation(target: t, scope: s, returned: r)) }
        }
        owner.submit(target(1)) { outcome in outcomes.change { $0.append(outcome) } }
        jobs.run()
        let first = try #require(calls.read().first)
        first.scope.onCancel { cancellations.change { $0 += 1 } }
        let entered = DispatchSemaphore(value: 0)
        let release = DispatchSemaphore(value: 0)
        let returned = DispatchSemaphore(value: 0)
        DispatchQueue.global().async {
            _ = first.scope.focus {
                entered.signal()
                _ = release.wait(timeout: .now() + 10)
            }
            returned.signal()
        }
        defer { release.signal() }
        try #require(entered.wait(timeout: .now() + 5) == .success)
        first.returned(false)
        owner.submit(target(2))
        owner.dispose()
        owner.submit(target(3)) { outcome in outcomes.change { $0.append(outcome) } }
        #expect(outcomes.read() == [.disposed])
        #expect(cancellations.read() == 1)
        #expect(jobs.count == 0)
        release.signal()
        try #require(returned.wait(timeout: .now() + 5) == .success)
        #expect(outcomes.read() == [.disposed, .disposed])
        #expect(jobs.count == 0)
    }

    // Break: blocking work retains either the state mutex or the engine fence.
    @Test func blockingWorkerLeavesSchemeAndAdmissionAvailable() throws {
        let entered = DispatchSemaphore(value: 0)
        let release = DispatchSemaphore(value: 0)
        let returned = DispatchSemaphore(value: 0)
        let owner = HostAdmission { _, scope, finish in
            _ = scope.focus {
                entered.signal()
                _ = release.wait(timeout: .now() + 10)
            }
            finish(false)
            returned.signal()
        }
        defer { release.signal() }
        let engine = try loaded(owner)
        try engine.evaluate("(code:focus-editor-tab! '((peer . \"/inert/one\") (token . 1)))")
        try #require(entered.wait(timeout: .now() + 5) == .success)
        #expect(try engine.evaluate("(+ 17 25)") == .fixnum(42))
        owner.submit(target(2))
        owner.focusLost()
        owner.dispose()
        release.signal()
        try #require(returned.wait(timeout: .now() + 5) == .success)
    }

    // Characterization: moving callbacks outside the owner mutex does not
    // release the engine's separate fence. The probe only attempts that lock.
    @Test func cancellationSignalInheritsTheSchemeFence() throws {
        let jobs = Jobs()
        let calls = Box<[Invocation]>([])
        let owner = HostAdmission(schedule: jobs.enqueue) { t, s, r in
            calls.change { $0.append(Invocation(target: t, scope: s, returned: r)) }
        }
        let engine = try loaded(owner)
        try engine.evaluate("(code:focus-editor-tab! '((peer . \"/inert/one\") (token . 1)))")
        jobs.run()
        let first = try #require(calls.read().first)
        let locked = Box<Bool?>(nil)
        first.scope.onCancel {
            let observed = DispatchSemaphore(value: 0)
            DispatchQueue.global().async {
                let acquired = engine.context.evalLock.try()
                if acquired { engine.context.evalLock.unlock() }
                locked.change { $0 = !acquired }
                observed.signal()
            }
            #expect(observed.wait(timeout: .now() + 5) == .success)
        }
        try engine.evaluate("(code:focus-editor-tab! '((peer . \"/inert/two\") (token . 2)))")
        #expect(locked.read() == true)
        first.returned(false)
        owner.dispose()
        jobs.run()
    }

    // Break: retain a stale cancellation capture after full retirement, or
    // release it early while a closed scope still owns a native call.
    @Test func cancellationCaptureLivesUntilNativeRetirement() throws {
        final class Capture {}
        final class WeakCapture {
            weak var value: Capture?
            init(_ value: Capture?) { self.value = value }
        }
        let jobs = Jobs()
        let calls = Box<[Invocation]>([])
        let owner = HostAdmission(schedule: jobs.enqueue) { t, s, r in
            calls.change { $0.append(Invocation(target: t, scope: s, returned: r)) }
        }
        owner.submit(target(1))
        jobs.run()
        let first = try #require(calls.read().first)
        var capture: Capture? = Capture()
        let retained = WeakCapture(capture)
        first.scope.onCancel { [capture] in withExtendedLifetime(capture) {} }
        capture = nil
        let entered = DispatchSemaphore(value: 0)
        let release = DispatchSemaphore(value: 0)
        let returned = DispatchSemaphore(value: 0)
        DispatchQueue.global().async {
            _ = first.scope.focus {
                entered.signal()
                _ = release.wait(timeout: .now() + 10)
            }
            returned.signal()
        }
        defer { release.signal() }
        try #require(entered.wait(timeout: .now() + 5) == .success)
        first.returned(false)
        #expect(retained.value != nil)
        release.signal()
        try #require(returned.wait(timeout: .now() + 5) == .success)
        #expect(retained.value == nil, "full retirement releases the cancellation capture")
    }

    // Break: lose cancellation before subscriber registration, or let a stale
    // ticket affect a new invocation of the identical peer/token pair.
    @Test func repeatedRowHasANewLifetime() throws {
        let jobs = Jobs()
        let calls = Box<[Invocation]>([])
        let cancelled = Box(0)
        let owner = HostAdmission(schedule: jobs.enqueue) { t, s, r in
            calls.change { $0.append(Invocation(target: t, scope: s, returned: r)) }
        }
        let ticket = owner.submit(target(1))
        jobs.run()
        let first = try #require(calls.read().first)
        ticket.cancel()
        first.scope.onCancel { cancelled.change { $0 += 1 } }
        #expect(cancelled.read() == 1, "late registration receives the existing cancellation")
        first.returned(false)
        owner.submit(target(1))
        jobs.run()
        let second = try #require(calls.read().last)
        ticket.cancel()
        first.returned(true)
        #expect(first.scope.current() == false)
        #expect(second.scope.current())
        #expect(first.scope.focus { Issue.record("stale repeated-row focus entered") } == .refused)
        #expect(second.scope.focus {} == .returned)
        second.returned(false)
    }
}
