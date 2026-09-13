import Darwin
import Foundation

private enum CheckFailure: Error { case failed(String) }

@main
private enum WireChecks {
    static func main() {
        do {
            let name = CommandLine.arguments[1]
            try check(name)
            print("PASS \(name)")
        } catch {
            print("FAIL \(error)")
            exit(1)
        }
    }

    private static func check(_ name: String) throws {
        let path = "/tmp/k133-wire-\(UUID().uuidString).sock"
        let listener = socket(AF_UNIX, SOCK_STREAM, 0)
        guard listener >= 0 else { throw CheckFailure.failed("socket") }
        defer {
            Darwin.close(listener)
            unlink(path)
        }
        var address = sockaddr_un()
        address.sun_family = sa_family_t(AF_UNIX)
        address.sun_len = UInt8(MemoryLayout<sockaddr_un>.size)
        let bytes = Array(path.utf8) + [0]
        withUnsafeMutableBytes(of: &address.sun_path) { $0.copyBytes(from: bytes) }
        let bound = withUnsafePointer(to: &address) {
            $0.withMemoryRebound(to: sockaddr.self, capacity: 1) {
                Darwin.bind(listener, $0, socklen_t(MemoryLayout<sockaddr_un>.size))
            }
        }
        guard bound == 0, listen(listener, 1) == 0 else { throw CheckFailure.failed("listen") }
        let wire = try CarrierWire(path)
        var peer = accept(listener, nil, nil)
        guard peer >= 0 else { throw CheckFailure.failed("accept") }
        defer { if peer >= 0 { Darwin.close(peer) } }
        func write(_ value: String) throws {
            let sent = value.withCString { Darwin.send(peer, $0, value.utf8.count, 0) }
            guard sent == value.utf8.count else { throw CheckFailure.failed("send") }
        }
        try write("{\"op\":\"live\"}\n" + (name == "buffered-fragment" ? "{" : ""))
        let deadline = CarrierWire.now + CarrierWire.interval
        var live: CarrierFrame?
        while live == nil { live = try wire.next(deadline) }
        guard live?.op == "live" else { throw CheckFailure.failed("live") }
        if name == "later-fragment" { try write("{") }
        if name == "eof" {
            Darwin.close(peer)
            peer = -1
        }
        var refused = false
        do { try wire.observeSilence() } catch { refused = true }
        let expected = name != "quiet"
        guard refused == expected else {
            throw CheckFailure.failed("\(name): expected refusal=\(expected), observed \(refused)")
        }
    }
}
