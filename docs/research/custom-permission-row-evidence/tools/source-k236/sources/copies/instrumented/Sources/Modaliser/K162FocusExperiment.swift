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

// A single process-owned slot survives release of the Scheme registration.
// A parked owner occupies this slot until explicit cleanup observes retirement.
private final class FocusEventExperimentOwner {
    static let shared = FocusEventExperimentOwner()
    private var current: FocusEventExperiment?

    func acquire() -> FocusEventExperiment? {
        precondition(Thread.isMainThread)
        guard current == nil else {
            LifetimeProbe.shared.mark("replacement-refused")
            return nil
        }
        let next = FocusEventExperiment()
        current = next
        next.didRetire = { [weak self, weak next] in
            guard let self, let next, self.current === next else { return }
            self.current = nil
        }
        LifetimeProbe.shared.mark("owner-installed")
        return next
    }

    func requestCleanup(_ peer: String) {
        precondition(Thread.isMainThread)
        current?.prepare(peer)
    }
}

private final class FocusEventExperimentRegistration {
    let experiment: FocusEventExperiment
    init(_ experiment: FocusEventExperiment) { self.experiment = experiment }
    deinit {
        let experiment = experiment
        // The deferred branch is an explicitly selected broken control only.
        let deferred = LifetimeProbe.shared.registrationCancellationDeferred
        if !deferred { experiment.cancelRegistration() }
        LifetimeProbe.shared.mark("registration-released")
        LifetimeProbe.shared.enqueueCleanup {
            if deferred { experiment.cancelRegistration() }
            experiment.detachRegistration()
        }
    }
}

final class FocusEventExperimentLibrary: NativeLibrary {
    private var registration: FocusEventExperimentRegistration?
    override class var name: [String] { ["modaliser", "focus-event-experiment-native"] }
    override func dependencies() { self.`import`(from: ["lispkit", "base"], "define") }
    override func declarations() {
        define(Procedure("focus-event-experiment-start", start))
        define(Procedure("focus-event-experiment-admit", admit))
        define(Procedure("focus-event-experiment-prepare", prepare))
    }
    private func attach() -> FocusEventExperiment? {
        precondition(Thread.isMainThread)
        if let registration { return registration.experiment }
        guard let next = FocusEventExperimentOwner.shared.acquire() else { return nil }
        next.initializeCarrier()
        registration = FocusEventExperimentRegistration(next)
        next.releaseRegistration = { [weak self] in self?.registration = nil }
        DispatchQueue.main.async { next.beginControls() }
        return next
    }
    private func start() -> Expr {
        DispatchQueue.main.async { [weak self] in _ = self?.attach() }
        return .void
    }
    private func prepare(_ peer: Expr) throws -> Expr {
        let path = try peer.asString()
        if let experiment = attach() { experiment.prepare(path) }
        else { FocusEventExperimentOwner.shared.requestCleanup(path) }
        return .void
    }
    private func admit(_ peer: Expr, _ token: Expr) throws -> Expr {
        let path = try peer.asString()
        let number = try token.asInt64()
        if let registration { registration.experiment.admit(path, number) }
        else { FocusEventExperimentOwner.shared.requestCleanup(path) }
        return .void
    }
}

private final class FocusEventExperiment: PermissionLossRecipient {
    private enum Feedback: String { case preparing, ready, unavailable, finishing, permission }
    var evaluate: ((String) throws -> Void)?
    var releaseRegistration: (() -> Void)?
    var didRetire: (() -> Void)?
    private var detached = false
    private var registrationCancelled = false
    deinit {
        LifetimeProbe.shared.mark("controller-deinit")
        DispatchQueue.main.async { LifetimeProbe.shared.publish() }
    }
    private let journal = EventJournal()
    private let lock = NSLock()
    // Serializes source publication/revocation with the whole admission handoff.
    // Owner callbacks may reenter bounded memory work on the mutating thread.
    // Neither this gate nor the state mutex spans socket or native I/O.
    private let admissionLock = NSRecursiveLock()
    private var ready = false
    private var disposed = false
    private var retained = 0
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
    // Diagnostic mirror only; these two fields belong to the state lock.
    // The actual generation and its predicates remain main-loop-only.
    private var denialGeneration = 0
    private var denialGenerationTransition = false
    private var initialFocus: [String: Any] = [:]
    private var lastFailure: String?
    private var boundPeer: String?
    private var pendingPeer: String?
    private var autoEnabled = true
    private var bindingWanted = false
    private var bindingRunning = false
    private var closing = false
    private var nativeSource: (pid: pid_t, window: AXUIElement)?
    private var feedback: Feedback?
    // One native origin lease also covers a row selected after acquisition
    // returns. Failure cannot leave a notice without departure observers.
    private var originWanted = false
    // An application-only origin may own a notice, never native readiness.
    // Eight seconds is an experiment guard; product policy remains unchosen.
    private var applicationNoticeDeadline: TimeInterval?
    private var applicationNoticeTimer: Foundation.Timer?
    private var permissionDenied = false
    private var permissionNoticePending = false
    private var permissionObservation: [String: Any] = [:]
    // Rendered only on a later main-loop turn, outside Scheme admission.
    private var shownFeedback: Feedback?
    private var feedbackPanel: NSPanel?
    private let bindingQueue = DispatchQueue(label: "modaliser.source-binding.io")

    private lazy var carrier = SwiftCarrier(
        observe: { [weak self] name, token in
            guard let self else { return }
            self.journal.add(name, ["token": token])
            if name.hasPrefix("result-") {
                self.state {
                    self.retained -= 1
                    if self.disposed && self.retained == 0 {
                        self.originWanted = false
                        self.feedback = nil
                    }
                }
            }
        },
        prepare: { [weak self] target, key, current in
            guard let self, let source = self.state({ self.ready ? self.nativeSource : nil }) else {
                throw BindingRefusal.refused("native-source-unavailable")
            }
            return try prepareImage(target, key: key, source: source, current: current) { fields in
                self.journal.add("image-observed", fields)
            }
        }
    )

    // Called under Scheme evaluation: bounded memory only. The timer consumes
    // one latest peer; repeated listings never enqueue source setup jobs.
    func prepare(_ peer: String) {
        precondition(Thread.isMainThread)
        admissionLock.lock()
        defer { admissionLock.unlock() }
        // Listing is an explicit cleanup request, even when admission is closed.
        // This only schedules an already parked invocation's finite observation.
        carrier.retryRetirement()
        if state({ boundPeer != nil && boundPeer != peer }) { revokeSource("different-preparation") }
        state {
            feedback = originWanted && retained > 0 && !ready ? .finishing : nil
            guard !disposed && autoEnabled else { return }
            if peer == boundPeer && (ready || bindingRunning && bindingWanted) { return }
            pendingPeer = peer
        }
        journal.add("prepare-request", ["peer": peer])
    }

    private func preparePending() {
        guard state({ retained == 0 && !bindingRunning && !disposed && pendingPeer != nil }) else { return }
        // Native cleanup is outside arbitration. The pending intent stays in
        // shared memory throughout cleanup so any observed loss can remove it.
        if !workspaceObservers.isEmpty { stopWatching(clearFeedback: false) }
        admissionLock.lock()
        let peer = state { () -> String? in
            guard retained == 0 && !bindingRunning && !disposed, let peer = pendingPeer else { return nil }
            pendingPeer = nil
            boundPeer = peer
            closing = false
            bindingWanted = true
            // Transfer one explicit intent to acquisition atomically with loss.
            permissionDenied = false
            return peer
        }
        admissionLock.unlock()
        guard let peer else { return }
        journal.add("automatic-bind", ["peer": peer])
        startWatching()
    }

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
            feedback = nil
            retained += 1
            return true
        }
        guard accepted else {
            let preparing = state {
                !disposed && autoEnabled && retained == 0
                    && ((peer == boundPeer && bindingRunning && bindingWanted)
                        || (peer == pendingPeer && !bindingRunning))
            }
            if !preparing { invalidateSource(peer == boundPeer ? "admission-refused" : "different-admission") }
            state {
                if originWanted && retained > 0 { feedback = .finishing }
                else if !disposed {
                    feedback = preparing ? .preparing : (originWanted ? (permissionDenied ? .permission : .unavailable) : nil)
                }
            }
            journal.add("refused-unavailable", ["token": token, "peer": peer, "preparing": preparing])
            carrier.retryRetirement()
            return
        }
        journal.add("admitted", ["token": token, "peer": peer])
        carrier.submit(peer, token)
    }

    func beginControls() {
        precondition(Thread.isMainThread)
        guard timer == nil else { return }
        journal.add("boot", ["pid": getpid(), "trusted": AXIsProcessTrusted()])
        timer = Foundation.Timer.scheduledTimer(withTimeInterval: 0.05, repeats: true) { [weak self] _ in
            self?.tick()
            LifetimeProbe.shared.pollRelease()
        }
    }

    func initializeCarrier() {
        precondition(Thread.isMainThread)
        _ = carrier
        PermissionLossRoute.shared.install(self)
    }

    // Called on the observing thread, outside Scheme admission. This is the
    // same short arbitration boundary used by readiness and row admission.
    func permissionLost(_ stage: String) {
        _ = recordedPermissionLoss(stage)
    }

    // Mutation-local pairs prevent a concurrent stop/dispose from being
    // misattributed to this denial. No journal lock is taken here.
    func recordedPermissionLoss(_ stage: String) -> [[String: Any]] {
        var transitions: [[String: Any]] = []
        admissionLock.lock()
        defer { admissionLock.unlock() }
        let changed = state { () -> Bool in
            let before = denialSourceState()
            defer { transitions.append(["step": "pending", "before": before, "after": denialSourceState()]) }
            let authority = bindingWanted || ready || pendingPeer != nil
            let first = !permissionDenied && (authority || retained > 0 || originWanted)
            // A later listing can be pending while an earlier worker drains.
            // Every loss clears it, including repeated loss while still latched.
            pendingPeer = nil
            guard first || authority else { return false }
            permissionDenied = true
            permissionNoticePending = permissionNoticePending || (first && originWanted && !disposed)
            if permissionNoticePending { feedback = .permission }
            return true
        }
        guard changed else { return transitions }
        if let transition = revokeSource("permission-loss", recordDenial: true) { transitions.append(transition) }
        journal.add("permission-revoked", ["stage": stage, "mainThread": Thread.isMainThread,
            "ready": state { ready }, "bindingWanted": state { bindingWanted },
            "retained": state { retained }, "bindingRunning": state { bindingRunning }])
        return transitions
    }

    func denialOrigin() -> [String: Any] { state { denialSourceState() } }

    // Must be called inside state; never read the main-only generation here.
    private func denialSourceState() -> [String: Any] {
        ["generation": denialGeneration, "generationTransition": denialGenerationTransition,
         "peer": boundPeer as Any? ?? NSNull(), "pendingPeer": pendingPeer as Any? ?? NSNull(),
         "ready": ready, "bindingWanted": bindingWanted, "bindingRunning": bindingRunning,
         "disposed": disposed, "permissionDenied": permissionDenied]
    }

    // Called synchronously by ARC, including off the main loop. Both locks
    // protect bounded memory only; no socket, native call or UI runs here.
    func cancelRegistration() {
        admissionLock.lock()
        defer { admissionLock.unlock() }
        let first = state { () -> Bool in
            guard !registrationCancelled else { return false }
            registrationCancelled = true
            disposed = true
            ready = false
            bindingWanted = false
            pendingPeer = nil
            if retained == 0 { originWanted = false }
            feedback = originWanted ? .finishing : nil
            return true
        }
        if first { carrier.dispose() }
    }

    func detachRegistration() {
        precondition(Thread.isMainThread)
        detached = true
    }

    private func tick() {
        precondition(Thread.isMainThread)
        do {
            // Promptless observation remains outside the Scheme fence. Capture
            // callbacks also signal loss, so a held main-loop turn cannot delay
            // their memory-only cancellation until this timer is serviced.
            if state({ ready || bindingWanted || pendingPeer != nil }) && !AXIsProcessTrusted() {
                PermissionLossRoute.shared.observedLoss("controller-trust")
            }
            preparePending()
            let url = URL(fileURLWithPath: "/tmp/k141-command.json")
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
            if state({ (disposed || closing && !originWanted) && retained == 0 && !bindingRunning }) && !workspaceObservers.isEmpty {
                stopWatching()
            }
            renderFeedback()
            var value = journal.snapshot()
            let status = state { (ready, disposed, retained) }
            value["ready"] = status.0
            value["disposed"] = status.1
            value["retained"] = status.2
            value["focus"] = initialFocus
            value["command"] = lastCommand
            value["error"] = lastFailure ?? NSNull()
            value["boundPeer"] = boundPeer ?? NSNull()
            value["bindingRunning"] = state { bindingRunning }
            value["bindingWanted"] = state { bindingWanted }
            value["pendingPeer"] = state { pendingPeer } ?? NSNull()
            value["permissionDenied"] = state { permissionDenied }
            value["feedback"] = state { () -> Any in feedback?.rawValue ?? NSNull() }
            value["originWanted"] = state { originWanted }
            value["watching"] = !workspaceObservers.isEmpty
            value["axWatching"] = axObserver != nil
            value["feedbackScope"] = state { originWanted } ? (axObserver == nil || state({ permissionDenied }) ? "application" : "window") : NSNull()
            value["permissionObservation"] = permissionObservation
            value["applicationNoticeDeadline"] = applicationNoticeDeadline ?? 0
            value["renderedFeedback"] = shownFeedback?.rawValue ?? NSNull()
            value["generation"] = generation
            value["lifetime"] = LifetimeProbe.shared.snapshot()
            let retire = detached && state { retained == 0 && !bindingRunning } && workspaceObservers.isEmpty
            if retire { journal.add("controller-retired"); value["events"] = journal.snapshot()["events"] }
            let data = try JSONSerialization.data(withJSONObject: value, options: [.sortedKeys])
            try data.write(to: URL(fileURLWithPath: "/tmp/k141-events.json"), options: .atomic)
            if retire {
                timer?.invalidate()
                timer = nil
                didRetire?()
            }
        } catch {
            lastFailure = String(describing: error)
            journal.add("instrument-error", ["error": String(describing: error)])
        }
    }

    private func renderFeedback() {
        precondition(Thread.isMainThread)
        let next = state { originWanted ? feedback : nil }
        guard next != shownFeedback else { return }
        shownFeedback = next
        feedbackPanel?.close()
        feedbackPanel = nil
        guard let next else {
            journal.add("feedback-cleared")
            return
        }
        let title: String
        let detail: String
        switch next {
        case .preparing:
            title = "Editor selection is preparing"
            detail = "Open the editor list and select again when ready."
        case .ready:
            title = "Editor selection is ready"
            detail = "Open the editor list and select your editor again."
        case .unavailable:
            title = "Editor selection is unavailable"
            detail = "Open the editor list and try again."
        case .finishing:
            title = "Editor selection is still finishing"
            detail = "Open the editor list to check again."
        case .permission:
            title = "Accessibility permission is required"
            detail = "Enable Modaliser in System Settings → Privacy & Security → Accessibility.\nThen open the editor list and select again."
        }
        let width: CGFloat = next == .permission ? 600 : 480
        let height: CGFloat = next == .permission ? 120 : 96
        let panel = NSPanel(
            contentRect: NSRect(x: 0, y: 0, width: width, height: height),
            styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
        panel.title = title
        panel.level = .floating
        panel.hidesOnDeactivate = false
        panel.isReleasedWhenClosed = false
        panel.isMovableByWindowBackground = false
        panel.ignoresMouseEvents = true
        panel.backgroundColor = NSColor(white: 0.145, alpha: 1)
        panel.hasShadow = true
        let heading = NSTextField(labelWithString: title)
        heading.frame = NSRect(x: 18, y: height - 40, width: width - 36, height: 22)
        heading.font = .boldSystemFont(ofSize: 16)
        heading.textColor = NSColor(white: 0.93, alpha: 1)
        let instruction = NSTextField(wrappingLabelWithString: detail)
        instruction.frame = NSRect(x: 18, y: 18, width: width - 36, height: height - 62)
        instruction.font = .systemFont(ofSize: 14)
        instruction.textColor = NSColor(white: 0.93, alpha: 1)
        panel.contentView?.addSubview(heading)
        panel.contentView?.addSubview(instruction)
        if let frame = NSScreen.main?.visibleFrame {
            panel.setFrameOrigin(NSPoint(x: frame.midX - width / 2, y: frame.maxY - frame.height * 0.2 - height))
        }
        feedbackPanel = panel
        panel.orderFront(nil)
        journal.add("feedback-shown", ["state": next.rawValue, "title": title, "detail": detail,
            "scope": axObserver == nil || state({ permissionDenied }) ? "application" : "window", "renderer": "native-text"])
    }

    private func control(_ command: [String: Any]) throws {
        let op = command["op"] as? String ?? ""
        switch op {
        case "keyboard-sample":
            journal.add("keyboard-sample", ["id": command["id"] as? String ?? "", "probe": InputProbe.snapshot()])
        case "keyboard-stop":
            InputProbe.capture?.stop()
            journal.add("keyboard-stopped")
        case "listen-request":
            // Explicit guest setup only; never called by capture or acquisition.
            precondition(Thread.isMainThread)
            let before = CGPreflightListenEventAccess()
            let result = CGRequestListenEventAccess()
            journal.add("listen-request", ["id": command["id"] as? String ?? "",
                "process": ProcessInfo.processInfo.processIdentifier,
                "before": before, "requested": result,
                "after": CGPreflightListenEventAccess(), "trusted": AXIsProcessTrusted()])
        case "permission-state":
            journal.add("permission-state", ["id": command["id"] as? String ?? "",
                "process": ProcessInfo.processInfo.processIdentifier,
                "trusted": AXIsProcessTrusted(), "listening": CGPreflightListenEventAccess(),
                "posting": CGPreflightPostEventAccess()])
        case "permission-sample":
            // Diagnostic only: sample in this process after real Settings input.
            // Do not update authority, feedback, or the inherited observation.
            precondition(Thread.isMainThread)
            let pid = watchedPID
            guard pid > 0 else {
                throw NSError(domain: "permission-sample-no-origin", code: 1)
            }
            let started = Date().timeIntervalSince1970
            let trustedBefore = AXIsProcessTrusted()
            let listeningBefore = CGPreflightListenEventAccess()
            let application = AXUIElementCreateApplication(pid)
            var value: CFTypeRef?
            let read = AXUIElementCopyAttributeValue(application, kAXFocusedWindowAttribute as CFString, &value)
            let sameWindow = state {
                guard let saved = nativeSource?.window, let value else { return false }
                return CFEqual(saved, value)
            }
            journal.add("permission-sample", [
                "id": command["id"] as? String ?? "",
                "process": ProcessInfo.processInfo.processIdentifier,
                "targetPID": pid, "started": started,
                "trustedBefore": trustedBefore, "trustedAfter": AXIsProcessTrusted(),
                "listeningBefore": listeningBefore, "listeningAfter": CGPreflightListenEventAccess(),
                "axError": read.rawValue, "valuePresent": value != nil,
                "sameSourceWindow": sameWindow,
                "frontPID": NSWorkspace.shared.frontmostApplication?.processIdentifier ?? 0,
                "ready": state { ready }, "ended": Date().timeIntervalSince1970,
            ])
        // Test stimuli invoke the real OS action; only native notifications may
        // cancel the selection. These controls do not call source invalidation.
        case "depart-app":
            guard let finder = NSRunningApplication.runningApplications(withBundleIdentifier: "com.apple.finder").first else {
                throw NSError(domain: "departure-fixture-missing", code: 1)
            }
            journal.add("departure-action", ["kind": "application"])
            finder.activate()
        case "depart-window":
            guard let title = command["title"] as? String, let application = axApplication else {
                throw NSError(domain: "departure-fixture-missing", code: 2)
            }
            var value: CFTypeRef?
            let read = AXUIElementCopyAttributeValue(application, kAXWindowsAttribute as CFString, &value)
            guard read == .success, let windows = value as? [AXUIElement] else {
                throw NSError(domain: "departure-fixture-read", code: Int(read.rawValue))
            }
            let targets = windows.filter { window in
                var actual: CFTypeRef?
                return AXUIElementCopyAttributeValue(window, kAXTitleAttribute as CFString, &actual) == .success
                    && actual as? String == title
            }
            guard targets.count == 1 else { throw NSError(domain: "departure-fixture-ambiguous", code: targets.count) }
            journal.add("departure-action", ["kind": "window", "title": title])
            let raised = AXUIElementPerformAction(targets[0], kAXRaiseAction as CFString)
            guard raised == .success else { throw NSError(domain: "departure-fixture-raise", code: Int(raised.rawValue)) }
        case "prepare":
            if let peer = command["peer"] as? String { prepare(peer) }
        case "auto-off": state { autoEnabled = false }
        case "auto-on": state { autoEnabled = true }
        case "revoke": invalidateSource("explicit-control")
        case "stale-event":
            let delivered = FocusCallbackRoute.shared.deliver(
                previousCookie.flatMap { UnsafeMutableRawPointer(bitPattern: $0) })
            journal.add(delivered ? "raw-cookie-delivered" : "stale-window-event", ["cookie": previousCookie ?? 0])
        case "admit":
            guard let token = command["token"] as? Int64 else { return }
            admit(command["peer"] as? String ?? boundPeer ?? "/missing", token)
        case "release-owner":
            releaseRegistration?()
        case "registration-deferred":
            LifetimeProbe.shared.deferRegistrationCancellation(command["value"] as? Bool ?? false)
        case "dispose":
            state {
                disposed = true
                ready = false
                bindingWanted = false
                if retained == 0 { originWanted = false }
                feedback = originWanted ? .finishing : nil
            }
            carrier.dispose()
        case "hold": if let stage = command["stage"] as? String { LifetimeProbe.shared.arm(stage, skip: command["skip"] as? Int ?? 0) }
        case "release": if let stage = command["stage"] as? String { LifetimeProbe.shared.release(stage) }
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
        state { denialGenerationTransition = true }
        generation += 1
        state { denialGeneration = generation; denialGenerationTransition = false }
        let current = generation
        // Workspace notifications do not require an AX window. Establish this
        // weaker lease before native setup, including before the trust check.
        let center = NSWorkspace.shared.notificationCenter
        for name in [NSWorkspace.didDeactivateApplicationNotification, NSWorkspace.didTerminateApplicationNotification] {
            workspaceObservers.append(
                center.addObserver(forName: name, object: nil, queue: .main) { [weak self] note in
                    guard let self, current == self.generation,
                        let changed = note.userInfo?[NSWorkspace.applicationUserInfoKey] as? NSRunningApplication,
                        changed.processIdentifier == self.watchedPID
                    else { return }
                    self.journal.add("app-departure", ["pid": changed.processIdentifier, "notification": name.rawValue])
                    self.invalidateSource("app-departure")
                })
        }
        state { originWanted = true }
        beginApplicationNotice(current)
        let trusted = AXIsProcessTrusted()
        permissionObservation = ["trusted": trusted, "time": Date().timeIntervalSince1970, "stage": "acquisition"]
        journal.add("permission-observed", permissionObservation)
        guard trusted else {
            refuseAcquisition("trust", permission: true)
            return
        }
        let wanted = { self.state { self.bindingWanted && !self.permissionDenied && !self.disposed } }
        guard wanted() else { return }
        let application = AXUIElementCreateApplication(watchedPID)
        guard let cookie = FocusCallbackRoute.shared.install({ [weak self] in self?.windowChanged(current) }) else {
            refuseAcquisition("route-unavailable")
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
            refuseAcquisition("create", error: created)
            return
        }
        guard wanted() else {
            FocusCallbackRoute.shared.retire(cookie)
            return
        }
        let notificationName = kAXFocusedWindowChangedNotification as CFString
        let registered = AXObserverAddNotification(
            observer, application, notificationName, UnsafeMutableRawPointer(bitPattern: cookie))
        guard registered == .success else {
            FocusCallbackRoute.shared.retire(cookie)
            refuseAcquisition("register", error: registered)
            return
        }
        axObserver = observer
        axApplication = application
        windowCookie = cookie
        notification = notificationName
        CFRunLoopAddSource(CFRunLoopGetMain(), AXObserverGetRunLoopSource(observer), .commonModes)
        guard wanted() else { return }
        var window: CFTypeRef?
        let result = AXUIElementCopyAttributeValue(application, kAXFocusedWindowAttribute as CFString, &window)
        let initialTrusted = AXIsProcessTrusted()
        initialFocus = ["pid": watchedPID, "read": result.rawValue, "trusted": initialTrusted]
        if !initialTrusted { PermissionLossRoute.shared.observedLoss("initial-focus-trust") }
        state { ready = false }
        if result != .success {
            stopNativeWatching()
            refuseAcquisition("initial-read", error: result)
            return
        }
        guard let window, CFGetTypeID(window) == AXUIElementGetTypeID(), let peer = boundPeer else {
            stopNativeWatching()
            refuseAcquisition("native-window-missing")
            return
        }
        let expectedWindow = unsafeBitCast(window, to: AXUIElement.self)
        admissionLock.lock()
        let launch = state { () -> Bool in
            guard bindingWanted && !permissionDenied && !disposed else { return false }
            bindingRunning = true
            return true
        }
        admissionLock.unlock()
        guard launch else { return }
        // Keep the common-mode cleanup timer installed for this origin lease.
        // A later loss can arm its deadline without a default-mode turn.
        applicationNoticeDeadline = nil
        journal.add("watch-installed", ["pid": watchedPID, "generation": current, "registered": registered.rawValue])
        let pid = watchedPID
        bindingQueue.async {
            self.bind(peer, pid: pid, window: expectedWindow, generation: current, mode: mode)
            // Publish retirement only after bind returned and released its local
            // observation. The completion capture retains this owner until used.
            DispatchQueue.main.async {
                guard current == self.generation else { return }
                self.state { self.bindingRunning = false }
                self.invalidateSource("binding-return")
            }
        }
    }

    private func refuseAcquisition(_ reason: String, error: AXError? = nil, permission: Bool = false) {
        precondition(Thread.isMainThread)
        let denied = permission || error == .apiDisabled
        if denied { PermissionLossRoute.shared.observedLoss("acquisition-\(reason)") }
        revokeSource(denied ? "permission-denied" : "acquisition-failed")
        state {
            permissionDenied = permissionDenied || denied
            feedback = originWanted ? (permissionDenied ? .permission : .unavailable) : nil
        }
        var fields: [String: Any] = ["reason": reason]
        if let error { fields["error"] = error.rawValue }
        journal.add("watch-refused", fields)
    }

    private func beginApplicationNotice(_ expected: Int) {
        precondition(Thread.isMainThread)
        cancelApplicationNotice()
        applicationNoticeDeadline = ProcessInfo.processInfo.systemUptime + 8
        // Only notice cleanup runs during menu tracking. Acquisition, Scheme
        // evaluation and the experiment command reader stay on their own turn.
        let timer = Foundation.Timer(timeInterval: 0.05, repeats: true) { [weak self] timer in
            guard let self, expected == self.generation else { timer.invalidate(); return }
            let notice = self.state { () -> Bool in
                let pending = self.permissionNoticePending
                self.permissionNoticePending = false
                return pending && self.originWanted && !self.disposed
            }
            if notice { self.applicationNoticeDeadline = ProcessInfo.processInfo.systemUptime + 8 }
            guard let deadline = self.applicationNoticeDeadline else { return }
            let expired = ProcessInfo.processInfo.systemUptime >= deadline
            guard expired || self.state({ !self.originWanted || self.disposed }) else { return }
            self.cancelApplicationNotice()
            self.state { self.originWanted = false; self.feedback = nil }
            self.journal.add(expired ? "application-notice-expired" : "application-notice-dismissed",
                ["mode": RunLoop.current.currentMode?.rawValue ?? "", "generation": expected])
            // An application-only notice acquired no native source or worker.
            // Keep the general retention rule if that ever ceases to be true.
            if self.state({ self.retained == 0 && !self.bindingRunning }) { self.stopWatching() }
            self.renderFeedback()
        }
        applicationNoticeTimer = timer
        RunLoop.main.add(timer, forMode: .common)
    }

    private func cancelApplicationNotice() {
        precondition(Thread.isMainThread)
        applicationNoticeTimer?.invalidate()
        applicationNoticeTimer = nil
        applicationNoticeDeadline = nil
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

    @discardableResult
    private func revokeSource(_ reason: String, recordDenial: Bool = false) -> [String: Any]? {
        var transition: [String: Any]?
        admissionLock.lock()
        defer { admissionLock.unlock() }
        state {
            let before = recordDenial ? denialSourceState() : [:]
            defer {
                if recordDenial { transition = ["step": "source", "before": before, "after": denialSourceState()] }
            }
            ready = false
            nativeSource = nil
            bindingWanted = false
            closing = true
            if ["app-departure", "window-event", "different-preparation", "different-admission"].contains(reason) {
                originWanted = false
                feedback = nil
            } else if disposed {
                if retained == 0 { originWanted = false }
                feedback = originWanted ? .finishing : nil
            } else if feedback != nil {
                feedback = originWanted ? (permissionDenied ? .permission : .unavailable) : nil
            }
        }
        carrier.focusLost()
        journal.add("source-invalidated", ["reason": reason])
        return transition
    }

    private func bind(_ peer: String, pid: pid_t, window: AXUIElement, generation expected: Int, mode: Int64?) {
        let wanted = { self.state { self.bindingWanted && !self.disposed } }
        let observation = BindingObservation(pid: pid, window: window, current: wanted)
        var wire: SourceWire?
        defer {
            LifetimeProbe.shared.checkpoint("source-return")
            wire?.close()
            journal.add(
                "binding-worker-return",
                [
                    "reads": observation.reads, "attempts": observation.attempts,
                    "largestTree": observation.largestTree, "seconds": observation.elapsed,
                    "pollInterval": observation.pollInterval, "passes": observation.passes,
                ])
        }
        do {
            guard wanted() else { throw BindingRefusal.refused("source-cancelled") }
            let connection = try SourceWire(peer)
            wire = connection
            try connection.send(.init(op: "source-bind", token: mode))
            func receive() throws -> SourceFrame {
                let deadline = SourceWire.now + SourceWire.interval
                while wanted() {
                    if let frame = try connection.next(deadline) {
                        guard wanted() else { throw BindingRefusal.refused("source-cancelled") }
                        return frame
                    }
                }
                throw BindingRefusal.refused("source-cancelled")
            }
            let prepared = try receive()
            guard prepared.op == "bound", let marker = prepared.key else {
                throw BindingRefusal.refused("peer-refused")
            }
            try observation.find(marker)
            guard wanted() else { throw BindingRefusal.refused("source-cancelled") }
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
                    "pollInterval": observation.pollInterval, "passes": observation.passes,
                ])
            LifetimeProbe.shared.enqueuePublication {
                self.admissionLock.lock()
                defer { self.admissionLock.unlock() }
                guard expected == self.generation else { return }
                let published = self.state { () -> Bool in
                    guard self.bindingWanted && !self.permissionDenied && !self.disposed else { return false }
                    self.ready = true
                    self.nativeSource = (pid, window)
                    if self.feedback == .preparing { self.feedback = .ready }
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

    private func stopWatching(clearFeedback: Bool = true) {
        precondition(Thread.isMainThread)
        state {
            ready = false
            bindingWanted = false
            originWanted = false
            if clearFeedback { feedback = nil }
        }
        cancelApplicationNotice()
        state { denialGenerationTransition = true }
        generation += 1
        state { denialGeneration = generation; denialGenerationTransition = false }
        stopNativeWatching()
        for observer in workspaceObservers { NSWorkspace.shared.notificationCenter.removeObserver(observer) }
        workspaceObservers.removeAll()
        journal.add("watch-stopped", ["generation": generation])
    }

    private func stopNativeWatching() {
        precondition(Thread.isMainThread)
        if let cookie = windowCookie { FocusCallbackRoute.shared.retire(cookie) }
        if let axObserver {
            CFRunLoopRemoveSource(CFRunLoopGetMain(), AXObserverGetRunLoopSource(axObserver), .commonModes)
            if let axApplication { AXObserverRemoveNotification(axObserver, axApplication, notification) }
        }
        axObserver = nil
        axApplication = nil
        previousCookie = windowCookie
        windowCookie = nil
    }
}
