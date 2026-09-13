import Foundation

// Red control: API-shaped route with no delivery or retirement behavior.
final class FocusCallbackRoute {
    private var next: UInt
    init(nextCookie: UInt = 1) { next = nextCookie }
    func install(_ receive: @escaping () -> Void) -> UInt? { next }
    func retire(_ cookie: UInt) {}
    func deliver(_ refcon: UnsafeMutableRawPointer?) -> Bool { false }
}
