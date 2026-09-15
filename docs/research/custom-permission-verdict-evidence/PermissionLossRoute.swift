import Foundation

protocol PermissionLossRecipient: AnyObject {
    func permissionLost(_ stage: String)
}

/// Weak current source/capture recipients. Observations cancel, never grant.
final class PermissionLossRoute {
    static let shared = PermissionLossRoute()
    private let lock = NSLock()
    private weak var recipient: (any PermissionLossRecipient)?
    private weak var capture: (any PermissionLossRecipient)?

    func installCapture(_ value: any PermissionLossRecipient) {
        lock.lock()
        capture = value
        lock.unlock()
    }

    func install(_ value: any PermissionLossRecipient) {
        lock.lock()
        recipient = value
        lock.unlock()
    }

    func observedLoss(_ stage: String) {
        lock.lock()
        let current = recipient
        let currentCapture = capture
        lock.unlock()
        // Keep the recipient alive through this bounded memory-only callback.
        // Never call into its admission lock while holding the route lock.
        currentCapture?.permissionLost(stage)
        current?.permissionLost(stage)
    }
}
