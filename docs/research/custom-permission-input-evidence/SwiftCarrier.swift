import Darwin
import Foundation

enum CarrierError: Error { case transport, expired, protocolMismatch, cancelled }

struct CarrierFrame: Codable {
    let op: String
    var key: String?
    var token: Int64?
}

// Worker-confined nonblocking socket. Time and byte limits guard this experiment;
// they stop observation, never settle the peer's command or an entered native call.
final class CarrierWire {
    private var fd: Int32 = -1
    private var input = Data()
    static var now: Double { ProcessInfo.processInfo.systemUptime }
    static let interval = 1.0

    init(_ path: String) throws {
        var address = sockaddr_un()
        let bytes = Array(path.utf8) + [0]
        guard !path.utf8.contains(0), bytes.count <= MemoryLayout.size(ofValue: address.sun_path) else {
            throw CarrierError.transport
        }
        address.sun_family = sa_family_t(AF_UNIX)
        address.sun_len = UInt8(MemoryLayout<sockaddr_un>.size)
        withUnsafeMutableBytes(of: &address.sun_path) { $0.copyBytes(from: bytes) }
        fd = socket(AF_UNIX, SOCK_STREAM, 0)
        guard fd >= 0 else { throw CarrierError.transport }
        do {
            let flags = fcntl(fd, F_GETFL, 0)
            guard flags >= 0, fcntl(fd, F_SETFL, flags | O_NONBLOCK) >= 0 else {
                throw CarrierError.transport
            }
            var enabled: Int32 = 1
            guard
                setsockopt(fd, SOL_SOCKET, SO_NOSIGPIPE, &enabled, socklen_t(MemoryLayout<Int32>.size)) == 0
            else {
                throw CarrierError.transport
            }
            let result = withUnsafePointer(to: &address) {
                $0.withMemoryRebound(to: sockaddr.self, capacity: 1) {
                    Darwin.connect(fd, $0, socklen_t(MemoryLayout<sockaddr_un>.size))
                }
            }
            if result != 0 {
                guard errno == EINPROGRESS else { throw CarrierError.transport }
                let deadline = Self.now + Self.interval
                while try !pollFor(Int16(POLLOUT), deadline) {}
                var error: Int32 = 0
                var size = socklen_t(MemoryLayout<Int32>.size)
                guard getsockopt(fd, SOL_SOCKET, SO_ERROR, &error, &size) == 0, error == 0 else {
                    throw CarrierError.transport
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
        guard fd >= 0 else { throw CarrierError.transport }
        guard Self.now < deadline else { throw CarrierError.expired }
        var descriptor = pollfd(fd: fd, events: events, revents: 0)
        let result = poll(&descriptor, 1, 10)
        if result < 0 && errno != EINTR { throw CarrierError.transport }
        return result > 0
    }

    func send(_ frame: CarrierFrame) throws {
        var data = try JSONEncoder().encode(frame)
        data.append(10)
        guard data.count <= 4096 else { throw CarrierError.protocolMismatch }
        let deadline = Self.now + Self.interval
        try data.withUnsafeBytes { bytes in
            var offset = 0
            while offset < bytes.count {
                guard Self.now < deadline else { throw CarrierError.expired }
                let count = Darwin.send(
                    fd, bytes.baseAddress!.advanced(by: offset), bytes.count - offset, 0)
                if count > 0 {
                    offset += count
                } else if count < 0 && errno == EINTR {
                    continue
                } else if count < 0 && (errno == EAGAIN || errno == EWOULDBLOCK) {
                    _ = try pollFor(Int16(POLLOUT), deadline)
                } else {
                    throw CarrierError.transport
                }
            }
        }
    }

    func next(_ deadline: Double) throws -> CarrierFrame? {
        if let newline = input.firstIndex(of: 10) {
            let line = Data(input[..<newline])
            input.removeSubrange(...newline)
            let frame = try JSONDecoder().decode(CarrierFrame.self, from: line)
            guard frame.key == nil || (frame.key!.utf8.count <= 64 && !frame.key!.isEmpty) else {
                throw CarrierError.protocolMismatch
            }
            return frame
        }
        guard try pollFor(Int16(POLLIN), deadline) else { return nil }
        var bytes = [UInt8](repeating: 0, count: 1024)
        let count = Darwin.recv(fd, &bytes, bytes.count, 0)
        if count < 0 && (errno == EINTR || errno == EAGAIN || errno == EWOULDBLOCK) { return nil }
        guard count > 0 else { throw CarrierError.transport }
        input.append(contentsOf: bytes[..<count])
        guard input.count <= 4096 else { throw CarrierError.protocolMismatch }
        return try next(deadline)
    }
}

final class SwiftCarrier {
    private final class Invocation {
        let target: HostAdmission.Target
        let scope: HostAdmission.Scope
        let returned: (Bool) -> Void
        let nativeReturn = DispatchSemaphore(value: 0)
        private let lock = NSLock()
        private var cancelled = false
        private var nativeDone = false
        private var nativeFailed = false
        // Carrier-worker-confined fields, except parked, protected by stateLock.
        var key: String?
        var nativeScheduled = false
        var parked = false
        init(
            _ target: HostAdmission.Target, _ scope: HostAdmission.Scope,
            _ returned: @escaping (Bool) -> Void
        ) {
            self.target = target
            self.scope = scope
            self.returned = returned
        }
        func cancel() {
            lock.lock()
            cancelled = true
            lock.unlock()
        }
        func nativeFinished(failed: Bool) {
            lock.lock()
            nativeFailed = failed
            nativeDone = true
            lock.unlock()
            nativeReturn.signal()
        }
        func signals() -> (cancelled: Bool, nativeDone: Bool, nativeFailed: Bool) {
            lock.lock()
            defer { lock.unlock() }
            return (cancelled, nativeDone, nativeFailed)
        }
    }

    private let queue = DispatchQueue(label: "modaliser.swift-carrier-experiment.io")
    private let scheduleNative: HostAdmission.Schedule
    private let stateLock = NSLock()
    private var active: Invocation?
    private var owner: HostAdmission!
    private let observe: (String, Int64) -> Void
    typealias FocusCall = () throws -> Void
    // Preparation may perform bounded observations on this dedicated worker.
    // Its result owns the prepared target and contains only the synchronous
    // focus call. Validation, waits and queued hops belong before that result.
    typealias Preparation = (HostAdmission.Target, String, @escaping () -> Bool) throws -> FocusCall
    private let prepare: Preparation

    // Observers and capture cleanup must be bounded memory operations. They can
    // execute synchronously inside a Scheme admission, including cancellation.
    init(
        observe: @escaping (String, Int64) -> Void = { _, _ in },
        scheduleNative: HostAdmission.Schedule? = nil,
        prepare: @escaping Preparation = { _, _, _ in {} }
    ) {
        self.observe = observe
        self.prepare = prepare
        let nativeQueue = DispatchQueue(label: "modaliser.swift-carrier-experiment.native")
        self.scheduleNative =
            scheduleNative ?? { job in nativeQueue.async(execute: DispatchWorkItem(block: job)) }
        owner = HostAdmission(
            schedule: { [queue] job in queue.async(execute: DispatchWorkItem(block: job)) },
            run: { [weak self] target, scope, returned in
                guard let self else {
                    returned(true)
                    return
                }
                self.run(target, scope, returned)
            }
        )
    }

    func submit(_ peer: String, _ token: Int64) {
        owner.submit(.init(peer: peer, token: token)) { [observe] outcome in
            observe("result-\(outcome)", token)
        }
        retryRetirement()
    }

    // Explicit cleanup remains available after admission is disposed. It never
    // creates an invocation or revives a cancelled dispatch scope.
    func retryRetirement() {
        // Retry belongs to the retained active invocation, never to the waiting
        // ticket. Publish its scheduled state before releasing the lock.
        stateLock.lock()
        let retry = active?.parked == true ? active : nil
        retry?.parked = false
        stateLock.unlock()
        if let retry {
            observe("retirement-scheduled", retry.target.token)
            queue.async { self.drain(retry) }
        }
    }
    func focusLost() { owner.focusLost() }
    func dispose() {
        // Close admission and drop waiting values before requesting cleanup.
        // Both calls only change memory or enqueue; neither waits for I/O.
        owner.dispose()
        retryRetirement()
    }

    private func run(
        _ target: HostAdmission.Target, _ scope: HostAdmission.Scope,
        _ returned: @escaping (Bool) -> Void
    ) {
        let invocation = Invocation(target, scope, returned)
        stateLock.lock()
        active = invocation
        stateLock.unlock()
        scope.onCancel { [observe] in
            invocation.cancel()
            observe("cancel-signal", target.token)
        }
        var wire: CarrierWire?
        do {
            guard scope.current() else { throw CarrierError.cancelled }
            observe("connect", target.token)
            wire = try CarrierWire(target.peer + ".c")
            guard let wire, scope.current() else { throw CarrierError.cancelled }
            try wire.send(.init(op: "open", token: target.token))
            let opened = try receive(wire, invocation)
            guard opened.op == "opened", let key = opened.key else { throw CarrierError.protocolMismatch }
            invocation.key = key
            guard scope.current() else { throw CarrierError.cancelled }
            try wire.send(.init(op: "start", key: key))
            var response = try receive(wire, invocation)
            guard response.key == key else { throw CarrierError.protocolMismatch }
            if response.op == "ready" {
                invocation.nativeScheduled = true
                scheduleNative { [prepare, observe] in
                    LifetimeProbe.shared.checkpoint("native-queue")
                    var failed = false
                    defer { invocation.nativeFinished(failed: failed) }
                    guard scope.current() else {
                        observe("preparation-refused", target.token)
                        return
                    }
                    do {
                        observe("preparation-enter", target.token)
                        let focus: FocusCall
                        do {
                            defer { observe("preparation-return", target.token) }
                            focus = try prepare(target, key, scope.current)
                        }
                        LifetimeProbe.shared.checkpoint("prepared-return");
                        // Preparation returned; the existing owner arbitrates
                        // cancellation against this one synchronous call entry.
                        let outcome = scope.focus {
                            observe("native-enter", target.token)
                            defer { observe("native-return", target.token) }
                            try focus()
                        }
                        observe("native-\(outcome)", target.token)
                    } catch {
                        failed = true
                        observe("preparation-failed", target.token)
                    }
                }
                // I/O remains able to see EOF/cancellation while the native body
                // runs on its own dedicated blocking thread.
                var sent = false
                let deadline = CarrierWire.now + CarrierWire.interval
                while true {
                    guard scope.current() && !invocation.signals().cancelled else {
                        throw CarrierError.cancelled
                    }
                    if invocation.signals().nativeDone && !sent {
                        try wire.send(.init(op: "native-return", key: key))
                        sent = true
                    }
                    if let frame = try wire.next(deadline) {
                        if frame.op == "cancelled" && frame.key == key {
                            observe("peer-cancellation-observed", target.token)
                        }
                        response = frame
                        break
                    }
                }
            }
            guard response.op == "returned", response.key == key else {
                throw CarrierError.protocolMismatch
            }
            try wire.send(.init(op: "release", key: key))
            let released = try receive(wire, invocation)
            guard released.op == "released", released.key == key else {
                throw CarrierError.protocolMismatch
            }
            wire.close()
            finish(invocation)
        } catch {
            observe("transport-stopped", target.token)
            scope.cancel()
            wire?.close()
            // No key means start was never sent. An abandoned opening cannot
            // navigate, even if its bytes arrive after this worker returns.
            if invocation.key != nil { drain(invocation) } else { finish(invocation) }
        }
    }

    private func receive(_ wire: CarrierWire, _ invocation: Invocation, draining: Bool = false) throws
        -> CarrierFrame
    {
        let deadline = CarrierWire.now + CarrierWire.interval
        while true {
            if !draining && invocation.signals().cancelled { throw CarrierError.cancelled }
            if let frame = try wire.next(deadline) { return frame }
        }
    }

    private func drain(_ invocation: Invocation) {
        do {
            guard let key = invocation.key else { throw CarrierError.protocolMismatch }
            observe("drain", invocation.target.token)
            let wire = try CarrierWire(invocation.target.peer + ".c")
            defer { wire.close() }
            try wire.send(.init(op: "drain", key: key))
            let response = try receive(wire, invocation, draining: true)
            guard response.key == key else { throw CarrierError.protocolMismatch }
            if response.op != "absent" {
                guard response.op == "returned" else { throw CarrierError.protocolMismatch }
                try wire.send(.init(op: "release", key: key))
                let released = try receive(wire, invocation, draining: true)
                guard ["released", "absent"].contains(released.op), released.key == key else {
                    throw CarrierError.protocolMismatch
                }
            }
            wire.close()
            finish(invocation)
        } catch {
            stateLock.lock()
            invocation.parked = true
            stateLock.unlock()
            observe("parked", invocation.target.token)
        }
    }

    private func finish(_ invocation: Invocation) {
        observe("peer-retired", invocation.target.token)
        // A queued native body also keeps the runner: before its claim the owner
        // cannot count it. Early release could accumulate stale queued jobs.
        if invocation.nativeScheduled { awaitNativeReturn(invocation) }
        stateLock.lock()
        if active === invocation { active = nil }
        stateLock.unlock()
        invocation.returned(invocation.signals().nativeFailed)
    }

    private func awaitNativeReturn(_ invocation: Invocation) {
        observe("native-wait", invocation.target.token)
        invocation.nativeReturn.wait()
    }
}
