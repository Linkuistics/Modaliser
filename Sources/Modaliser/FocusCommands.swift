import AppKit

typealias FocusedWindow = (ownerPid: pid_t, windowId: CGWindowID, frame: CGRect)

struct RunningApp {
    let pid: pid_t
    let url: URL?
    let bundleID: String?

    func matches(bundleID: String?, path: String) -> Bool {
        if let bundleID, !bundleID.isEmpty, let runningID = self.bundleID, !runningID.isEmpty {
            return runningID == bundleID
        }
        return url?.standardizedFileURL.path == path
    }
}

/// Only the app delegate connects Scheme focus requests to the user's desktop.
@MainActor
protocol FocusDesktop {
    var now: ContinuousClock.Instant { get }
    var runningApps: [RunningApp] { get }
    var frontmostPID: pid_t? { get }
    var pointer: CGPoint { get }
    func applicationURL(_ name: String, bundleOnly: Bool) -> URL?
    func bundleIdentifier(at url: URL) -> String?
    func open(_ url: URL, byPath: Bool)
    func activate(_ pid: pid_t)
    func raise(_ pid: pid_t, _ id: CGWindowID, _ title: String)
    func readFocus(_ reply: @escaping (FocusedWindow?) -> Void)
    func schedule(at time: ContinuousClock.Instant, _ action: @escaping () -> Void)
    func move(to point: CGPoint)
    func flash()
}

@MainActor
final class FocusCommands {
    private let desktop: FocusDesktop
    private var pending: Request?

    // Only the current request can consume a reply or a timeout. Identity
    // distinguishes consecutive commands even when they name the same window.
    private final class Request {
        let deadline: ContinuousClock.Instant
        var owners: Set<pid_t> = []
        var windowID: CGWindowID = 0

        init(start: ContinuousClock.Instant) {
            deadline = start + .milliseconds(500)
        }
    }

    init(desktop: FocusDesktop) {
        self.desktop = desktop
    }

    func window(pid: pid_t, id: CGWindowID, title: String) {
        let request = begin()
        request.owners = [pid]
        request.windowID = id
        if id == 0 {
            desktop.activate(pid)
        } else {
            desktop.raise(pid, id, title)
        }
        waitForFocus(request)
    }

    func launch(_ name: String) {
        open {
            desktop.applicationURL(name, bundleOnly: false).map { ($0, false) }
        }
    }

    func activate(bundleID: String?, path: String?) {
        open {
            if let bundleID, !bundleID.isEmpty, let url = desktop.applicationURL(bundleID, bundleOnly: true) {
                return (url, false)
            }
            return path.map { (URL(fileURLWithPath: $0), true) }
        }
    }

    private func begin() -> Request {
        let request = Request(start: desktop.now)
        pending = request
        return request
    }

    private func open(resolve: () -> (url: URL, byPath: Bool)?) {
        let request = begin()
        let running = desktop.runningApps
        guard let (url, byPath) = resolve() else {
            pending = nil
            return
        }
        let bundleID = desktop.bundleIdentifier(at: url)
        let path = url.standardizedFileURL.path
        request.owners = Set(running.filter { $0.matches(bundleID: bundleID, path: path) }.map(\.pid))
        desktop.open(url, byPath: byPath)
        guard !request.owners.isEmpty else {
            pending = nil
            return
        }
        waitForFocus(request)
    }

    private func waitForFocus(_ request: Request) {
        // An AX read can outlive the entire wait. The deadline must fire independently.
        desktop.schedule(at: request.deadline) { [weak self] in
            self?.finish(request, frame: nil)
        }
        poll(request)
    }

    private func poll(_ request: Request) {
        guard pending === request, desktop.now < request.deadline else { return }
        guard let pid = desktop.frontmostPID, request.owners.contains(pid) else {
            retry(request)
            return
        }
        desktop.readFocus { [weak self] window in
            guard let self, pending === request, desktop.now < request.deadline else { return }
            guard let window, window.ownerPid == pid, desktop.frontmostPID == pid,
                request.windowID == 0 || request.windowID == window.windowId,
                window.frame.size.width > 0, window.frame.size.height > 0,
                window.frame.midX.isFinite, window.frame.midY.isFinite
            else {
                retry(request)
                return
            }
            finish(request, frame: window.frame)
        }
    }

    private func retry(_ request: Request) {
        let next = desktop.now + .milliseconds(16)
        if next < request.deadline {
            desktop.schedule(at: next) { [weak self] in self?.poll(request) }
        }
    }

    private func finish(_ request: Request, frame: CGRect?) {
        guard pending === request else { return }
        pending = nil
        if let frame, !frame.contains(desktop.pointer) {
            desktop.move(to: CGPoint(x: frame.midX, y: frame.midY))
        }
        desktop.flash()
    }
}

@MainActor
final class MacFocusDesktop: FocusDesktop {
    private let highlight = CursorHighlightController()

    var now: ContinuousClock.Instant { .now }
    var frontmostPID: pid_t? { NSWorkspace.shared.frontmostApplication?.processIdentifier }

    // Snapshot before resolving names or asking Launch Services to open anything.
    // https://developer.apple.com/documentation/appkit/nsworkspace/runningapplications
    var runningApps: [RunningApp] {
        NSWorkspace.shared.runningApplications.map {
            RunningApp(pid: $0.processIdentifier, url: $0.bundleURL, bundleID: $0.bundleIdentifier)
        }
    }

    func applicationURL(_ name: String, bundleOnly: Bool) -> URL? {
        if bundleOnly { return NSWorkspace.shared.urlForApplication(withBundleIdentifier: name) }
        return AppLibrary.resolveApplicationURL(name)
    }

    func bundleIdentifier(at url: URL) -> String? {
        Bundle(url: url)?.bundleIdentifier
    }

    func open(_ url: URL, byPath: Bool) {
        if byPath {
            NSWorkspace.shared.open(url)
        } else {
            NSWorkspace.shared.openApplication(at: url, configuration: NSWorkspace.OpenConfiguration())
        }
    }

    func activate(_ pid: pid_t) {
        WindowManipulator.activateApp(ownerPID: pid)
    }

    func raise(_ pid: pid_t, _ id: CGWindowID, _ title: String) {
        WindowManipulator.focusWindow(ownerPID: pid, windowId: id, title: title)
    }

    func readFocus(_ reply: @escaping (FocusedWindow?) -> Void) {
        Task { reply(await Self.focusedWindow()) }
    }

    private nonisolated static func focusedWindow() async -> FocusedWindow? {
        // A main window can exist without keyboard focus.
        WindowManipulator.focusedWindowIdentity(allowMain: false)
    }

    func schedule(at time: ContinuousClock.Instant, _ action: @escaping () -> Void) {
        Task {
            do {
                try await Task.sleep(until: time, clock: .continuous)
            } catch {
                return
            }
            action()
        }
    }

    // AX bounds and Quartz share a top-left origin, including negative display offsets.
    var pointer: CGPoint {
        let location = NSEvent.mouseLocation
        return CGPoint(x: location.x, y: (NSScreen.screens.first?.frame.height ?? 0) - location.y)
    }

    func move(to point: CGPoint) {
        // https://developer.apple.com/documentation/coregraphics/cgwarpmousecursorposition(_:)
        CGWarpMouseCursorPosition(point)
    }

    func flash() {
        highlight.flash(.defaults)
    }
}
