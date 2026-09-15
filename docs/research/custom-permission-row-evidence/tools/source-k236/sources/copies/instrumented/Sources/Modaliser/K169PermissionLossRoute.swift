import Foundation

protocol PermissionLossRecipient: AnyObject {
    func permissionLost(_ stage: String)
    func recordedPermissionLoss(_ stage: String) -> [[String: Any]]
    func permissionRevision() -> UInt64?
    func denialOrigin() -> [String: Any]
}

extension PermissionLossRecipient {
    func recordedPermissionLoss(_ stage: String) -> [[String: Any]] {
        permissionLost(stage)
        return []
    }
    func permissionRevision() -> UInt64? { nil }
    func denialOrigin() -> [String: Any] { [:] }
}

/// Weak current source/capture recipients. Observations cancel, never grant.
final class PermissionLossRoute {
    static let shared = PermissionLossRoute()
    private let lock = NSLock()
    private weak var recipient: (any PermissionLossRecipient)?
    private var sourceIdentity: UInt64 = 0
    private var captureIdentity: UInt64 = 0
    private weak var capture: (any PermissionLossRecipient)?

    func installCapture(_ value: any PermissionLossRecipient) {
        lock.lock()
        captureIdentity &+= 1
        capture = value
        lock.unlock()
    }

    func install(_ value: any PermissionLossRecipient) {
        lock.lock()
        sourceIdentity &+= 1
        recipient = value
        lock.unlock()
    }

    func sourceOrigin() -> [String: Any] {
        lock.lock()
        let current = recipient
        let identity = sourceIdentity
        lock.unlock()
        return ["sourceIdentity": current == nil ? NSNull() : String(identity) as Any,
                "state": current?.denialOrigin() ?? [:]]
    }

    func observedLoss(_ stage: String, observation: UInt64? = nil, revision: UInt64? = nil, origin: [String: Any] = [:]) {
        lock.lock()
        let current = recipient
        let currentCapture = capture
        let sourceID = sourceIdentity
        let captureID = captureIdentity
        lock.unlock()
        // Keep the recipient alive through this bounded memory-only callback.
        // Never call into its admission lock while holding the route lock.
        let captureBefore = currentCapture?.permissionRevision()
        currentCapture?.permissionLost(stage)
        let before = currentCapture?.permissionRevision()
        let transitions = current?.recordedPermissionLoss(stage) ?? []
        let after = currentCapture?.permissionRevision()
        // Equal, non-saturated brackets establish the revision during source
        // arbitration. Differing brackets are unresolved, never authority.
        DenialDeliveryWitness.add("source-delivery", [
            "cause": stage, "origin": origin,
            "observation": observation.map(String.init) as Any? ?? NSNull(),
            "revision": revision.map(String.init) as Any? ?? NSNull(),
            "captureBefore": captureBefore.map(String.init) as Any? ?? NSNull(),
            "revisionBeforeSource": before.map(String.init) as Any? ?? NSNull(),
            "revisionAfterSource": after.map(String.init) as Any? ?? NSNull(),
            "sourceIdentity": current == nil ? NSNull() : String(sourceID) as Any,
            "captureIdentity": currentCapture == nil ? NSNull() : String(captureID) as Any,
            "transitions": transitions,
        ])
    }
}
