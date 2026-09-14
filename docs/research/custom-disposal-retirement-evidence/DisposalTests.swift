// Appended to the retained carrier tests so their private real-socket helpers
// are reused unchanged. Command and native bodies are controlled, never GUI.
private func observed(_ predicate: () throws -> Bool) throws -> Bool {
    let end = Date().addingTimeInterval(5)
    while try !predicate() && Date() < end { Thread.sleep(forTimeInterval: 0.005) }
    return try predicate()
}

private final class CleanupReentry {
    private let lock = NSLock()
    private weak var carrier: SwiftCarrier?

    func arm(_ carrier: SwiftCarrier) {
        lock.lock()
        self.carrier = carrier
        lock.unlock()
    }

    func runOnce() {
        lock.lock()
        let target = carrier
        carrier = nil
        lock.unlock()
        target?.dispose()
        target?.retryRetirement()
    }
}

extension SwiftCarrierTests {
    // Break: disposal never asks a previously parked invocation to retire.
    @Test func disposalRetiresReturnedParkedWork() throws {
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
        try until { events.count("parked", 3) == 1 }
        #expect(try peer.state()["commandReturns"] as? Int == 0)
        _ = try peer.state("release")
        try until { try peer.state()["commandReturns"] as? Int == 1 }
        carrier.dispose()
        #expect(events.count("result-disposed", 1) == 1, "disposal must drop waiting work")
        try #require(
            try observed { events.count("result-disposed", 3) == 1 },
            "disposal must observe actual return of already parked work")
        try row(engine, peer, 2)
        #expect(events.count("result-disposed", 2) == 1, "disposal must reject later admission")
        #expect(events.count("peer-retired", 3) == 1)
        #expect(events.count("connect", 1) == 0 && events.count("connect", 2) == 0)
        #expect(events.count("native-enter", 3) == 0)
        let state = try peer.state()
        #expect(state["activations"] as? [Int] == [3], "disposal must not replay or promote selection")
        #expect(state["listeners"] as? Int == 0)
        print("disposed-returned-peer: \(state)")
    }

    // Break: a failed disposal drain either fabricates return or permanently
    // disables explicit cleanup; losing another reply must not replay work.
    @Test func disposedWorkRemainsExplicitlyRetryable() throws {
        for lostReply in ["returned", "released"] {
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
            carrier.focusLost()
            try until { events.count("parked", 3) == 1 }
            carrier.dispose()
            try until { events.count("parked", 3) == 2 || events.count("result-disposed", 3) == 1 }
            try #require(events.count("result-disposed", 3) == 0, "disposal expiry is not actual command return")
            #expect(try peer.state()["commandReturns"] as? Int == 0)
            #expect(events.count("peer-retired", 3) == 0)
            #expect(try engine.evaluate("(+ 20 22)") == .fixnum(42))
            _ = try peer.state("release")
            try until { try peer.state()["commandReturns"] as? Int == 1 }
            _ = try peer.state("drop " + lostReply + " 1")
            carrier.retryRetirement()
            try #require(
                try observed { events.count("parked", 3) == 3 },
                "disposed cleanup must attempt the same retained invocation")
            #expect(events.count("result-disposed", 3) == 0, "a lost cleanup reply is not observed retirement")
            carrier.retryRetirement()
            try #require(
                try observed { events.count("result-disposed", 3) == 1 },
                "explicit cleanup after disposal must remain available")
            #expect(events.count("peer-retired", 3) == 1)
            #expect(events.count("native-enter", 3) == 0)
            let state = try peer.state()
            #expect(state["activations"] as? [Int] == [3], "cleanup must never resend start")
            #expect(state["commandReturns"] as? Int == 1)
            #expect(state["listeners"] as? Int == 0)
            print("disposed-lost-\(lostReply)-peer: \(state)")
        }
    }

    // Break: repeated cleanup queues a separate task for each caller while a
    // retirement attempt is already scheduled or waiting for the command.
    @Test func repeatedDisposalSharesOneRetirementAttempt() throws {
        let peer = try PeerFixture()
        let events = Events()
        let reentry = CleanupReentry()
        _ = try peer.state("hold")
        let carrier = SwiftCarrier(observe: { name, token in
            events.add(name, token)
            if name == "retirement-scheduled" { reentry.runOnce() }
        })
        reentry.arm(carrier)
        defer {
            _ = try? peer.state("release")
            carrier.dispose()
        }
        let engine = try loaded(carrier)
        try row(engine, peer, 3)
        try until { (try peer.state()["commands"] as? [String])?.count == 1 }
        carrier.focusLost()
        try until { events.count("parked", 3) == 1 }
        carrier.dispose()
        #expect(
            events.count("retirement-scheduled", 3) == 1,
            "cleanup must claim retirement before scheduling observers")
        try until { events.count("drain", 3) == 2 }
        DispatchQueue.concurrentPerform(iterations: 16) { _ in
            carrier.dispose()
            carrier.retryRetirement()
        }
        try #require(events.count("parked", 3) == 1, "coalescing control must remain inside the held drain")
        #expect(events.count("retirement-scheduled", 3) == 1, "cleanup callers must share one scheduled attempt")
        #expect(events.count("result-disposed", 3) == 0)
        _ = try peer.state("release")
        try until { events.count("result-disposed", 3) == 1 }
        #expect(events.count("peer-retired", 3) == 1)
        #expect(try peer.state()["activations"] as? [Int] == [3])
        carrier.dispose()
        carrier.retryRetirement()
        #expect(events.count("retirement-scheduled", 3) == 1, "idle cleanup schedules no task")
    }

    // Break: disposal releases a native job still queued before its claim.
    @Test func disposalRetainsQueuedNativeWork() throws {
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
        carrier.dispose()
        try until { events.count("native-wait", 2) == 1 || events.count("result-disposed", 2) == 1 }
        try #require(events.count("native-wait", 2) == 1, "disposed queued native work retains its invocation")
        #expect(events.count("result-disposed", 2) == 0)
        try row(engine, peer, 1)
        #expect(events.count("result-disposed", 1) == 1)
        #expect(events.count("connect", 1) == 0)
        #expect(try peer.state()["hooks"] as? [String] == ["enter", "return"])
        jobs.run()
        try until { events.count("result-disposed", 2) == 1 }
        #expect(events.count("native-enter", 2) == 0, "disposal must refuse a queued focus claim")
        #expect(try peer.state()["activations"] as? [Int] == [2])
    }
}
