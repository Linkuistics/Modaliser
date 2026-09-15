import Darwin
import Foundation

enum ImageWireError: Error { case transport, expired, protocolMismatch, cancelled }

struct ImageFrame: Codable {
    let op: String
    var key: String?
    var token: Int64?
    var payload: String?
}

// Worker-confined nonblocking socket. Time and byte limits guard this experiment;
// they stop observation, never settle the peer's command or an entered native call.
final class ImageWire {
    private var fd: Int32 = -1
    private var input = Data()
    static var now: Double { ProcessInfo.processInfo.systemUptime }
    static let interval = 1.0

    init(_ path: String) throws {
        var address = sockaddr_un()
        let bytes = Array(path.utf8) + [0]
        guard !path.utf8.contains(0), bytes.count <= MemoryLayout.size(ofValue: address.sun_path) else {
            throw ImageWireError.transport
        }
        address.sun_family = sa_family_t(AF_UNIX)
        address.sun_len = UInt8(MemoryLayout<sockaddr_un>.size)
        withUnsafeMutableBytes(of: &address.sun_path) { $0.copyBytes(from: bytes) }
        fd = socket(AF_UNIX, SOCK_STREAM, 0)
        guard fd >= 0 else { throw ImageWireError.transport }
        do {
            let flags = fcntl(fd, F_GETFL, 0)
            guard flags >= 0, fcntl(fd, F_SETFL, flags | O_NONBLOCK) >= 0 else { throw ImageWireError.transport }
            var enabled: Int32 = 1
            guard setsockopt(fd, SOL_SOCKET, SO_NOSIGPIPE, &enabled, socklen_t(MemoryLayout<Int32>.size)) == 0 else {
                throw ImageWireError.transport
            }
            let result = withUnsafePointer(to: &address) {
                $0.withMemoryRebound(to: sockaddr.self, capacity: 1) {
                    Darwin.connect(fd, $0, socklen_t(MemoryLayout<sockaddr_un>.size))
                }
            }
            if result != 0 {
                guard errno == EINPROGRESS else { throw ImageWireError.transport }
                let deadline = Self.now + Self.interval
                while try !pollFor(Int16(POLLOUT), deadline) {}
                var error: Int32 = 0
                var size = socklen_t(MemoryLayout<Int32>.size)
                guard getsockopt(fd, SOL_SOCKET, SO_ERROR, &error, &size) == 0, error == 0 else {
                    throw ImageWireError.transport
                }
            }
        } catch {
            close()
            throw error
        }
    }

    deinit { close() }
    func close() {
        if fd >= 0 {
            Darwin.close(fd)
            fd = -1
        }
        input.removeAll()
    }

    private func pollFor(_ events: Int16, _ deadline: Double) throws -> Bool {
        guard fd >= 0 else { throw ImageWireError.transport }
        guard Self.now < deadline else { throw ImageWireError.expired }
        var descriptor = pollfd(fd: fd, events: events, revents: 0)
        let result = poll(&descriptor, 1, 10)
        if result < 0 && errno != EINTR { throw ImageWireError.transport }
        return result > 0
    }

    func send(_ frame: ImageFrame) throws {
        var data = try JSONEncoder().encode(frame)
        data.append(10)
        guard data.count <= 4096 else { throw ImageWireError.protocolMismatch }
        let deadline = Self.now + Self.interval
        try data.withUnsafeBytes { bytes in
            var offset = 0
            while offset < bytes.count {
                guard Self.now < deadline else { throw ImageWireError.expired }
                let count = Darwin.send(fd, bytes.baseAddress!.advanced(by: offset), bytes.count - offset, 0)
                if count > 0 {
                    offset += count
                } else if count < 0 && errno == EINTR {
                    continue
                } else if count < 0 && (errno == EAGAIN || errno == EWOULDBLOCK) {
                    _ = try pollFor(Int16(POLLOUT), deadline)
                } else {
                    throw ImageWireError.transport
                }
            }
        }
    }

    func next(_ deadline: Double) throws -> ImageFrame? {
        if let newline = input.firstIndex(of: 10) {
            let line = Data(input[..<newline])
            input.removeSubrange(...newline)
            let frame = try JSONDecoder().decode(ImageFrame.self, from: line)
            guard frame.key == nil || (frame.key!.utf8.count <= 192 && !frame.key!.isEmpty) else {
                throw ImageWireError.protocolMismatch
            }
            return frame
        }
        guard try pollFor(Int16(POLLIN), deadline) else { return nil }
        var bytes = [UInt8](repeating: 0, count: 1024)
        let count = Darwin.recv(fd, &bytes, bytes.count, 0)
        if count < 0 && (errno == EINTR || errno == EAGAIN || errno == EWOULDBLOCK) { return nil }
        guard count > 0 else { throw ImageWireError.transport }
        input.append(contentsOf: bytes[..<count])
        guard input.count <= 4096 else { throw ImageWireError.protocolMismatch }
        return try next(deadline)
    }

    func observeSilence() throws {
        guard input.isEmpty else { throw ImageWireError.protocolMismatch }
        guard try pollFor(Int16(POLLIN), Self.now + Self.interval) else { return }
        var byte: UInt8 = 0
        let count = Darwin.recv(fd, &byte, 1, 0)
        if count < 0 && (errno == EINTR || errno == EAGAIN || errno == EWOULDBLOCK) { return }
        if count == 0 { throw ImageWireError.transport }
        guard count < 0 else { throw ImageWireError.protocolMismatch }
        throw ImageWireError.transport
    }
}
