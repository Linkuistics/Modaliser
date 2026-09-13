import Foundation

// Empty red control: the actual peer never sees the submitted selection.
final class SwiftCarrier {
    init(
        observe: @escaping (String, Int64) -> Void = { _, _ in },
        scheduleNative: HostAdmission.Schedule? = nil,
        effect: @escaping (HostAdmission.Target) throws -> Void = { _ in }
    ) {}
    private lazy var owner = HostAdmission { _, _, returned in returned(false) }
    func submit(_ peer: String, _ token: Int64) { owner.submit(.init(peer: peer, token: token)) }
    func focusLost() { owner.focusLost() }
    func dispose() { owner.dispose() }
}
