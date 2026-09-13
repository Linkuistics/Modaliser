import AppKit
import ApplicationServices
import Foundation
import LispKit

// Retained experiment, compiled into a temporary Modaliser build. The command
// file and journal are instrumentation, never proposed product interfaces.
private final class EventJournal {
    private let lock = NSLock()
    private var rows: [[String: Any]] = []
    private var sequence = 0
    private var dropped = 0

    func add(_ name: String, _ fields: [String: Any] = [:]) {
        lock.lock()
        defer { lock.unlock() }
        sequence += 1
        if rows.count == 2048 {
            dropped += 1
            return
        }
        var row = fields
        row["seq"] = sequence
        row["name"] = name
        row["time"] = Date().timeIntervalSince1970
        rows.append(row)
    }

    func snapshot() -> [String: Any] {
        lock.lock()
        defer { lock.unlock() }
        return ["events": rows, "lastSequence": sequence, "dropped": dropped]
    }
}

final class FocusEventExperimentLibrary: NativeLibrary {
    private lazy var experiment = FocusEventExperiment()
    override class var name: [String] { ["modaliser", "focus-event-experiment-native"] }
    override func dependencies() { self.`import`(from: ["lispkit", "base"], "define") }
    override func declarations() {
        define(Procedure("focus-event-experiment-start", start))
        define(Procedure("focus-event-experiment-admit", admit))
    }
    private func start() -> Expr {
        let experiment = experiment
        experiment.evaluate = { [weak self] code in
            guard let self else { return }
            let result = self.context.withEvalLock {
                self.context.evaluator.execute { machine in
                    try machine.eval(str: code, sourceId: SourceManager.consoleSourceId, in: self.context.global)
                }
            }
            if case .error(let error) = result { throw error }
        }
        DispatchQueue.main.async { experiment.beginControls() }
        return .void
    }
    private func admit(_ peer: Expr, _ token: Expr) throws -> Expr {
        experiment.admit(try peer.asString(), try token.asInt64())
        return .void
    }
}

private final class FocusEventExperiment {
    var evaluate: ((String) throws -> Void)?
    private let journal = EventJournal()
    private let lock = NSLock()
    // Serializes source publication/revocation with the whole admission handoff.
    // Owner callbacks may reenter bounded memory work on the mutating thread.
    // Neither this gate nor the state mutex spans socket or native I/O.
    private let admissionLock = NSRecursiveLock()
    private let queue = DispatchQueue(label: "modaliser.focus-event-experiment.worker")
    private var ready = false
    private var disposed = false
    private var retained = 0
    private var nativeMode = false
    private var paused = false
    private var queued: (() -> Void)?
    private var release: DispatchSemaphore?
    private var staleScope: HostAdmission.Scope?
    private var timer: Foundation.Timer?
    private var lastCommand = ""
    // The following state is used only by the main run loop.
    private var workspaceObservers: [NSObjectProtocol] = []
    private var axObserver: AXObserver?
    private var axApplication: AXUIElement?
    private var windowCookie: UInt?
    private var previousCookie: UInt?
    private var notification = kAXFocusedWindowChangedNotification as CFString
    private var watchedPID: pid_t = 0
    private var generation = 0
    private var initialFocus: [String: Any] = [:]
    private var lastFailure: String?
    private var boundPeer: String?
    private var bindingWanted = false
    private var bindingRunning = false
    private var closing = false
    private let bindingQueue = DispatchQueue(label: "modaliser.source-binding.io")

    private lazy var owner = HostAdmission(
        schedule: { [weak self] job in self?.schedule(job) },
        run: { [weak self] target, scope, returned in self?.run(target, scope, returned) }
    )

    private func state<T>(_ body: () -> T) -> T {
        lock.lock()
        defer { lock.unlock() }
        return body()
    }

    func admit(_ peer: String, _ token: Int64) {
        precondition(Thread.isMainThread)
        admissionLock.lock()
        defer { admissionLock.unlock() }
        let accepted = state { () -> Bool in
            guard ready && !disposed && peer == boundPeer else { return false }
            retained += 1
            return true
        }
        guard accepted else {
            invalidateSource("admission-refused")
            journal.add("refused-unavailable", ["token": token])
            return
        }
        journal.add("admitted", ["token": token, "peer": peer])
        owner.submit(.init(peer: peer, token: token)) { [weak self] outcome in
            guard let self else { return }
            self.journal.add("result-\(outcome)", ["token": token])
            self.state { self.retained -= 1 }
        }
    }

    private func schedule(_ job: @escaping () -> Void) {
        let held = state { () -> Bool in
            if paused {
                precondition(queued == nil)
                queued = job
                return true
            }
            return false
        }
        journal.add("scheduled", ["held": held])
        if !held { queue.async(execute: DispatchWorkItem(block: job)) }
    }

    private func run(_ target: HostAdmission.Target, _ scope: HostAdmission.Scope, _ returned: @escaping (Bool) -> Void)
    {
        let gate = DispatchSemaphore(value: 0)
        let native = state { () -> Bool in
            release = gate
            staleScope = scope
            return nativeMode
        }
        journal.add("worker-enter", ["token": target.token])
        scope.onCancel { [journal] in journal.add("cancel-signal", ["token": target.token]) }
        if native {
            let result = scope.focus {
                journal.add("native-enter", ["token": target.token])
                returned(false)
                journal.add("runner-return", ["token": target.token])
                gate.wait()
                journal.add("native-return", ["token": target.token])
            }
            journal.add("native-result-\(result)", ["token": target.token])
            if result == .refused { returned(false) }
        } else {
            gate.wait()
            returned(false)
            journal.add("runner-return", ["token": target.token])
        }
        state { release = nil }
    }

    func beginControls() {
        precondition(Thread.isMainThread)
        guard timer == nil else { return }
        journal.add("boot", ["pid": getpid(), "trusted": AXIsProcessTrusted()])
        timer = Foundation.Timer.scheduledTimer(withTimeInterval: 0.05, repeats: true) { [weak self] _ in self?.tick() }
    }

    private func tick() {
        precondition(Thread.isMainThread)
        do {
            let url = URL(fileURLWithPath: "/tmp/k133-command.json")
            if FileManager.default.fileExists(atPath: url.path) {
                let data = try Data(contentsOf: url)
                guard data.count < 4096 else { throw NSError(domain: "oversized-command", code: 1) }
                if let command = try JSONSerialization.jsonObject(with: data) as? [String: Any],
                    let id = command["id"] as? String, id != lastCommand
                {
                    lastCommand = id
                    try control(command)
                    journal.add("command-return", ["id": id])
                }
            }
            if state({ (disposed || closing) && retained == 0 && !bindingRunning }) && !workspaceObservers.isEmpty {
                stopWatching()
            }
            var value = journal.snapshot()
            let status = state { (ready, disposed, retained, queued != nil) }
            value["ready"] = status.0
            value["disposed"] = status.1
            value["retained"] = status.2
            value["queued"] = status.3
            value["focus"] = initialFocus
            value["command"] = lastCommand
            value["error"] = lastFailure ?? NSNull()
            value["boundPeer"] = boundPeer ?? NSNull()
            value["bindingRunning"] = state { bindingRunning }
            let data = try JSONSerialization.data(withJSONObject: value, options: [.sortedKeys])
            try data.write(to: URL(fileURLWithPath: "/tmp/k133-events.json"), options: .atomic)
        } catch {
            lastFailure = String(describing: error)
            journal.add("instrument-error", ["error": String(describing: error)])
        }
    }

    private func control(_ command: [String: Any]) throws {
        let op = command["op"] as? String ?? ""
        switch op {
        case "bind":
            guard let peer = command["peer"] as? String else { return }
            guard state({ retained == 0 && !bindingRunning && !disposed }) else {
                journal.add("bind-refused", ["reason": "previous-source-retained"])
                return
            }
            if !workspaceObservers.isEmpty { stopWatching() }
            boundPeer = peer
            state {
                closing = false
                bindingWanted = true
            }
            startWatching(mode: command["mode"] as? Int64)
        case "stale-event":
            let delivered = FocusCallbackRoute.shared.deliver(
                previousCookie.flatMap { UnsafeMutableRawPointer(bitPattern: $0) })
            journal.add(delivered ? "raw-cookie-delivered" : "stale-window-event", ["cookie": previousCookie ?? 0])
        case "admit":
            guard let token = command["token"] as? Int64 else { return }
            admit(command["peer"] as? String ?? boundPeer ?? "/missing", token)
        case "release": _ = state { release?.signal() }
        case "native": state { nativeMode = true }
        case "pause": state { paused = true }
        case "resume":
            let job = state { () -> (() -> Void)? in
                paused = false
                let job = queued
                queued = nil
                return job
            }
            if let job { queue.async(execute: DispatchWorkItem(block: job)) }
        case "dispose":
            state {
                disposed = true
                ready = false
                bindingWanted = false
            }
            owner.dispose()
        case "stale-scope":
            let scope = state { staleScope }
            let result = scope?.focus { journal.add("forbidden-stale-native") }
            journal.add("stale-scope", ["result": String(describing: result)])
        case "snapshot": break
        default: throw NSError(domain: "unknown-command", code: 1)
        }
    }

    private func startWatching(mode: Int64? = nil) {
        precondition(workspaceObservers.isEmpty)
        guard let app = NSWorkspace.shared.frontmostApplication, app.bundleIdentifier == "com.microsoft.VSCode" else {
            journal.add("watch-refused", ["reason": "Code must be frontmost"])
            return
        }
        watchedPID = app.processIdentifier
        generation += 1
        let current = generation
        let application = AXUIElementCreateApplication(watchedPID)
        guard let cookie = FocusCallbackRoute.shared.install({ [weak self] in self?.windowChanged(current) }) else {
            journal.add("watch-refused", ["reason": "route-unavailable"])
            return
        }
        var observer: AXObserver?
        let created = AXObserverCreate(
            watchedPID,
            { _, _, _, refcon in
                guard let refcon else { return }
                FocusCallbackRoute.shared.deliver(refcon)
            }, &observer)
        guard created == .success, let observer else {
            FocusCallbackRoute.shared.retire(cookie)
            journal.add("watch-refused", ["reason": "create", "error": created.rawValue])
            return
        }
        let notificationName = kAXFocusedWindowChangedNotification as CFString
        let registered = AXObserverAddNotification(
            observer, application, notificationName, UnsafeMutableRawPointer(bitPattern: cookie))
        guard registered == .success else {
            FocusCallbackRoute.shared.retire(cookie)
            journal.add("watch-refused", ["reason": "register", "error": registered.rawValue])
            return
        }
        axObserver = observer
        axApplication = application
        windowCookie = cookie
        notification = notificationName
        CFRunLoopAddSource(CFRunLoopGetMain(), AXObserverGetRunLoopSource(observer), .commonModes)
        let center = NSWorkspace.shared.notificationCenter
        for name in [NSWorkspace.didDeactivateApplicationNotification, NSWorkspace.didTerminateApplicationNotification]
        {
            workspaceObservers.append(
                center.addObserver(forName: name, object: nil, queue: .main) { [weak self] note in
                    guard let self, current == self.generation,
                        let changed = note.userInfo?[NSWorkspace.applicationUserInfoKey] as? NSRunningApplication,
                        changed.processIdentifier == self.watchedPID
                    else { return }
                    self.journal.add(
                        "app-departure", ["pid": changed.processIdentifier, "notification": name.rawValue])
                    self.invalidateSource("app-departure")
                })
        }
        var window: CFTypeRef?
        let result = AXUIElementCopyAttributeValue(application, kAXFocusedWindowAttribute as CFString, &window)
        initialFocus = ["pid": watchedPID, "read": result.rawValue, "trusted": AXIsProcessTrusted()]
        state { ready = false }
        if result != .success {
            stopWatching()
            journal.add("watch-refused", ["reason": "initial-read", "error": result.rawValue])
            return
        }
        guard let window, CFGetTypeID(window) == AXUIElementGetTypeID(), let peer = boundPeer else {
            stopWatching()
            journal.add("bind-refused", ["reason": "native-window-missing"])
            return
        }
        let expectedWindow = unsafeBitCast(window, to: AXUIElement.self)
        journal.add("watch-installed", ["pid": watchedPID, "generation": current, "registered": registered.rawValue])
        state { bindingRunning = true }
        let pid = watchedPID
        bindingQueue.async { self.bind(peer, pid: pid, window: expectedWindow, generation: current, mode: mode) }
    }

    fileprivate func windowChanged(_ eventGeneration: Int) {
        precondition(Thread.isMainThread)
        guard eventGeneration == generation else {
            journal.add("stale-window-event", ["generation": eventGeneration])
            return
        }
        journal.add("window-event", ["generation": eventGeneration])
        invalidateSource("window-event")
    }

    private func invalidateSource(_ reason: String) {
        precondition(Thread.isMainThread)
        revokeSource(reason)
    }

    private func revokeSource(_ reason: String) {
        admissionLock.lock()
        defer { admissionLock.unlock() }
        state {
            ready = false
            bindingWanted = false
            closing = true
        }
        owner.focusLost()
        journal.add("source-invalidated", ["reason": reason])
    }

    private func bind(_ peer: String, pid: pid_t, window: AXUIElement, generation expected: Int, mode: Int64?) {
        let observation = BindingObservation(pid: pid, window: window)
        let wanted = { self.state { self.bindingWanted && !self.disposed } }
        var wire: CarrierWire?
        defer {
            wire?.close()
            journal.add(
                "binding-worker-return",
                [
                    "reads": observation.reads, "attempts": observation.attempts,
                    "largestTree": observation.largestTree, "seconds": observation.elapsed,
                ])
            DispatchQueue.main.async {
                guard expected == self.generation else { return }
                self.state { self.bindingRunning = false }
                self.invalidateSource("binding-return")
            }
        }
        do {
            guard wanted() else { throw BindingRefusal.refused("source-cancelled") }
            let connection = try CarrierWire(peer)
            wire = connection
            try connection.send(.init(op: "source-bind", token: mode))
            func receive() throws -> CarrierFrame {
                let deadline = CarrierWire.now + CarrierWire.interval
                while wanted() {
                    if let frame = try connection.next(deadline) { return frame }
                }
                throw BindingRefusal.refused("source-cancelled")
            }
            let prepared = try receive()
            guard prepared.op == "bound", let marker = prepared.key else {
                throw BindingRefusal.refused("peer-refused")
            }
            try observation.find(marker, current: wanted)
            try connection.send(.init(op: "validate", key: marker))
            let live = try receive()
            guard live.op == "live" && live.key == marker else { throw BindingRefusal.refused("peer-changed") }
            // Reject already-buffered/available protocol violations before a
            // queued main-loop publication can grant admission.
            try connection.observeSilence()
            _ = try observation.focusedWindow()
            journal.add(
                "binding-observed",
                [
                    "peer": peer, "pid": pid, "marker": marker,
                    "reads": observation.reads, "attempts": observation.attempts,
                    "largestTree": observation.largestTree, "seconds": observation.elapsed,
                ])
            DispatchQueue.main.async {
                self.admissionLock.lock()
                defer { self.admissionLock.unlock() }
                guard expected == self.generation else { return }
                let published = self.state { () -> Bool in
                    guard self.bindingWanted && !self.disposed else { return false }
                    self.ready = true
                    return true
                }
                guard published else { return }
                self.journal.add("binding-ready", ["peer": peer, "pid": pid, "generation": expected])
            }
            // One source worker, independent of active/waiting editor requests.
            // A partial or unsolicited frame invalidates the source; silence
            // does not require a heartbeat or periodic reconnection.
            while wanted() {
                try connection.observeSilence()
            }
        } catch {
            // Invalidate memory on the observing worker, before main-loop
            // cleanup: a queued readiness callback must see this refusal.
            revokeSource("binding-failed")
            journal.add("bind-refused", ["reason": String(describing: error), "peer": peer])
        }
    }

    private func stopWatching() {
        precondition(Thread.isMainThread)
        state {
            ready = false
            bindingWanted = false
        }
        generation += 1
        if let cookie = windowCookie { FocusCallbackRoute.shared.retire(cookie) }
        if let axObserver {
            CFRunLoopRemoveSource(CFRunLoopGetMain(), AXObserverGetRunLoopSource(axObserver), .commonModes)
            if let axApplication { AXObserverRemoveNotification(axObserver, axApplication, notification) }
        }
        axObserver = nil
        axApplication = nil
        previousCookie = windowCookie
        windowCookie = nil
        for observer in workspaceObservers { NSWorkspace.shared.notificationCenter.removeObserver(observer) }
        workspaceObservers.removeAll()
        journal.add("watch-stopped", ["generation": generation])
    }
}
