import Foundation

// Inert host-port experiment. The runner's callback must mean actual return;
// this file supplies neither a socket carrier nor native eligibility.
final class HostAdmission {
    struct Target: Equatable {
        let peer: String
        let token: Int64
    }
    enum Outcome: Equatable { case returned, cancelled, failed, disposed }
    enum FocusOutcome: Equatable { case returned, refused, failed }
    struct Scope {
        let current: () -> Bool
        let cancel: () -> Void
        let onCancel: (@escaping () -> Void) -> Void
        let focus: (() throws -> Void) -> FocusOutcome
    }
    struct Ticket { let cancel: () -> Void }
    typealias Runner = (Target, Scope, @escaping (Bool) -> Void) -> Void
    // Cancellation/result callbacks are synchronous on the mutating thread.
    // An admission from Scheme inherits its eval fence: callbacks must only
    // signal bounded memory state, never perform I/O or wait for worker work.
    // The scheduler must enqueue and return; an inline scheduler is unsupported.
    typealias Schedule = (@escaping () -> Void) -> Void

    private final class Request {
        let target: Target
        var returned: ((Outcome) -> Void)?
        var cancellation: (() -> Void)?
        var cancelled = false
        var closed = false
        var dispatched = false
        var nativePending = false
        var runnerReturned = false
        var failed = false

        init(_ target: Target, _ returned: @escaping (Outcome) -> Void) {
            self.target = target
            self.returned = returned
        }
    }

    private typealias Effects = [() -> Void]
    private let lock = NSLock()
    private let schedule: Schedule
    private let run: Runner
    private var active: Request?
    private var waiting: Request?
    private var disposed = false

    init(schedule: Schedule? = nil, run: @escaping Runner) {
        // Blocking native APIs need a worker outside Swift's cooperative pool.
        // Only an active request receives a work item; waiting is just a value.
        let queue = DispatchQueue(label: "modaliser.host-admission-experiment")
        self.schedule = schedule ?? { job in queue.async(execute: DispatchWorkItem(block: job)) }
        self.run = run
    }

    // All state changes are synchronous. Effects include callback release:
    // a captured object's deinit must not run for the last time under our mutex.
    private func change(_ body: (inout Effects) -> Void) {
        var effects: Effects = []
        lock.lock()
        body(&effects)
        lock.unlock()
        for effect in effects { effect() }
    }

    private func isCurrent(_ request: Request) -> Bool {
        active === request && !request.closed && !request.cancelled && !disposed
    }

    private func outcome(_ request: Request) -> Outcome {
        disposed ? .disposed : request.cancelled ? .cancelled : request.failed ? .failed : .returned
    }

    private func report(_ request: Request, _ effects: inout Effects) {
        if let callback = request.returned {
            let result = outcome(request)
            request.returned = nil
            effects.append { callback(result) }
        }
        if let callback = request.cancellation {
            request.cancellation = nil
            effects.append { withExtendedLifetime(callback) {} }
        }
    }

    private func cancel(_ request: Request, _ effects: inout Effects) {
        guard !request.cancelled && (!request.closed || active === request) else { return }
        request.cancelled = true
        if let callback = request.cancellation {
            request.cancellation = nil
            effects.append(callback)
        }
        if active !== request {
            if waiting === request { waiting = nil }
            request.closed = true
            report(request, &effects)
        }
    }

    private func launch(_ request: Request, _ effects: inout Effects) {
        active = request
        effects.append { self.schedule { self.start(request) } }
    }

    private func retire(_ request: Request, _ effects: inout Effects) {
        guard active === request && request.runnerReturned && !request.nativePending else { return }
        active = nil
        report(request, &effects)
        if let next = waiting {
            waiting = nil
            launch(next, &effects)
        }
    }

    private func finish(_ request: Request, failed: Bool) {
        change { effects in
            guard active === request && !request.runnerReturned else { return }
            request.runnerReturned = true
            request.closed = true
            request.failed = request.failed || failed
            // Keep cancellation alive if native work still belongs to this slot.
            retire(request, &effects)
        }
    }

    private func start(_ request: Request) {
        lock.lock()
        let allowed = isCurrent(request)
        lock.unlock()
        guard allowed else {
            finish(request, failed: false)
            return
        }
        let scope = Scope(
            current: {
                self.lock.lock()
                defer { self.lock.unlock() }
                return self.isCurrent(request)
            },
            cancel: { self.change { self.cancel(request, &$0) } },
            onCancel: { callback in
                self.change { effects in
                    if request.cancelled {
                        effects.append(callback)
                    } else if self.active === request {
                        if let previous = request.cancellation {
                            effects.append { withExtendedLifetime(previous) {} }
                        }
                        request.cancellation = callback
                    }
                }
            },
            focus: { effect in self.focus(request, effect) }
        )
        run(request.target, scope) { self.finish(request, failed: $0) }
    }

    private func focus(_ request: Request, _ effect: () throws -> Void) -> FocusOutcome {
        lock.lock()
        guard isCurrent(request) && !request.dispatched else {
            lock.unlock()
            return .refused
        }
        request.dispatched = true
        request.nativePending = true
        lock.unlock()
        // No async/queued hop between claim and call entry. A cancellation that
        // wins the mutex after the claim cannot retract this one call.
        var result = FocusOutcome.returned
        do { try effect() } catch { result = .failed }
        change { effects in
            request.nativePending = false
            request.failed = request.failed || result == .failed
            retire(request, &effects)
        }
        return result
    }

    @discardableResult func submit(_ target: Target, returned: @escaping (Outcome) -> Void = { _ in }) -> Ticket {
        let request = Request(target, returned)
        change { effects in
            if disposed {
                request.closed = true
                report(request, &effects)
                return
            }
            let previous = waiting
            waiting = request
            // Publish first; either callback can synchronously submit a newer row.
            if let previous { cancel(previous, &effects) }
            if let active {
                cancel(active, &effects)
            } else {
                waiting = nil
                launch(request, &effects)
            }
        }
        return Ticket(cancel: { self.change { self.cancel(request, &$0) } })
    }

    func focusLost() {
        change { effects in
            if let active { cancel(active, &effects) }
            if let waiting { cancel(waiting, &effects) }
        }
    }

    func dispose() {
        change { effects in
            disposed = true
            if let active { cancel(active, &effects) }
            if let waiting { cancel(waiting, &effects) }
        }
    }
}
