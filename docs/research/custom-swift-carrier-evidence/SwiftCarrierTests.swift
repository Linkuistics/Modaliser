import Darwin
import Foundation
import LispKit
import Testing

@testable import Modaliser

final class SwiftCarrierLibrary: NativeLibrary {
    var carrier: SwiftCarrier?
    override class var name: [String] { ["modaliser", "swift-carrier-experiment-native"] }
    override func dependencies() { self.`import`(from: ["lispkit", "base"], "define") }
    override func declarations() { define(Procedure("carrier-admit", admit)) }
    private func admit(_ peer: Expr, _ token: Expr) throws -> Expr {
        carrier?.submit(try peer.asString(), try token.asInt64())
        return .void
    }
}

private final class PeerFixture {
    let process = Process()
    let path = "/tmp/k131-" + UUID().uuidString + ".sock"
    init() throws {
        let env = ProcessInfo.processInfo.environment
        process.executableURL = URL(fileURLWithPath: try #require(env["K131_NODE"]))
        process.arguments = [try #require(env["K131_PEER"]), path]
        let pipe = Pipe()
        process.standardOutput = pipe
        try process.run()
        // Server publishes only after both owned listeners exist.
        let ready = pipe.fileHandleForReading.availableData
        #expect(String(data: ready, encoding: .utf8) == "ready\n")
    }
    deinit {
        if process.isRunning {
            process.terminate()
            process.waitUntilExit()
        }
        for name in [path, path + ".admin"] { try? FileManager.default.removeItem(atPath: name) }
    }
    func state(_ command: String = "state") throws -> [String: Any] {
        let fd = socket(AF_UNIX, SOCK_STREAM, 0)
        defer { close(fd) }
        var address = sockaddr_un()
        address.sun_family = sa_family_t(AF_UNIX)
        let bytes = Array((path + ".admin").utf8) + [0]
        withUnsafeMutableBytes(of: &address.sun_path) { $0.copyBytes(from: bytes) }
        let connected = withUnsafePointer(to: &address) {
            $0.withMemoryRebound(to: sockaddr.self, capacity: 1) {
                Darwin.connect(fd, $0, socklen_t(MemoryLayout<sockaddr_un>.size))
            }
        }
        #expect(connected == 0)
        let line = command + "\n"
        _ = line.withCString { Darwin.write(fd, $0, line.utf8.count) }
        var data = Data()
        var byte: UInt8 = 0
        while Darwin.read(fd, &byte, 1) == 1 && byte != 10 { data.append(byte) }
        let decoded = try JSONSerialization.jsonObject(with: data)
        return try #require(decoded as? [String: Any])
    }
}

private final class Events: @unchecked Sendable {
    private let lock = NSLock()
    private var rows: [(String, Int64)] = []
    func add(_ name: String, _ token: Int64) {
        lock.lock()
        rows.append((name, token))
        lock.unlock()
    }
    func count(_ name: String, _ token: Int64) -> Int {
        lock.lock()
        defer { lock.unlock() }
        return rows.filter { $0.0 == name && $0.1 == token }.count
    }
}

private final class HeldJobs: @unchecked Sendable {
    private let lock = NSLock()
    private var jobs: [() -> Void] = []
    func add(_ job: @escaping () -> Void) {
        lock.lock()
        jobs.append(job)
        lock.unlock()
    }
    var count: Int {
        lock.lock()
        defer { lock.unlock() }
        return jobs.count
    }
    func run() {
        lock.lock()
        let next = jobs.isEmpty ? nil : jobs.removeFirst()
        lock.unlock()
        next?()
    }
}

private func until(_ predicate: () throws -> Bool) throws {
    let end = Date().addingTimeInterval(5)
    while try !predicate() && Date() < end { Thread.sleep(forTimeInterval: 0.005) }
    #expect(try predicate(), "condition must be observed before the harness guard")
}

private func row(_ engine: SchemeEngine, _ peer: PeerFixture, _ token: Int) throws {
    try engine.evaluate("(code:focus-editor-tab! '((peer . \"\(peer.path)\") (token . \(token))))")
}

private func loaded(_ carrier: SwiftCarrier) throws -> SchemeEngine {
    let engine = try SchemeEngine()
    try engine.context.libraries.register(libraryType: SwiftCarrierLibrary.self)
    try engine.context.environment.import(SwiftCarrierLibrary.name)
    let instance = try engine.context.libraries.lookup(SwiftCarrierLibrary.self)
    let library = try #require(instance)
    library.carrier = carrier
    try engine.evaluate(
        """
        (import (prefix (modaliser apps vscode) code:))
        (code:current-vscode-notify-runner
          (lambda (peer method params)
            (if (string=? method "focus-editor")
                (carrier-admit peer (cdr (assoc "token" params))) #f)))
        """)
    return engine
}

@Suite("Swift live carrier experiment", .serialized)
struct SwiftCarrierTests {
    // Break: return locally without opening and executing the real peer adapter.
    @Test func schemeRowReachesThePeer() throws {
        let peer = try PeerFixture()
        let carrier = SwiftCarrier()
        defer { carrier.dispose() }
        let engine = try loaded(carrier)
        try engine.evaluate("(code:focus-editor-tab! '((peer . \"\(peer.path)\") (token . 1)))")
        let deadline = Date().addingTimeInterval(2)
        var state = try peer.state()
        while (state["activations"] as? [Int]) != [1] && Date() < deadline {
            Thread.sleep(forTimeInterval: 0.01)
            state = try peer.state()
        }
        #expect(state["activations"] as? [Int] == [1], "actual peer must execute the Scheme row's token")
        #expect((state["commands"] as? [String])?.count == 1)
    }

    // Break: finish on a peer hook return while a native call is still entered.
    @Test func supersessionRetainsNativeReturn() throws {
        let peer = try PeerFixture()
        let events = Events()
        let release = DispatchSemaphore(value: 0)
        let carrier = SwiftCarrier(observe: events.add) { _ in release.wait() }
        defer {
            release.signal()
            carrier.dispose()
        }
        let engine = try loaded(carrier)
        try row(engine, peer, 2)
        try until { events.count("native-enter", 2) == 1 }
        try row(engine, peer, 3)
        try row(engine, peer, 1)
        try until { events.count("peer-retired", 2) == 1 }
        let state = try peer.state()
        #expect(state["hooks"] as? [String] == ["enter", "return"])
        #expect(state["activations"] as? [Int] == [2], "waiting selections must not connect or navigate")
        #expect(events.count("connect", 1) == 0 && events.count("connect", 3) == 0, "waiting rows own no socket")
        #expect(events.count("result-cancelled", 3) == 1)
        #expect(events.count("result-cancelled", 2) == 0, "peer return must not retire an entered native call")
        #expect(try engine.evaluate("(+ 20 22)") == .fixnum(42))
        release.signal()
        try until { events.count("result-returned", 1) == 1 }
        #expect(events.count("result-cancelled", 2) == 1)
        #expect(events.count("native-enter", 2) == 1)
        #expect(try peer.state()["activations"] as? [Int] == [2, 1])
    }

    // Break: treat an expired frame or failed drain as the command's return.
    @Test func pendingNavigationParksUntilExplicitRetry() throws {
        let peer = try PeerFixture()
        let events = Events()
        _ = try peer.state("hold")
        let carrier = SwiftCarrier(observe: events.add)
        defer {
            _ = try? peer.state("release")
            carrier.dispose()
        }
        let engine = try loaded(carrier)
        try row(engine, peer, 3)
        try until { (try peer.state()["commands"] as? [String])?.count == 1 }
        try row(engine, peer, 1)
        try until { events.count("parked", 3) == 1 || events.count("peer-retired", 3) == 1 }
        try #require(events.count("parked", 3) == 1, "an observation timeout is not navigation return")
        #expect(try peer.state()["commandReturns"] as? Int == 0)
        #expect(events.count("result-cancelled", 3) == 0, "an observation timeout is not navigation return")
        #expect(try peer.state()["activations"] as? [Int] == [3])
        _ = try peer.state("release")
        try row(engine, peer, 1)
        try until { events.count("result-returned", 1) == 1 }
        #expect(try peer.state()["activations"] as? [Int] == [3, 1], "drain must not replay navigation")
        #expect(events.count("result-cancelled", 3) == 1)
    }

    // Break: send start before an opening reply supplies the invocation key.
    @Test func lostOpeningCannotStartNavigation() throws {
        let peer = try PeerFixture()
        let events = Events()
        _ = try peer.state("drop opened 1")
        let carrier = SwiftCarrier(observe: events.add)
        defer { carrier.dispose() }
        let engine = try loaded(carrier)
        try row(engine, peer, 2)
        try until { events.count("result-cancelled", 2) == 1 }
        #expect(try peer.state()["activations"] as? [Int] == [], "lost opening cannot start an effect")
        try row(engine, peer, 1)
        try until { events.count("result-returned", 1) == 1 }
    }

    // Break: replay an action after its returned frame is lost twice.
    @Test func lostReturnIsReadAgainWithoutReplay() throws {
        let peer = try PeerFixture()
        let events = Events()
        _ = try peer.state("drop returned 2")
        let carrier = SwiftCarrier(observe: events.add)
        defer { carrier.dispose() }
        let engine = try loaded(carrier)
        try row(engine, peer, 1)
        try until { events.count("parked", 1) == 1 }
        #expect(events.count("result-cancelled", 1) == 0)
        try row(engine, peer, 2)
        try until { events.count("result-returned", 2) == 1 }
        #expect(try peer.state()["activations"] as? [Int] == [1, 2], "lost result must not replay an action")
    }

    // Break: retain forever after an acknowledged release's reply is lost.
    @Test func lostReleaseReadsSameLivePeerAbsence() throws {
        let peer = try PeerFixture()
        let events = Events()
        _ = try peer.state("drop released 1")
        let carrier = SwiftCarrier(observe: events.add)
        defer { carrier.dispose() }
        let engine = try loaded(carrier)
        try row(engine, peer, 1)
        try until { events.count("result-cancelled", 1) == 1 }
        try row(engine, peer, 2)
        try until { events.count("result-returned", 2) == 1 }
        #expect(try peer.state()["activations"] as? [Int] == [1, 2])
    }

    // Break: retry the one focus call on error, or bypass saved selector checks.
    @Test func nativeFailureAndStaleSelectorDoNotRefocus() throws {
        let peer = try PeerFixture()
        let events = Events()
        let carrier = SwiftCarrier(observe: events.add) { _ in throw NSError(domain: "controlled-native", code: 1) }
        defer { carrier.dispose() }
        let engine = try loaded(carrier)
        try row(engine, peer, 2)
        try until { events.count("result-failed", 2) == 1 }
        #expect(events.count("native-enter", 2) == 1)
        _ = try peer.state("rename")
        try row(engine, peer, 2)
        try until { events.count("result-returned", 2) == 1 }
        #expect(events.count("native-enter", 2) == 1, "a stale slot must never reach native focus")
        #expect(try peer.state()["commandReturns"] as? Int == 1)
    }

    // Break: focus gain revives cancellation or disposal frees a pending call.
    @Test func peerFocusLossAndDisposalKeepPendingCalls() throws {
        let peer = try PeerFixture()
        let events = Events()
        let release = DispatchSemaphore(value: 0)
        let carrier = SwiftCarrier(observe: events.add) { _ in release.wait() }
        defer {
            release.signal()
            carrier.dispose()
        }
        let engine = try loaded(carrier)
        try row(engine, peer, 2)
        try until { events.count("native-enter", 2) == 1 }
        _ = try peer.state("focus-loss")
        try until { events.count("peer-retired", 2) == 1 }
        #expect(events.count("cancel-signal", 2) == 1, "peer cancellation must reach the host")
        #expect(events.count("result-cancelled", 2) == 0)
        carrier.dispose()
        try row(engine, peer, 1)
        #expect(events.count("result-disposed", 1) == 1)
        release.signal()
        try until { events.count("result-disposed", 2) == 1 }
        #expect(try peer.state()["listeners"] as? Int == 0)
        #expect(events.count("native-enter", 2) == 1)
    }

    // Break: release the runner before a queued native job has reached its claim.
    @Test func queuedNativeJobCannotOutliveOwnership() throws {
        let peer = try PeerFixture()
        let events = Events()
        let jobs = HeldJobs()
        let carrier = SwiftCarrier(observe: events.add, scheduleNative: jobs.add)
        defer {
            jobs.run()
            carrier.dispose()
        }
        let engine = try loaded(carrier)
        try row(engine, peer, 2)
        try until { jobs.count == 1 }
        try row(engine, peer, 1)
        try until { events.count("native-wait", 2) == 1 || events.count("result-cancelled", 2) == 1 }
        try #require(events.count("native-wait", 2) == 1, "queued native work retains the active invocation")
        #expect(events.count("result-cancelled", 2) == 0)
        #expect(events.count("connect", 1) == 0)
        jobs.run()
        try until { events.count("result-returned", 1) == 1 }
        #expect(events.count("native-enter", 2) == 0, "cancelled claim must not enter native focus")
        #expect(try peer.state()["activations"] as? [Int] == [2, 1])
    }

    // Break: accept a partial/oversized/wrong-invocation frame as actual return.
    @Test func incompleteAndMismatchedFramesRequireDrain() throws {
        for fault in ["partial", "oversized", "wrong-key"] {
            let peer = try PeerFixture()
            let events = Events()
            let carrier = SwiftCarrier(observe: events.add)
            defer { carrier.dispose() }
            let engine = try loaded(carrier)
            _ = try peer.state("fault " + fault)
            try row(engine, peer, 1)
            try until { events.count("result-cancelled", 1) == 1 }
            #expect(events.count("drain", 1) == 1, "invalid return must consult the retained live invocation")
            #expect(try peer.state()["activations"] as? [Int] == [1])
            try row(engine, peer, 2)
            try until { events.count("result-returned", 2) == 1 }
        }
    }
}
