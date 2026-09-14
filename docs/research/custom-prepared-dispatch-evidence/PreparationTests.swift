// Appended to the retained real-socket carrier tests. The preparation and focus
// bodies are controlled native-service substitutes; they perform no GUI I/O.
private final class PreparationReentry {
    private let lock = NSLock()
    private weak var carrier: SwiftCarrier?

    func arm(_ carrier: SwiftCarrier) {
        lock.lock()
        self.carrier = carrier
        lock.unlock()
    }

    func cancelOnce() {
        lock.lock()
        let value = carrier
        carrier = nil
        lock.unlock()
        value?.focusLost()
    }
}

extension SwiftCarrierTests {
    // Break: claim focus before a preparation which can outlive cancellation.
    @Test func cancellationDuringPreparationDoesNotDispatch() throws {
        let peer = try PeerFixture()
        let events = Events()
        let release = DispatchSemaphore(value: 0)
        let carrier = SwiftCarrier(observe: events.add) { target, current in
            events.add("preparing", target.token)
            release.wait()
            events.add(current() ? "still-current" : "no-longer-current", target.token)
            // Deliberately return a call even when cancelled: the carrier owns
            // the final claim, independently of the preparer's cooperation.
            return { events.add("focus-call", target.token) }
        }
        defer {
            release.signal()
            carrier.dispose()
        }
        let engine = try loaded(carrier)
        try row(engine, peer, 2)
        try until { events.count("preparing", 2) == 1 }
        try row(engine, peer, 3)
        try row(engine, peer, 1)
        try until { events.count("peer-retired", 2) == 1 }
        #expect(try peer.state()["hooks"] as? [String] == ["enter", "return"])
        #expect(events.count("result-cancelled", 3) == 1)
        #expect(events.count("connect", 3) == 0 && events.count("connect", 1) == 0)
        #expect(events.count("result-cancelled", 2) == 0, "pending preparation retains its invocation")
        #expect(events.count("native-enter", 2) == 0, "preparation must precede the focus claim")
        #expect(try engine.evaluate("(+ 20 22)") == .fixnum(42))
        release.signal()
        try until { events.count("result-returned", 1) == 1 }
        #expect(events.count("no-longer-current", 2) == 1)
        #expect(
            events.count("focus-call", 2) == 0, "cancellation during preparation must prevent focus")
        #expect(events.count("native-enter", 2) == 0)
        #expect(events.count("result-cancelled", 2) == 1)
        #expect(try peer.state()["activations"] as? [Int] == [2, 1])
    }

    // Break: dropping a thrown preparation error reports a successful request.
    @Test func preparationFailureReportsFailureWithoutFocus() throws {
        let peer = try PeerFixture()
        let events = Events()
        let carrier = SwiftCarrier(observe: events.add) { target, _ in
            events.add("preparing", target.token)
            throw NSError(domain: "controlled-preparation", code: 1)
        }
        defer { carrier.dispose() }
        let engine = try loaded(carrier)
        try row(engine, peer, 2)
        try until { events.count("result-failed", 2) + events.count("result-returned", 2) > 0 }
        #expect(events.count("result-failed", 2) == 1, "preparation failure must reach the host result")
        #expect(events.count("native-enter", 2) == 0, "failed preparation must not claim focus")
        #expect(events.count("preparing", 2) == 1)
        #expect(events.count("peer-retired", 2) == 1)
        #expect(try peer.state()["hooks"] as? [String] == ["enter", "return"])
        try row(engine, peer, 1)
        try until { events.count("result-returned", 1) == 1 }
        #expect(try peer.state()["activations"] as? [Int] == [2, 1])
    }

    // Break: disposal or a remote hook return releases a pending preparation.
    @Test func disposedPreparationRemainsOwnedUntilReturn() throws {
        let peer = try PeerFixture()
        let events = Events()
        let release = DispatchSemaphore(value: 0)
        let carrier = SwiftCarrier(observe: events.add) { target, _ in
            events.add("preparing", target.token)
            release.wait()
            return { events.add("focus-call", target.token) }
        }
        defer {
            release.signal()
            carrier.dispose()
        }
        let engine = try loaded(carrier)
        try row(engine, peer, 2)
        try until { events.count("preparing", 2) == 1 }
        carrier.dispose()
        try until { events.count("peer-retired", 2) == 1 }
        try until { events.count("native-wait", 2) == 1 || events.count("result-disposed", 2) == 1 }
        try #require(
            events.count("native-wait", 2) == 1,
            "pending preparation must remain owned after peer return")
        #expect(events.count("result-disposed", 2) == 0, "disposal must retain pending preparation")
        try row(engine, peer, 1)
        #expect(events.count("result-disposed", 1) == 1)
        #expect(events.count("connect", 1) == 0)
        release.signal()
        try until { events.count("result-disposed", 2) == 1 }
        #expect(events.count("focus-call", 2) == 0, "disposed preparation must never focus")
        #expect(events.count("native-enter", 2) == 0)
        #expect(try peer.state()["activations"] as? [Int] == [2])
        #expect(try peer.state()["listeners"] as? Int == 0)
    }

    // Break: claim before the final preparation-return callback can cancel.
    @Test func cancellationAtPreparationReturnRefusesClaim() throws {
        let peer = try PeerFixture()
        let events = Events()
        let reentry = PreparationReentry()
        let carrier = SwiftCarrier(
            observe: { name, token in
                events.add(name, token)
                if name == "preparation-return" { reentry.cancelOnce() }
            },
            prepare: { target, _ in { events.add("focus-call", target.token) } })
        reentry.arm(carrier)
        defer { carrier.dispose() }
        let engine = try loaded(carrier)
        try row(engine, peer, 2)
        try until { events.count("result-cancelled", 2) + events.count("result-returned", 2) > 0 }
        #expect(events.count("preparation-return", 2) == 1)
        #expect(events.count("cancel-signal", 2) == 1)
        #expect(
            events.count("focus-call", 2) == 0, "cancellation at preparation return must win the claim")
        #expect(events.count("native-enter", 2) == 0)
        #expect(try peer.state()["activations"] as? [Int] == [2])
    }

    // Break: begin native reads even though cancellation won while queued.
    @Test func cancelledQueuedPreparationDoesNotStart() throws {
        let peer = try PeerFixture()
        let events = Events()
        let jobs = HeldJobs()
        let carrier = SwiftCarrier(observe: events.add, scheduleNative: jobs.add) { target, _ in
            events.add("preparing", target.token)
            return { events.add("focus-call", target.token) }
        }
        defer {
            jobs.run()
            carrier.dispose()
        }
        let engine = try loaded(carrier)
        try row(engine, peer, 2)
        try until { jobs.count == 1 }
        carrier.focusLost()
        try until { events.count("native-wait", 2) == 1 }
        #expect(events.count("result-cancelled", 2) == 0)
        jobs.run()
        try until { events.count("result-cancelled", 2) == 1 }
        #expect(events.count("preparing", 2) == 0, "cancelled queued work must not start preparation")
        #expect(events.count("focus-call", 2) == 0)
    }

    // Break: remote cancellation is not observed while preparation blocks.
    @Test func peerCancellationDuringPreparationPreventsFocus() throws {
        let peer = try PeerFixture()
        let events = Events()
        let release = DispatchSemaphore(value: 0)
        let carrier = SwiftCarrier(observe: events.add) { target, current in
            events.add("preparing", target.token)
            release.wait()
            events.add(current() ? "still-current" : "no-longer-current", target.token)
            return { events.add("focus-call", target.token) }
        }
        defer {
            release.signal()
            carrier.dispose()
        }
        let engine = try loaded(carrier)
        try row(engine, peer, 2)
        try until { events.count("preparing", 2) == 1 }
        _ = try peer.state("focus-loss")
        try until { events.count("peer-retired", 2) == 1 }
        try #require(
            events.count("peer-cancellation-observed", 2) == 1,
            "peer cancellation frame must be observed before preparation returns")
        #expect(events.count("cancel-signal", 2) == 1)
        #expect(events.count("result-cancelled", 2) == 0)
        #expect(try peer.state()["hooks"] as? [String] == ["enter", "return"])
        release.signal()
        try until { events.count("result-cancelled", 2) == 1 }
        #expect(events.count("no-longer-current", 2) == 1)
        #expect(
            events.count("focus-call", 2) == 0, "peer cancellation during preparation must prevent focus")
        #expect(events.count("native-enter", 2) == 0)
    }

    // Break: omit preparation or execute a different/prepared focus more than once.
    @Test func preparedFocusExecutesOnceForSavedTarget() throws {
        let peer = try PeerFixture()
        let events = Events()
        let carrier = SwiftCarrier(observe: events.add) { target, current in
            #expect(current())
            #expect(target.peer == peer.path)
            events.add("prepared-target", target.token)
            return { events.add("focus-target", target.token) }
        }
        defer { carrier.dispose() }
        let engine = try loaded(carrier)
        try row(engine, peer, 2)
        try until { events.count("result-returned", 2) == 1 }
        #expect(
            events.count("prepared-target", 2) == 1, "preparation must execute for the saved target")
        #expect(events.count("focus-target", 2) == 1, "the prepared focus must execute exactly once")
        #expect(events.count("native-enter", 2) == 1 && events.count("native-return", 2) == 1)
        #expect(events.count("peer-retired", 2) == 1)
        #expect(try peer.state()["activations"] as? [Int] == [2])
        #expect(try peer.state()["hooks"] as? [String] == ["enter", "return"])
    }
}
