import AppKit
import ApplicationServices

/// Trial remote application-role probe; its native recovery verdict still needs
/// guest qualification. It supplies no peer identity or source readiness.
final class NativePermissionProbe {
    private let lock = NSLock()
    private var targetPID: pid_t = 0
    private var observer: NSObjectProtocol?
    private var notificationCenter: NotificationCenter?
    // Accessed only by the serial permission worker.
    private var previous = ""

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

    func read() -> PermissionAccessVerdict {
        precondition(!Thread.isMainThread)
        lock.lock()
        let pid = targetPID
        lock.unlock()
        let before = AXIsProcessTrusted()
        guard before else {
            record(pid, before, false, nil)
            return .denied
        }
        // Self-access cannot demonstrate authority to observe another process.
        guard pid > 0 && pid != getpid() else { return .unknown }
        let application = AXUIElementCreateApplication(pid)
        var value: CFTypeRef?
        LifetimeProbe.shared.count("permission-probe-enter")
        let result = AXUIElementCopyAttributeValue(application, kAXRoleAttribute as CFString, &value)
        LifetimeProbe.shared.count("permission-probe-return")
        let after = AXIsProcessTrusted()
        record(pid, before, after, result.rawValue)
        if result == .apiDisabled || !after { return .denied }
        return result == .success && value as? String == kAXApplicationRole ? .usable : .unknown
    }

    private func record(_ pid: pid_t, _ before: Bool, _ after: Bool, _ error: Int32?) {
        let signature = "\(pid):\(before):\(after):\(String(describing: error))"
        guard signature != previous else { return }
        previous = signature
        InputProbe.add(
            "native-permission-observed",
            [
                "targetPID": pid, "trustedBefore": before,
                "trustedAfter": after, "axError": error.map { $0 as Any } ?? NSNull(),
                "mainThread": Thread.isMainThread,
            ])
    }
}
