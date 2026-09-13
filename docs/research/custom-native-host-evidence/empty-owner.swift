import Foundation

// Empty-owner control for the first admission behavior. It has the same test
// interface and deliberately never admits or schedules an editor selection.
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
    typealias Schedule = (@escaping () -> Void) -> Void

    init(schedule: Schedule? = nil, run: @escaping Runner) {}
    @discardableResult func submit(_ target: Target, returned: @escaping (Outcome) -> Void = { _ in }) -> Ticket {
        Ticket(cancel: {})
    }
    func focusLost() {}
    func dispose() {}
}
