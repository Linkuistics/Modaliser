import Foundation

protocol PermissionLossRecipient: AnyObject {
    func permissionLost(_ stage: String)
}

/// One weak current recipient. Observations carry cancellation, never a grant.
final class PermissionLossRoute {
    static let shared = PermissionLossRoute()
    private let lock = NSLock()
    private weak var recipient: (any PermissionLossRecipient)?

    func install(_ value: any PermissionLossRecipient) {
        lock.lock()
        recipient = value
        lock.unlock()
    }

    func observedLoss(_ stage: String) {
        lock.lock()
        let current = recipient
        lock.unlock()
        // Keep the recipient alive through this bounded memory-only callback.
        // Never call into its admission lock while holding the route lock.
        current?.permissionLost(stage)
    }
}
