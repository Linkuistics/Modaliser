import Foundation

// Experimental main-run-loop route. AX receives an opaque numeric cookie,
// never an address to a Swift object. No operation dereferences that cookie.
// The single shared instance outlives native sources in the experiment.
final class FocusCallbackRoute {
    static let shared = FocusCallbackRoute()

    private struct Entry {
        let cookie: UInt
        let receive: () -> Void
    }

    private var next: UInt
    private var current: Entry?

    init(nextCookie: UInt = 1) { next = nextCookie }

    func install(_ receive: @escaping () -> Void) -> UInt? {
        precondition(Thread.isMainThread)
        guard current == nil, next != 0 else { return nil }
        let cookie = next
        next = cookie == UInt.max ? 0 : cookie + 1
        current = Entry(cookie: cookie, receive: receive)
        return cookie
    }

    func retire(_ cookie: UInt) {
        precondition(Thread.isMainThread)
        guard current?.cookie == cookie else { return }
        let retiring = current
        current = nil
        // Capture destruction may reenter install(). End current's exclusive
        // modification before releasing the old entry.
        withExtendedLifetime(retiring) {}
    }

    @discardableResult
    func deliver(_ refcon: UnsafeMutableRawPointer?) -> Bool {
        precondition(Thread.isMainThread)
        guard let refcon, let current else { return false }
        guard current.cookie == UInt(bitPattern: refcon) else { return false }
        // Keep the approved callback alive until this synchronous delivery
        // returns, even if it retires its own route while handling the event.
        current.receive()
        return true
    }
}
