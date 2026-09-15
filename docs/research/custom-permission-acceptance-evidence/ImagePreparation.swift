import ApplicationServices
import Foundation

// The active carrier owns this worker and its two finite validation exchanges.
// A returned closure owns only the final native target; no helper is launched.
func prepareImage(
    _ target: HostAdmission.Target, key: String,
    source: (pid: pid_t, window: AXUIElement), current: @escaping () -> Bool,
    observe: ([String: Any]) -> Void
) throws -> SwiftCarrier.FocusCall {
    func exchange(_ op: String) throws -> ImageFrame {
        try imageRequire(current(), "image invocation cancelled")
        let wire = try ImageWire(target.peer)
        defer { wire.close() }
        try imageRequire(current(), "image invocation cancelled after connect")
        try wire.send(.init(op: op, key: key, token: target.token))
        let deadline = ImageWire.now + ImageWire.interval
        while current() {
            if let response = try wire.next(deadline) {
                try imageRequire(response.key == key, "image invocation key mismatch")
                return response
            }
        }
        throw ImageError.refused("image invocation cancelled during validation")
    }

    let prepared = try exchange("image-prepare")
    guard prepared.op == "image-prepared", let encoded = prepared.payload,
        let payload = try JSONSerialization.jsonObject(with: Data(encoded.utf8)) as? [String: Any]
    else { throw ImageError.refused("image preparation refused") }
    let observation = try ImageObservation(pid: source.pid, window: source.window, current: current)
    var outcome = "refused"
    defer {
        observe([
            "key": key, "token": target.token, "pid": source.pid,
            "reads": observation.reads, "nodes": observation.largestTree,
            "attempts": observation.attempts, "seconds": observation.elapsed,
            "outcome": outcome,
            "mapping": observation.mapping,
        ])
    }
    let first = try observation.observeReady(payload)
    let validation = try exchange("image-validate")
    try imageRequire(validation.op == "image-valid", "peer refused image validation")
    let final = try observation.resolve(payload)
    try imageRequire(CFEqual(first.window, final.window) && CFEqual(first.image, final.image), "image target changed")
    let focused = try observation.attribute(final.image, "AXFocused") as? Bool
    let window = try observation.reference(observation.attribute(observation.app, "AXFocusedWindow"), "final window missing")
    try imageRequire(CFEqual(window, source.window), "final source window changed")
    try observation.checkBudget()
    try imageRequire(AXIsProcessTrusted(), "native permission lost")
    observe(["key": key, "token": target.token, "beforeFocus": focused ?? false, "outcome": "prepared"])
    outcome = "prepared"
    return {
        let result = AXUIElementSetAttributeValue(final.image, "AXFocused" as CFString, kCFBooleanTrue)
        LifetimeProbe.shared.checkpoint("focus-return")
        try imageRequire(result == .success, "native focus returned \(result.rawValue)")
    }
}
