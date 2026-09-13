import Foundation

private final class Payload {
    var calls = 0
}

@main
enum RouteChecks {
    private static var results: [String: Bool] = [:]

    private static func check(_ value: Bool, _ message: String) {
        results[message] = (results[message] ?? true) && value
    }

    static func main() {
        precondition(Thread.isMainThread)
        let route = FocusCallbackRoute()
        var payload: Payload? = Payload()
        weak let released = payload
        let first = route.install { [held = payload!] in held.calls += 1 }!
        payload = nil
        check(released != nil, "current callback owns its captures")
        check(route.deliver(UnsafeMutableRawPointer(bitPattern: first)), "current cookie delivers")
        check(released?.calls == 1, "delivery reaches current sink exactly once")
        check(route.install {} == nil, "second live source refuses without replacing current")
        route.retire(first)
        check(released == nil, "retirement releases old callback context")
        check(!route.deliver(UnsafeMutableRawPointer(bitPattern: first)), "raw cookie after release refuses")

        var calls = 0
        let second = route.install { calls += 1 }!
        check(first != second, "replacement never reuses a cookie")
        route.retire(first)
        check(!route.deliver(UnsafeMutableRawPointer(bitPattern: first)), "old raw cookie cannot address successor")
        check(!route.deliver(nil), "nil callback refuses")
        check(route.deliver(UnsafeMutableRawPointer(bitPattern: second)), "old retirement preserves successor")
        check(calls == 1, "stale and nil deliveries have no successor effect")
        route.retire(second)

        var oldCookies = [first, second]
        for _ in 0..<1000 {
            let cookie = route.install { calls += 1 }!
            check(!oldCookies.contains(cookie), "repeated installation uses fresh cookie")
            route.retire(cookie) // also models acquisition failure before source publication
            oldCookies.append(cookie)
        }
        let last = route.install { calls += 1 }!
        for cookie in oldCookies {
            check(!route.deliver(UnsafeMutableRawPointer(bitPattern: cookie)), "released history remains inert")
        }
        check(calls == 1, "old callbacks cannot cause effects after many replacements")
        check(route.deliver(UnsafeMutableRawPointer(bitPattern: last)), "replacement remains live")
        route.retire(last)

        let exhausted = FocusCallbackRoute(nextCookie: UInt.max)
        let end = exhausted.install {}!
        check(end == UInt.max, "last representable cookie can be issued")
        exhausted.retire(end)
        check(exhausted.install {} == nil, "exhausted source refuses instead of reusing identity")
        check(!exhausted.deliver(UnsafeMutableRawPointer(bitPattern: end)), "exhausted retired cookie stays inert")

        let data = try! JSONSerialization.data(withJSONObject: results, options: [.sortedKeys])
        print(String(decoding: data, as: UTF8.self))
        if results.values.contains(false) { exit(1) }
    }
}
