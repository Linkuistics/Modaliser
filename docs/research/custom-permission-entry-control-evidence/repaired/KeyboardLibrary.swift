import CoreGraphics
import Foundation
import LispKit

/// Native LispKit library providing keyboard capture and hotkey registration.
/// Scheme name: (modaliser keyboard)
///
/// Provides: start-keyboard-capture!, stop-keyboard-capture!,
/// register-hotkey!, unregister-hotkey!, register-all-keys!, unregister-all-keys!,
/// set-arm-delay!, keycode->char
///
/// Also exports key code constants (F17, F18, ESCAPE, etc.) and
/// modifier flag constants (MOD-CMD, MOD-SHIFT, MOD-ALT, MOD-CTRL).
///
/// The registration-as-state pattern: modal state is expressed structurally.
/// When register-all-keys! is active, the app is modal. When it's removed, it's not.
final class KeyboardLibrary: NativeLibrary {

    let handlerRegistry = KeyboardHandlerRegistry()
    private var keyboardCapture: KeyboardCapture?
    private let permissionGate = KeyboardPermissionGate()
    private var permissionRecovery: Expr?

    // Static references to prevent GC from collecting capture/registry
    private static var sharedCapture: KeyboardCapture?
    private static var sharedRegistry: KeyboardHandlerRegistry?

    public required init(in context: Context) throws {
        try super.init(in: context)
    }

    public override class var name: [String] {
        ["modaliser", "keyboard"]
    }

    public override func dependencies() {
        self.`import`(from: ["lispkit", "base"])
    }

    public override func declarations() {
        // Capture lifecycle
        self.define(Procedure("start-keyboard-capture!", startCaptureFunction))
        self.define(Procedure("stop-keyboard-capture!", stopCaptureFunction))

        // Handler registration
        self.define(Procedure("register-hotkey!", registerHotkeyFunction))
        self.define(Procedure("unregister-hotkey!", unregisterHotkeyFunction))
        self.define(Procedure("register-all-keys!", registerAllKeysFunction))
        self.define(Procedure("unregister-all-keys!", unregisterAllKeysFunction))

        // Arm-window tuning (pass-and-arm leader)
        self.define(Procedure("set-arm-delay!", setArmDelayFunction))

        // Key mapping
        self.define(Procedure("keycode->char", keycodeToCharFunction))

        // Key code constants
        self.define("F17", as: .fixnum(Int64(KeyCode.f17)))
        self.define("F18", as: .fixnum(Int64(KeyCode.f18)))
        self.define("F19", as: .fixnum(Int64(KeyCode.f19)))
        self.define("F20", as: .fixnum(Int64(KeyCode.f20)))
        self.define("ESCAPE", as: .fixnum(Int64(KeyCode.escape)))
        self.define("DELETE", as: .fixnum(Int64(KeyCode.delete)))
        self.define("RETURN", as: .fixnum(Int64(KeyCode.returnKey)))
        self.define("TAB", as: .fixnum(Int64(KeyCode.tab)))
        self.define("SPACE", as: .fixnum(Int64(KeyCode.space)))

        // Arrow keys
        self.define("UP", as: .fixnum(Int64(126)))
        self.define("DOWN", as: .fixnum(Int64(125)))
        self.define("LEFT", as: .fixnum(Int64(123)))
        self.define("RIGHT", as: .fixnum(Int64(124)))

        // Modifier flag constants (CGEventFlags raw values, shifted to usable bit positions)
        self.define("MOD-CMD", as: .fixnum(Int64(CGEventFlags.maskCommand.rawValue)))
        self.define("MOD-SHIFT", as: .fixnum(Int64(CGEventFlags.maskShift.rawValue)))
        self.define("MOD-ALT", as: .fixnum(Int64(CGEventFlags.maskAlternate.rawValue)))
        self.define("MOD-CTRL", as: .fixnum(Int64(CGEventFlags.maskControl.rawValue)))
    }

    // MARK: - Capture lifecycle

    /// (start-keyboard-capture!) → void
    private func startCaptureFunction() throws -> Expr {
        guard keyboardCapture == nil else { return .void }

        let registry = self.handlerRegistry
        let gate = self.permissionGate
        let capture = KeyboardCapture(permissionGate: permissionGate, onPermissionLost: { [weak self] in
            self?.permissionLost()
        }) { event in
            // Both keyDown and keyUp go to dispatch — the registry decides
            // what to do based on isKeyDown. The buffer needs key-up too so
            // we can drain or re-inject without leaving keys "stuck down"
            // in the focused app.
            guard let ticket = gate.ticket() else { return .passThrough }
            let result = registry.dispatch(
                keyCode: event.keyCode,
                modifiers: event.modifiers,
                isKeyDown: event.isKeyDown,
                permitted: { gate.permits(ticket) }
            )
            return result == .suppress ? .suppress : .passThrough
        }
        try capture.start()
        // Mirror the frontmost app into a cache the tap thread can read —
        // dispatch's arm path must not touch NSWorkspace off the main thread.
        registry.startTrackingFrontmostApp()
        keyboardCapture = capture
        // Also store globally to prevent GC from collecting the library
        KeyboardLibrary.sharedCapture = capture
        KeyboardLibrary.sharedRegistry = registry
        NSLog("KeyboardLibrary: capture started")
        return .void
    }

    private func permissionLost() {
        // Tap thread: revoke capture and queued dispatch before main-loop work.
        handlerRegistry.discardTransientCapture()
        DispatchQueue.main.async { [weak self] in
            guard let self else { return }
            self.context.withEvalLockNonBlocking {
                // An already-entered Scheme handler may have installed a modal
                // before returning. Discard that state too before resumption.
                self.handlerRegistry.discardTransientCapture()
                let recovery = self.permissionRecovery
                self.permissionRecovery = nil
                if let recovery {
                    let result = self.context.evaluator!.execute { machine in
                        try machine.apply(recovery, to: .null)
                    }
                    if case .error(let error) = result {
                        NSLog("KeyboardLibrary permission cleanup: %@", "\(error)")
                    }
                }
                self.permissionGate.finishCleanup()
                InputProbe.add("permission-cleaned")
            }
        }
    }

    /// (stop-keyboard-capture!) → void
    private func stopCaptureFunction() -> Expr {
        keyboardCapture?.stop()
        keyboardCapture = nil
        handlerRegistry.stopTrackingFrontmostApp()
        NSLog("KeyboardLibrary: capture stopped")
        return .void
    }

    // MARK: - Hotkey registration

    /// (register-hotkey! keycode handler [modifier-mask [passthrough-bundle-ids]]) → void
    /// modifier-mask defaults to 0 (no modifiers).
    /// passthrough-bundle-ids defaults to '() (always capture).
    ///
    /// Optimistic capture pattern. When the hotkey fires:
    ///   1. Synchronously install a capture buffer (registry.beginCapture).
    ///      Subsequent key events — delivered on the dedicated event-tap
    ///      thread — queue into the buffer instead of leaking to the focused
    ///      app or racing the in-flight handler.
    ///   2. Dispatch the Scheme handler asynchronously on the main thread.
    ///      A leader handler may block the main thread for seconds shelling
    ///      out to osascript / ps / lsof when probing iTerm panes. Because
    ///      the tap runs on its own thread (see KeyboardCapture), that block
    ///      neither stalls the tap nor lets the kernel disable it — the
    ///      buffer keeps absorbing keystrokes for the whole probe.
    ///   3. After the Scheme handler returns, finalise:
    ///      - If a catch-all was installed (modal activation fired): drain the
    ///        buffered events through it so they reach modal-key-handler in
    ///        arrival order.
    ///      - Otherwise (modal didn't enter — e.g. no app-local tree found):
    ///        re-inject the buffered events back into the system tap with a
    ///        magic eventSourceUserData so our own tap recognises them and
    ///        passes them through instead of re-buffering.
    private func registerHotkeyFunction(_ args: Arguments) throws -> Expr {
        guard args.count >= 2, args.count <= 4 else {
            throw RuntimeError.argumentCount(min: 2, max: 4, args: .makeList(args))
        }
        let argList = Array(args)
        let keyCode = CGKeyCode(try argList[0].asInt64())
        let handler = argList[1]
        guard case .procedure = handler else {
            throw RuntimeError.type(handler, expected: [.procedureType])
        }
        let modifierMask: UInt64 =
            argList.count >= 3 ? UInt64(try argList[2].asInt64()) : 0
        let armBundleIds: [String] =
            argList.count >= 4 ? try schemeListToStrings(argList[3]) : []

        let normalizedFlags = CGEventFlags(rawValue: modifierMask)
            .intersection(KeyboardHandlerRegistry.primaryModifiers)

        let evaluator = self.context.evaluator!
        let registry = self.handlerRegistry
        let key = HotkeyKey(keyCode: keyCode, modifiers: normalizedFlags)
        let entry = HotkeyEntry(
            handler: { [weak self] in
                self?.fireHotkeyHandler(handler, evaluator: evaluator, registry: registry)
            },
            armBundleIds: armBundleIds
        )
        handlerRegistry.hotkeyHandlers[key] = entry
        return .void
    }

    /// Optimistic-capture finalize step. Called after the Scheme handler
    /// returns: drain through the new catch-all or re-inject events that
    /// the handler turned out not to want.
    private func fireHotkeyHandler(_ handler: Expr,
                                    evaluator: Evaluator,
                                    registry: KeyboardHandlerRegistry) {
        guard let ticket = permissionGate.ticket() else { return }
        // Step 1: install the buffer. Subsequent key events arriving on the
        // tap thread queue here instead of leaking to the focused app.
        let buffer = registry.beginCapture()

        // Step 2: dispatch Scheme work asynchronously on the main thread.
        // Even if Scheme spends seconds shelling out to AppleScript probes,
        // the tap (on its own thread) keeps buffering keystrokes meanwhile.
        let context = self.context
        DispatchQueue.main.async { [weak self] in
            context.withEvalLockNonBlocking {
                guard let self, self.permissionGate.permits(ticket) else {
                    InputProbe.add("stale-hotkey-discarded")
                    return
                }
                let result = evaluator.execute { machine in
                    try machine.apply(handler, to: .null)
                }
                if case .error(let err) = result {
                    NSLog("KeyboardLibrary: hotkey handler error: %@", "\(err)")
                }
                if self.permissionGate.permits(ticket) {
                    self.finalizeCapture(buffer: buffer, registry: registry, ticket: ticket)
                }
            }
        }
    }

    /// Drain the buffered events into the now-installed catch-all, or
    /// re-inject them if the leader handler didn't take ownership.
    private func finalizeCapture(buffer: CaptureBuffer,
                                  registry: KeyboardHandlerRegistry,
                                  ticket: UInt64) {
        // Detach the buffer under the registry lock. Returns nil if a nested
        // leader press already replaced us with its own buffer — that newer
        // buffer owns finalization, so there is nothing to do here.
        guard let events = registry.takeBufferIfCurrent(buffer) else { return }

        if let catchAll = registry.catchAllHandler {
            // Modal active — feed events through in arrival order so the
            // user sees deterministic dispatch regardless of how slow the
            // Scheme handler was.
            for buffered in events where buffered.isKeyDown {
                guard permissionGate.permits(ticket) else { return }
                _ = catchAll(buffered.keyCode, buffered.modifiers)
            }
        } else {
            // Modal didn't enter — re-inject so the focused app sees the
            // keys it would have if our tap weren't here.
            for buffered in events {
                postSyntheticKeyEvent(buffered, ticket: ticket)
            }
        }
    }

    /// Synthesize and post a CGEvent matching a buffered key press. The
    /// event is tagged with KeyboardCapture.reInjectionMagic so our own tap
    /// recognises it and passes it through. Uses .cgSessionEventTap so the
    /// re-injected event flows through the same path as the original.
    private func postSyntheticKeyEvent(_ buffered: BufferedKeyEvent, ticket: UInt64) {
        guard let event = CGEvent(keyboardEventSource: nil,
                                  virtualKey: buffered.keyCode,
                                  keyDown: buffered.isKeyDown)
        else { return }
        event.flags = buffered.modifiers
        event.setIntegerValueField(.eventSourceUserData,
                                   value: KeyboardCapture.reInjectionMagic)
        // The buffer may have detached before permission loss. Its original
        // ticket must still hold at this last synchronous posting boundary.
        guard permissionGate.permits(ticket) else {
            InputProbe.add("stale-reinject-discarded")
            return
        }
        InputProbe.add("reinject-attempt", ["keyCode": buffered.keyCode, "down": buffered.isKeyDown])
        event.post(tap: .cgSessionEventTap)
    }

    /// (unregister-hotkey! keycode [modifier-mask]) → void
    /// modifier-mask defaults to 0. Different modifier combinations are independent.
    private func unregisterHotkeyFunction(_ args: Arguments) throws -> Expr {
        guard args.count >= 1, args.count <= 2 else {
            throw RuntimeError.argumentCount(min: 1, max: 2, args: .makeList(args))
        }
        let argList = Array(args)
        let keyCode = CGKeyCode(try argList[0].asInt64())
        let modifierMask: UInt64 =
            argList.count >= 2 ? UInt64(try argList[1].asInt64()) : 0
        let normalizedFlags = CGEventFlags(rawValue: modifierMask)
            .intersection(KeyboardHandlerRegistry.primaryModifiers)
        handlerRegistry.hotkeyHandlers.removeValue(
            forKey: HotkeyKey(keyCode: keyCode, modifiers: normalizedFlags)
        )
        return .void
    }

    /// Walk a Scheme proper list of strings into a Swift `[String]`.
    private func schemeListToStrings(_ expr: Expr) throws -> [String] {
        var out: [String] = []
        var node = expr
        while case .pair(let head, let tail) = node {
            out.append(try head.asString())
            node = tail
        }
        return out
    }

    // MARK: - Catch-all registration

    /// (register-all-keys! handler [on-error]) → void
    /// handler: (lambda (keycode modifiers) ...) → #t to suppress, #f to pass
    /// on-error: (lambda () ...) — optional teardown thunk, applied once if
    /// HANDLER raises. See the error branch below for why it exists.
    ///
    /// Evaluation is deferred to the next run loop iteration via DispatchQueue.main.async.
    /// The suppress/pass decision is made synchronously based on modifiers:
    /// Cmd+anything passes through, all other keys are suppressed. This matches
    /// modal-key-handler's behavior exactly. The deferred evaluation handles
    /// side effects (overlay updates, modal-exit) without deadlocking WKWebView.
    private func registerAllKeysFunction(_ args: Arguments) throws -> Expr {
        guard args.count >= 1, args.count <= 2 else {
            throw RuntimeError.argumentCount(min: 1, max: 2, args: .makeList(args))
        }
        let argList = Array(args)
        let handler = argList[0]
        guard case .procedure = handler else {
            throw RuntimeError.type(handler, expected: [.procedureType])
        }
        // #f is accepted as "no recovery" so a caller can pass the slot
        // through unconditionally without branching.
        let recovery: Expr? = try argList.count >= 2 ? {
            switch argList[1] {
            case .procedure: return argList[1]
            case .false:     return nil
            default: throw RuntimeError.type(argList[1], expected: [.procedureType])
            }
        }() : nil
        let evaluator = self.context.evaluator!
        let registry = self.handlerRegistry
        let context = self.context
        permissionRecovery = recovery
        let permissionGate = self.permissionGate
        handlerRegistry.catchAllHandler = { keyCode, modifiers in
            // Cmd+anything passes through without evaluation
            if modifiers.contains(.maskCommand) {
                return false
            }
            guard let ticket = permissionGate.ticket() else { return false }
            // All other keys: suppress immediately, evaluate asynchronously
            DispatchQueue.main.async {
                context.withEvalLockNonBlocking {
                    guard permissionGate.permits(ticket) else {
                        InputProbe.add("stale-modal-key-discarded", ["keyCode": keyCode])
                        return
                    }
                    let args: Expr = .pair(
                        .fixnum(Int64(keyCode)),
                        .pair(.fixnum(Int64(modifiers.rawValue)), .null)
                    )
                    let result = evaluator.execute { machine in
                        try machine.apply(handler, to: args)
                    }
                    if case .error(let err) = result {
                        NSLog("KeyboardLibrary: catch-all handler error: %@", "\(err)")
                        // Floor first: deregistering before recovery runs means
                        // ordinary keys pass through again even if the recovery
                        // thunk itself raises. This is the behaviour that was
                        // already correct here; the recovery below is added to
                        // it, not substituted for it.
                        registry.catchAllHandler = nil
                        NSLog("KeyboardLibrary: catch-all deregistered after error (safety recovery)")
                        // Releasing the keys is not the whole teardown: without
                        // this the overlay stays on screen over live Scheme
                        // modal state until the next activation resets it. The
                        // thunk is Scheme's own (modal-abort! — see fsm.sld);
                        // the host applies it and never interprets it.
                        //
                        // Safe as a SECOND, sequential evaluator entry inside
                        // the one fence acquisition, verified against LispKit
                        // at the pinned revision (Package.resolved, 08c2fb27)
                        // rather than assumed:
                        //   - Runtime/Evaluator.swift:88 `execute` takes
                        //     mainThread.mutex only at head and tail, never
                        //     across the eval — so a sequential second call
                        //     cannot deadlock against the first.
                        //   - Runtime/VirtualMachine.swift:214 `onTopLevelDo`
                        //     resets the machine in a `defer` (stack cleared,
                        //     sp = 0, winders = nil, abortionRequested and
                        //     executing false) on EVERY exit path, the error
                        //     one included — so `assertTopLevel()` at the head
                        //     of this call sees a clean machine despite the
                        //     raise above.
                        // Re-check both if LispKit is bumped.
                        if let recovery = recovery {
                            let recovered = evaluator.execute { machine in
                                try machine.apply(recovery, to: .null)
                            }
                            if case .error(let recoveryErr) = recovered {
                                // Nothing further to try: report and stop rather
                                // than raising out of an error path.
                                NSLog("KeyboardLibrary: catch-all error recovery failed: %@",
                                      "\(recoveryErr)")
                            }
                        }
                    }
                }
            }
            return true
        }
        return .void
    }

    /// (unregister-all-keys!) → void
    private func unregisterAllKeysFunction() -> Expr {
        handlerRegistry.catchAllHandler = nil
        permissionRecovery = nil
        return .void
    }

    // MARK: - Arm-window tuning

    /// (set-arm-delay! seconds) → void
    ///
    /// Sets how long the registry stays armed after a pass-and-arm trigger.
    /// A second trigger within this window cancels the remote (sends Escape)
    /// and enters the local modal; any other key disarms and passes through.
    private func setArmDelayFunction(_ secondsExpr: Expr) throws -> Expr {
        let seconds = try secondsExpr.asDouble(coerce: true)
        handlerRegistry.armWindow = seconds
        return .void
    }

    // MARK: - Key mapping

    /// (keycode->char keycode) → string or #f
    private func keycodeToCharFunction(_ keycodeExpr: Expr) throws -> Expr {
        let keyCode = CGKeyCode(try keycodeExpr.asInt64())
        if let char = KeyboardLibrary.keyCodeToCharacter[keyCode] {
            return .makeString(char)
        }
        return .false
    }

    /// US ANSI keyboard layout mapping. HID key codes are physical positions,
    /// not characters — so key code 0 is the "A" position regardless of layout.
    private static let keyCodeToCharacter: [CGKeyCode: String] = [
        0: "a", 1: "s", 2: "d", 3: "f", 4: "h", 5: "g",
        6: "z", 7: "x", 8: "c", 9: "v", 11: "b",
        12: "q", 13: "w", 14: "e", 15: "r", 16: "y", 17: "t",
        31: "o", 32: "u", 34: "i", 35: "p",
        37: "l", 38: "j", 40: "k",
        45: "n", 46: "m",
        18: "1", 19: "2", 20: "3", 21: "4", 22: "6", 23: "5",
        25: "9", 26: "7", 28: "8", 29: "0",
        24: "=", 27: "-", 30: "]", 33: "[",
        39: "'", 41: ";", 42: "\\", 43: ",", 44: "/",
        47: ".", 50: "`",
        49: " ",
    ]
}
