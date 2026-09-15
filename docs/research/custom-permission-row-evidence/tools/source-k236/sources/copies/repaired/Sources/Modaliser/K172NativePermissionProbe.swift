import AppKit
import ApplicationServices

/// Trial remote application-role probe; its native recovery verdict still needs
/// guest qualification. It supplies no peer identity or source readiness.
final class NativePermissionProbe {
    private let lock = NSLock()
    private var targetPID: pid_t = 0
    private var observer: NSObjectProtocol?
    private var notificationCenter: NotificationCenter?

    func start() {
        precondition(Thread.isMainThread)
        update(NSWorkspace.shared.frontmostApplication)
        let center = NSWorkspace.shared.notificationCenter
        let token = center.addObserver(
            forName: NSWorkspace.didActivateApplicationNotification, object: nil, queue: .main
        ) { [weak self] note in
            self?.update(note.userInfo?[NSWorkspace.applicationUserInfoKey] as? NSRunningApplication)
        }
        lock.lock()
        notificationCenter = center
        observer = token
        lock.unlock()
    }

    private func update(_ app: NSRunningApplication?) {
        lock.lock()
        targetPID = app?.processIdentifier ?? 0
        lock.unlock()
    }

    func stop() {
        // ARC may call the capture's idempotent stop from its retiring thread.
        // Use the stored thread-safe center; never fetch NSWorkspace there.
        lock.lock()
        let token = observer
        let center = notificationCenter
        observer = nil
        notificationCenter = nil
        lock.unlock()
        if let token { center?.removeObserver(token) }
    }

    func read(_ observation: UInt64 = 0, revision: UInt64 = 0) -> PermissionAccessVerdict {
        precondition(!Thread.isMainThread)
        lock.lock()
        let pid = targetPID
        lock.unlock()
        let before = AXIsProcessTrusted()
        guard before else {
            record(observation, revision, pid, before, nil, nil, nil, .denied)
            return .denied
        }
        // Self-access cannot demonstrate authority to observe another process.
        guard pid > 0 && pid != getpid() else {
            record(observation, revision, pid, before, nil, nil, nil, .unknown)
            return .unknown
        }
        let application = AXUIElementCreateApplication(pid)
        var value: CFTypeRef?
        LifetimeProbe.shared.count("permission-probe-enter")
        let result = AXUIElementCopyAttributeValue(application, kAXRoleAttribute as CFString, &value)
        LifetimeProbe.shared.count("permission-probe-return")
        let after = AXIsProcessTrusted()
        let verdict: PermissionAccessVerdict
        if result == .apiDisabled || !after {
            verdict = .denied
        } else {
            verdict = result == .success && value as? String == kAXApplicationRole ? .usable : .unknown
        }
        record(observation, revision, pid, before, after, result.rawValue, value, verdict)
        return verdict
    }

    private func record(
        _ observation: UInt64, _ revision: UInt64, _ pid: pid_t, _ before: Bool,
        _ after: Bool?, _ error: Int32?, _ value: CFTypeRef?, _ verdict: PermissionAccessVerdict
    ) {
        let role = value as? String
        let fields: [String: Any] = [
            "observation": String(observation), "revision": String(revision),
            "targetPID": pid, "callingPID": getpid(), "trustedBefore": before,
            "trustedAfter": after.map { $0 as Any } ?? NSNull(),
            "readPerformed": error != nil, "axError": error.map { $0 as Any } ?? NSNull(),
            "attribute": error == nil ? NSNull() : kAXRoleAttribute as Any,
            "stringType": String(CFStringGetTypeID()),
            "valueType": value.map { String(CFGetTypeID($0)) } as Any? ?? NSNull(),
            "role": role.map { String(decoding: $0.utf8.prefix(128), as: UTF8.self) } as Any? ?? NSNull(),
            "roleTruncated": role.map { $0.utf8.prefix(129).count > 128 } ?? false,
            "verdict": String(describing: verdict), "mainThread": Thread.isMainThread,
        ]
        PermissionWitness.add("native-verdict", fields)
        InputProbe.add("native-permission-observed", fields)
    }
}
