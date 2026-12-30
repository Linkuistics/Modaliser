import AppKit
import Testing

@testable import Modaliser

@MainActor
private final class Desktop: FocusDesktop {
    enum Effect: Equatable {
        case activate(pid_t)
        case raise(pid_t, CGWindowID, String)
        case open(URL, byPath: Bool)
        case move(CGPoint)
        case flash(CGPoint)
    }

    let app = URL(fileURLWithPath: "/Apps/Editor.app")
    var runningApps: [RunningApp] = []
    var now = ContinuousClock.now
    var frontmostPID: pid_t? = 12
    var pointer = CGPoint(x: 25, y: 50)
    var window: FocusedWindow? = (12, 7, CGRect(x: -500, y: -400, width: 400, height: 200))
    var effects: [Effect] = []
    var held: ((FocusedWindow?) -> Void)?
    var holdRead = false
    var timers: [(ContinuousClock.Instant, () -> Void)] = []

    func applicationURL(_ name: String, bundleOnly: Bool) -> URL? {
        name == "org.editor" || (!bundleOnly && name == "Editor") ? app : nil
    }

    func bundleIdentifier(at url: URL) -> String? {
        url == app ? "org.editor" : nil
    }

    func open(_ url: URL, byPath: Bool) {
        effects.append(.open(url, byPath: byPath))
        if runningApps.isEmpty {
            runningApps = [RunningApp(pid: 12, url: url, bundleID: bundleIdentifier(at: url))]
        }
    }

    func activate(_ pid: pid_t) { effects.append(.activate(pid)) }
    func raise(_ pid: pid_t, _ id: CGWindowID, _ title: String) { effects.append(.raise(pid, id, title)) }
    func move(to point: CGPoint) {
        effects.append(.move(point))
        pointer = point
    }
    func flash() { effects.append(.flash(pointer)) }

    func readFocus(_ reply: @escaping (FocusedWindow?) -> Void) {
        if holdRead { held = reply } else { reply(window) }
    }

    func schedule(at time: ContinuousClock.Instant, _ action: @escaping () -> Void) {
        timers.append((time, action))
    }

    func advance(_ ms: Int) {
        let end = now + .milliseconds(ms)
        while let index = timers.indices.min(by: { timers[$0].0 < timers[$1].0 }), timers[index].0 <= end {
            let (time, action) = timers.remove(at: index)
            now = time
            action()
        }
        now = end
    }
}

@Suite("Focus command cursor feedback")
@MainActor
struct FocusCommandTests {
    private let desktop = Desktop()
    private let select = "(focus-window '((ownerPid . 12) (windowId . 7) (text . \"A\") (x . 10) (y . 20)))"
    private let centre = CGPoint(x: -300, y: -300)

    private nonisolated func engine() async throws -> SchemeEngine {
        let focus = await FocusCommands(desktop: desktop)
        return try SchemeEngine(focus: focus)
    }

    @Test func reselectUsesCurrentPointerAndLiveFrame() async throws {
        let engine = try await engine()
        try engine.evaluate(select)
        #expect(desktop.effects == [.raise(12, 7, "A"), .move(centre), .flash(centre)])
        desktop.pointer = CGPoint(x: -200, y: -220)
        try engine.evaluate(select)
        desktop.advance(700)
        #expect(
            desktop.effects == [
                .raise(12, 7, "A"), .move(centre), .flash(centre),
                .raise(12, 7, "A"), .flash(CGPoint(x: -200, y: -220)),
            ])
    }

    @Test func projectNeedsTheExactWindowEvenWhenTitlesMatch() async throws {
        let engine = try await engine()
        try engine.evaluate("(import (prefix (modaliser apps vscode) code:))")
        desktop.window?.windowId = 8
        try engine.evaluate("(code:focus-window! '((ownerPid . 12) (windowId . 7) (title . \"A\")))")
        desktop.advance(200)
        #expect(desktop.effects == [.raise(12, 7, "A")])
        desktop.window = (12, 7, CGRect(x: 100, y: 100, width: 100, height: 100))
        desktop.pointer = CGPoint(x: 120, y: 130)
        desktop.advance(40)
        #expect(desktop.effects == [.raise(12, 7, "A"), .flash(CGPoint(x: 120, y: 130))])
    }

    @Test func ownerOnlyWaitsThroughChooserRestoration() async throws {
        let engine = try await engine()
        desktop.frontmostPID = 44
        try engine.evaluate("(focus-window '((ownerPid . 12)))")
        desktop.advance(100)
        #expect(desktop.effects == [.activate(12)])
        desktop.frontmostPID = 12
        desktop.advance(40)
        #expect(desktop.effects == [.activate(12), .move(centre), .flash(centre)])
    }

    @Test func unusableBoundsExpireOnceInPlace() async throws {
        let engine = try await engine()
        let target = desktop.window
        desktop.window = nil
        try engine.evaluate(select)
        desktop.advance(200)
        desktop.window = (12, 7, .zero)
        desktop.advance(299)
        #expect(desktop.effects == [.raise(12, 7, "A")])
        desktop.pointer = CGPoint(x: 1, y: 2)
        desktop.advance(1)
        desktop.window = target
        desktop.advance(600)
        #expect(desktop.effects == [.raise(12, 7, "A"), .flash(CGPoint(x: 1, y: 2))])
    }

    @Test func deadlineWinsAgainstSlowRead() async throws {
        let engine = try await engine()
        desktop.holdRead = true
        try engine.evaluate(select)
        let reply = try #require(desktop.held)
        desktop.advance(500)
        #expect(desktop.effects == [.raise(12, 7, "A"), .flash(CGPoint(x: 25, y: 50))])
        reply(desktop.window)
        desktop.advance(500)
        #expect(desktop.effects.count == 2)
    }

    @Test func lateReplyCannotBeatQueuedTimeout() async throws {
        let engine = try await engine()
        desktop.holdRead = true
        try engine.evaluate(select)
        let reply = try #require(desktop.held)
        desktop.now += .milliseconds(501)
        reply(desktop.window)
        let timeout = try #require(desktop.timers.first)
        timeout.1()
        #expect(desktop.effects == [.raise(12, 7, "A"), .flash(CGPoint(x: 25, y: 50))])
    }

    @Test func runningBundleWithoutPathWaitsForItsOwnWindow() async throws {
        let engine = try await engine()
        desktop.runningApps = [RunningApp(pid: 12, url: nil, bundleID: "org.editor")]
        desktop.window?.ownerPid = 44
        try engine.evaluate("(activate-app '((bundleId . \"org.editor\")))")
        desktop.advance(200)
        #expect(desktop.effects == [.open(desktop.app, byPath: false)])
        desktop.window?.ownerPid = 12
        desktop.advance(40)
        #expect(desktop.effects == [.open(desktop.app, byPath: false), .move(centre), .flash(centre)])
    }

    @Test func pathAloneCanIdentifyAnAppWithoutABundleID() async throws {
        let engine = try await engine()
        let path = URL(fileURLWithPath: "/Apps/Other.app")
        desktop.runningApps = [RunningApp(pid: 12, url: path, bundleID: nil)]
        try engine.evaluate("(activate-app '((path . \"/Apps/Other.app\")))")
        #expect(desktop.effects == [.open(path, byPath: true), .move(centre), .flash(centre)])
    }

    @Test(arguments: [
        "(launch-app \"Editor\")",
        "(launch-app \"org.editor\")",
        "(activate-app '((bundleId . \"org.editor\") (path . \"/Wrong.app\")))",
        "(activate-app '((bundleId . \"unknown\") (path . \"/Apps/Editor.app\")))",
    ])
    func launchThenSwitch(command: String) async throws {
        let engine = try await engine()
        desktop.holdRead = true
        try engine.evaluate(select)
        let reply = try #require(desktop.held)
        try engine.evaluate(command)
        reply(desktop.window)
        desktop.advance(600)
        let open = Desktop.Effect.open(desktop.app, byPath: command.contains("unknown"))
        #expect(desktop.effects == [.raise(12, 7, "A"), open])
        #expect(desktop.timers.isEmpty)
        desktop.holdRead = false
        try engine.evaluate(command)
        desktop.advance(600)
        #expect(desktop.effects == [.raise(12, 7, "A"), open, open, .move(centre), .flash(centre)])
    }

    @Test func newWindowSupersedesAppAndItsTimeout() async throws {
        let engine = try await engine()
        desktop.runningApps = [RunningApp(pid: 44, url: desktop.app, bundleID: "org.editor")]
        try engine.evaluate("(launch-app \"Editor\")")
        desktop.advance(150)
        try engine.evaluate(select)
        desktop.advance(700)
        #expect(
            desktop.effects == [
                .open(desktop.app, byPath: false), .raise(12, 7, "A"), .move(centre), .flash(centre),
            ])
    }
}
