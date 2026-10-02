import Testing
import LispKit
@testable import Modaliser

@Suite("Keyboard Library")
struct KeyboardLibraryTests {

    // MARK: - Library registration

    @Test func keyboardFunctionsExist() throws {
        let engine = try SchemeEngine()
        _ = try engine.evaluate("start-keyboard-capture!")
        _ = try engine.evaluate("stop-keyboard-capture!")
        _ = try engine.evaluate("register-hotkey!")
        _ = try engine.evaluate("unregister-hotkey!")
        _ = try engine.evaluate("register-all-keys!")
        _ = try engine.evaluate("unregister-all-keys!")
        _ = try engine.evaluate("keycode->char")
    }

    @Test func allFunctionsAreProcedures() throws {
        let engine = try SchemeEngine()
        #expect(try engine.evaluate("(procedure? start-keyboard-capture!)") == .true)
        #expect(try engine.evaluate("(procedure? stop-keyboard-capture!)") == .true)
        #expect(try engine.evaluate("(procedure? register-hotkey!)") == .true)
        #expect(try engine.evaluate("(procedure? unregister-hotkey!)") == .true)
        #expect(try engine.evaluate("(procedure? register-all-keys!)") == .true)
        #expect(try engine.evaluate("(procedure? unregister-all-keys!)") == .true)
        #expect(try engine.evaluate("(procedure? keycode->char)") == .true)
    }

    // MARK: - Key code constants

    @Test(arguments: [
        ("F1", 122), ("F2", 120), ("F3", 99), ("F4", 118),
        ("F5", 96), ("F6", 97), ("F7", 98), ("F8", 100),
        ("F9", 101), ("F10", 109), ("F11", 103), ("F12", 111),
        ("F13", 105), ("F14", 107), ("F15", 113), ("F16", 106),
        ("F17", 64), ("F18", 79), ("F19", 80), ("F20", 90),
    ])
    func functionKeysRegisterAtTheirMacOSKeycodes(name: String, keyCode: Int) throws {
        let engine = try SchemeEngine()
        try engine.evaluate("(register-hotkey! \(name) (lambda () #t))")
        let kbLib = try #require(try engine.context.libraries.lookup(KeyboardLibrary.self))
        #expect(kbLib.handlerRegistry.hotkeyHandlers[
            HotkeyKey(keyCode: UInt16(keyCode), modifiers: [])] != nil)
    }

    @Test func keyCodeConstantsExist() throws {
        let engine = try SchemeEngine()
        #expect(try engine.evaluate("F17") == .fixnum(Int64(KeyCode.f17)))
        #expect(try engine.evaluate("F18") == .fixnum(Int64(KeyCode.f18)))
        #expect(try engine.evaluate("F19") == .fixnum(Int64(KeyCode.f19)))
        #expect(try engine.evaluate("F20") == .fixnum(Int64(KeyCode.f20)))
        #expect(try engine.evaluate("ESCAPE") == .fixnum(Int64(KeyCode.escape)))
        #expect(try engine.evaluate("DELETE") == .fixnum(Int64(KeyCode.delete)))
        #expect(try engine.evaluate("RETURN") == .fixnum(Int64(KeyCode.returnKey)))
        #expect(try engine.evaluate("TAB") == .fixnum(Int64(KeyCode.tab)))
        #expect(try engine.evaluate("SPACE") == .fixnum(Int64(KeyCode.space)))
    }

    @Test func modifierConstantsExist() throws {
        let engine = try SchemeEngine()
        // Modifier constants should be fixnums
        let modCmd = try engine.evaluate("MOD-CMD")
        let modShift = try engine.evaluate("MOD-SHIFT")
        let modAlt = try engine.evaluate("MOD-ALT")
        let modCtrl = try engine.evaluate("MOD-CTRL")
        if case .fixnum = modCmd { } else { Issue.record("MOD-CMD should be fixnum") }
        if case .fixnum = modShift { } else { Issue.record("MOD-SHIFT should be fixnum") }
        if case .fixnum = modAlt { } else { Issue.record("MOD-ALT should be fixnum") }
        if case .fixnum = modCtrl { } else { Issue.record("MOD-CTRL should be fixnum") }
    }

    // MARK: - keycode->char

    @Test func keycodeToCharReturnsStringForKnownKey() throws {
        let engine = try SchemeEngine()
        // Key code 0 is 'a' on US keyboard
        let result = try engine.evaluate("(keycode->char 0)")
        #expect(result == .makeString("a"))
    }

    @Test func keycodeToCharReturnsFalseForUnknownKey() throws {
        let engine = try SchemeEngine()
        // Very high key code — should be unmapped
        let result = try engine.evaluate("(keycode->char 255)")
        #expect(result == .false)
    }

    @Test func keycodeToCharMapsCommonKeys() throws {
        let engine = try SchemeEngine()
        #expect(try engine.evaluate("(keycode->char 1)") == .makeString("s"))
        #expect(try engine.evaluate("(keycode->char 2)") == .makeString("d"))
        #expect(try engine.evaluate("(keycode->char 3)") == .makeString("f"))
    }

    // MARK: - register-hotkey! / unregister-hotkey!

    @Test func registerHotkeyAcceptsKeycodeAndHandler() throws {
        let engine = try SchemeEngine()
        let result = try engine.evaluate("(register-hotkey! F18 (lambda () #t))")
        #expect(result == .void)
    }

    @Test func registerHotkeyWithModifierStoresUnderModifierKey() throws {
        let engine = try SchemeEngine()
        try engine.evaluate("(register-hotkey! F18 (lambda () #t) MOD-SHIFT)")
        let kbLib = try engine.context.libraries.lookup(KeyboardLibrary.self)!
        #expect(kbLib.handlerRegistry.hotkeyHandlers[
            HotkeyKey(keyCode: KeyCode.f18, modifiers: [.maskShift])] != nil)
        // No-modifier slot must remain empty.
        #expect(kbLib.handlerRegistry.hotkeyHandlers[
            HotkeyKey(keyCode: KeyCode.f18, modifiers: [])] == nil)
    }

    @Test func registerHotkeyWithArmBundleIdsStoresIt() throws {
        let engine = try SchemeEngine()
        try engine.evaluate(
            "(register-hotkey! F18 (lambda () #t) 0 '(\"com.jumpdesktop.Jump-Desktop\"))")
        let kbLib = try engine.context.libraries.lookup(KeyboardLibrary.self)!
        let entry = kbLib.handlerRegistry.hotkeyHandlers[
            HotkeyKey(keyCode: KeyCode.f18, modifiers: [])]
        #expect(entry != nil)
        #expect(entry?.armBundleIds == ["com.jumpdesktop.Jump-Desktop"])
    }

    @Test func registerHotkeyOmittingOptionalArgsDefaultsToEmpty() throws {
        let engine = try SchemeEngine()
        try engine.evaluate("(register-hotkey! F18 (lambda () #t))")
        let kbLib = try engine.context.libraries.lookup(KeyboardLibrary.self)!
        let entry = kbLib.handlerRegistry.hotkeyHandlers[
            HotkeyKey(keyCode: KeyCode.f18, modifiers: [])]
        #expect(entry != nil)
        #expect(entry?.armBundleIds.isEmpty == true)
    }

    @Test func unregisterHotkeyWithModifierRemovesOnlyThatBinding() throws {
        let engine = try SchemeEngine()
        try engine.evaluate("(register-hotkey! F18 (lambda () #t))")
        try engine.evaluate("(register-hotkey! F18 (lambda () #t) MOD-SHIFT)")
        try engine.evaluate("(unregister-hotkey! F18 MOD-SHIFT)")
        let kbLib = try engine.context.libraries.lookup(KeyboardLibrary.self)!
        #expect(kbLib.handlerRegistry.hotkeyHandlers[
            HotkeyKey(keyCode: KeyCode.f18, modifiers: [])] != nil)
        #expect(kbLib.handlerRegistry.hotkeyHandlers[
            HotkeyKey(keyCode: KeyCode.f18, modifiers: [.maskShift])] == nil)
    }

    @Test func unregisterHotkeyAcceptsKeycode() throws {
        let engine = try SchemeEngine()
        try engine.evaluate("(register-hotkey! F18 (lambda () #t))")
        let result = try engine.evaluate("(unregister-hotkey! F18)")
        #expect(result == .void)
    }

    @Test func unregisterHotkeyForUnregisteredKeyDoesNotThrow() throws {
        let engine = try SchemeEngine()
        let result = try engine.evaluate("(unregister-hotkey! F18)")
        #expect(result == .void)
    }

    // MARK: - register-all-keys! / unregister-all-keys!

    @Test func registerAllKeysAcceptsHandler() throws {
        let engine = try SchemeEngine()
        let result = try engine.evaluate("(register-all-keys! (lambda (keycode mods) #t))")
        #expect(result == .void)
        // Clean up
        try engine.evaluate("(unregister-all-keys!)")
    }

    @Test func registerAllKeysAcceptsAnOptionalRecoveryThunk() throws {
        let engine = try SchemeEngine()
        // The teardown thunk modal-activate! passes alongside the handler.
        #expect(try engine.evaluate(
            "(register-all-keys! (lambda (kc m) #t) (lambda () #t))") == .void)
        // #f means "no recovery", so a caller can pass the slot through
        // unconditionally without branching.
        #expect(try engine.evaluate(
            "(register-all-keys! (lambda (kc m) #t) #f)") == .void)
        try engine.evaluate("(unregister-all-keys!)")
    }

    @Test func registerAllKeysRejectsANonProcedureRecovery() throws {
        let engine = try SchemeEngine()
        #expect(throws: (any Error).self) {
            try engine.evaluate("(register-all-keys! (lambda (kc m) #t) 42)")
        }
    }

    @Test func unregisterAllKeysWhenNoneRegistered() throws {
        let engine = try SchemeEngine()
        let result = try engine.evaluate("(unregister-all-keys!)")
        #expect(result == .void)
    }

    // MARK: - Dispatch logic (tested via KeyboardHandlerRegistry directly)

    @Test func registryDispatchesCatchAllFirst() throws {
        let registry = KeyboardHandlerRegistry()
        var catchAllCalled = false
        var hotkeyCalled = false

        registry.catchAllHandler = { _, _ in catchAllCalled = true; return true }
        registry.hotkeyHandlers[HotkeyKey(keyCode: 64, modifiers: [])] =
            HotkeyEntry(handler: { hotkeyCalled = true }, armBundleIds: [])  // F17

        let result = registry.dispatch(keyCode: 64, modifiers: [], isKeyDown: true)
        #expect(result == .suppress)
        #expect(catchAllCalled)
        #expect(!hotkeyCalled)
    }

    @Test func registryDispatchesHotkeyWhenNoCatchAll() throws {
        let registry = KeyboardHandlerRegistry()
        var hotkeyCalled = false

        registry.hotkeyHandlers[HotkeyKey(keyCode: 64, modifiers: [])] =
            HotkeyEntry(handler: { hotkeyCalled = true }, armBundleIds: [])

        let result = registry.dispatch(keyCode: 64, modifiers: [], isKeyDown: true)
        #expect(result == .suppress)
        #expect(hotkeyCalled)
    }

    @Test func registryPassesThroughWhenNoHandlers() throws {
        let registry = KeyboardHandlerRegistry()

        let result = registry.dispatch(keyCode: 42, modifiers: [], isKeyDown: true)
        #expect(result == .passThrough)
    }

    @Test func registryCatchAllReturnFalsePassesThrough() throws {
        let registry = KeyboardHandlerRegistry()
        registry.catchAllHandler = { _, _ in return false }

        let result = registry.dispatch(keyCode: 42, modifiers: [], isKeyDown: true)
        #expect(result == .passThrough)
    }

    // MARK: - Modifier-aware dispatch

    @Test func plainBindingDoesNotFireOnModifiedKey() throws {
        let registry = KeyboardHandlerRegistry()
        var fired = false
        // Bind plain F18 (no modifiers required).
        registry.hotkeyHandlers[HotkeyKey(keyCode: KeyCode.f18, modifiers: [])] =
            HotkeyEntry(handler: { fired = true }, armBundleIds: [])

        // Pressing Shift+F18 must not match the plain F18 binding.
        let result = registry.dispatch(keyCode: KeyCode.f18, modifiers: [.maskShift], isKeyDown: true)
        #expect(result == .passThrough)
        #expect(!fired)
    }

    @Test func modifierBindingFiresOnExactModifiers() throws {
        let registry = KeyboardHandlerRegistry()
        var fired = false
        registry.hotkeyHandlers[HotkeyKey(keyCode: KeyCode.f18, modifiers: [.maskShift])] =
            HotkeyEntry(handler: { fired = true }, armBundleIds: [])

        let result = registry.dispatch(keyCode: KeyCode.f18, modifiers: [.maskShift], isKeyDown: true)
        #expect(result == .suppress)
        #expect(fired)
    }

    @Test func modifierBindingDoesNotFireOnPlainKey() throws {
        let registry = KeyboardHandlerRegistry()
        var fired = false
        registry.hotkeyHandlers[HotkeyKey(keyCode: KeyCode.f18, modifiers: [.maskShift])] =
            HotkeyEntry(handler: { fired = true }, armBundleIds: [])

        let result = registry.dispatch(keyCode: KeyCode.f18, modifiers: [], isKeyDown: true)
        #expect(result == .passThrough)
        #expect(!fired)
    }

    // MARK: - Arm-when-frontmost dispatch

    @Test func armBundleIdMatchArmsAndPassesThrough() throws {
        let registry = KeyboardHandlerRegistry()
        registry.frontmostBundleId = { "com.jumpdesktop.Jump-Desktop" }
        registry.postEscapeKeystroke = {}
        var fired = false
        registry.hotkeyHandlers[HotkeyKey(keyCode: KeyCode.f18, modifiers: [])] =
            HotkeyEntry(
                handler: { fired = true },
                armBundleIds: ["com.jumpdesktop.Jump-Desktop"]
            )

        let result = registry.dispatch(keyCode: KeyCode.f18, modifiers: [], isKeyDown: true)
        #expect(result == .passThrough)
        #expect(!fired, "Handler must not fire on first trigger — only on second trigger within arm window")
        #expect(registry.armState == .armed(leaderKey: HotkeyKey(keyCode: KeyCode.f18, modifiers: [])))
    }

    @Test func armBundleIdNoMatchFiresHandlerAndSuppress() throws {
        let registry = KeyboardHandlerRegistry()
        registry.frontmostBundleId = { "com.apple.Safari" }
        var fired = false
        registry.hotkeyHandlers[HotkeyKey(keyCode: KeyCode.f18, modifiers: [])] =
            HotkeyEntry(
                handler: { fired = true },
                armBundleIds: ["com.jumpdesktop.Jump-Desktop"]
            )

        let result = registry.dispatch(keyCode: KeyCode.f18, modifiers: [], isKeyDown: true)
        #expect(result == .suppress)
        #expect(fired)
    }

    @Test func emptyArmBundleIdsAlwaysCaptures() throws {
        let registry = KeyboardHandlerRegistry()
        registry.frontmostBundleId = { "com.jumpdesktop.Jump-Desktop" }
        var fired = false
        registry.hotkeyHandlers[HotkeyKey(keyCode: KeyCode.f18, modifiers: [])] =
            HotkeyEntry(handler: { fired = true }, armBundleIds: [])

        let result = registry.dispatch(keyCode: KeyCode.f18, modifiers: [], isKeyDown: true)
        #expect(result == .suppress)
        #expect(fired)
    }

    @Test func armBundleIdWithUnknownFrontmostFiresHandlerAndSuppress() throws {
        let registry = KeyboardHandlerRegistry()
        registry.frontmostBundleId = { nil }
        var fired = false
        registry.hotkeyHandlers[HotkeyKey(keyCode: KeyCode.f18, modifiers: [])] =
            HotkeyEntry(
                handler: { fired = true },
                armBundleIds: ["com.jumpdesktop.Jump-Desktop"]
            )

        let result = registry.dispatch(keyCode: KeyCode.f18, modifiers: [], isKeyDown: true)
        #expect(result == .suppress)
        #expect(fired)
    }

    @Test func capsLockBitIsIgnoredOnDispatch() throws {
        let registry = KeyboardHandlerRegistry()
        var fired = false
        registry.hotkeyHandlers[HotkeyKey(keyCode: KeyCode.f18, modifiers: [])] =
            HotkeyEntry(handler: { fired = true }, armBundleIds: [])

        // Caps Lock is a non-primary modifier — should be masked off so a
        // plain F18 binding still matches.
        let result = registry.dispatch(keyCode: KeyCode.f18, modifiers: [.maskAlphaShift], isKeyDown: true)
        #expect(result == .suppress)
        #expect(fired)
    }

    @Test func plainAndModifierBindingsAreIndependent() throws {
        let registry = KeyboardHandlerRegistry()
        var plainFired = false
        var shiftFired = false
        registry.hotkeyHandlers[HotkeyKey(keyCode: KeyCode.f18, modifiers: [])] =
            HotkeyEntry(handler: { plainFired = true }, armBundleIds: [])
        registry.hotkeyHandlers[HotkeyKey(keyCode: KeyCode.f18, modifiers: [.maskShift])] =
            HotkeyEntry(handler: { shiftFired = true }, armBundleIds: [])

        _ = registry.dispatch(keyCode: KeyCode.f18, modifiers: [], isKeyDown: true)
        #expect(plainFired)
        #expect(!shiftFired)

        plainFired = false
        _ = registry.dispatch(keyCode: KeyCode.f18, modifiers: [.maskShift], isKeyDown: true)
        #expect(!plainFired)
        #expect(shiftFired)
    }
}
