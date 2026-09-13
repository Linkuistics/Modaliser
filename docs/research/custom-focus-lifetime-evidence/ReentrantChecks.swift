import Foundation

private final class Payload {
    var calls = 0
    let onRelease: () -> Void
    init(onRelease: @escaping () -> Void = {}) { self.onRelease = onRelease }
    deinit { onRelease() }
}

@main
enum ReentrantChecks {
    static func main() {
        let route = FocusCallbackRoute()
        var payload: Payload? = Payload()
        weak let observed = payload
        var first: UInt = 0
        var second: UInt = 0
        var successorCalls = 0
        var heldDuringRetirement = false
        var heldThroughSuccessor = false
        first = route.install { [held = payload!] in
            held.calls += 1
            route.retire(first)
            heldDuringRetirement = observed != nil
            second = route.install { successorCalls += 1 }!
            precondition(!route.deliver(UnsafeMutableRawPointer(bitPattern: first)))
            precondition(route.deliver(UnsafeMutableRawPointer(bitPattern: second)))
            heldThroughSuccessor = observed != nil
        }!
        payload = nil
        precondition(route.deliver(UnsafeMutableRawPointer(bitPattern: first)))
        precondition(heldDuringRetirement && heldThroughSuccessor && observed == nil && successorCalls == 1)
        route.retire(second)

        var destructorCookie: UInt?
        var deinitPayload: Payload? = Payload { destructorCookie = route.install {} }
        weak let deinitObserved = deinitPayload
        let third = route.install { [held = deinitPayload!] in held.calls += 1 }!
        deinitPayload = nil
        route.retire(third)
        precondition(deinitObserved == nil && destructorCookie != nil)
        precondition(route.deliver(UnsafeMutableRawPointer(bitPattern: destructorCookie!)))
        route.retire(destructorCookie!)
        print("PASS: in-flight capture survives self-retirement; capture destruction can install a successor")
    }
}
