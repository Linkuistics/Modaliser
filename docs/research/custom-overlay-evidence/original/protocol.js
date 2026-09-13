"use strict";
// The wire contract between this extension and Modaliser
// (docs/specs/vscode-window-parts.md, decision 2).
//
// Newline-delimited JSON over a Unix-domain stream socket, one message per
// connection — the envelope ADR-0020 established for herdr, reused unchanged
// because Modaliser's JSON handling is already shaped for it.
//
// Five methods and no more. `parts` is a query and is answered; the four action
// methods are NOTIFICATIONS and are answered with nothing at all — not an
// `{"ok": …}`, not an error envelope (ADR-0014: no caller consumes an
// acknowledgement, so waiting for one spends the eval thread's time, and the
// keyboard tap's, on a value that is discarded).
//
// Only fixed internal view commands are available; no caller selects one. The set is
// enumerated and accepted in ADR-0026; growing it needs a reason recorded
// there, because a `commands.executeCommand` passthrough is one line and would
// turn this into a remote control for the workbench.
Object.defineProperty(exports, "__esModule", { value: true });
exports.NOTIFICATION_METHODS = exports.METHOD_FOCUS_VISUALJJ = exports.METHOD_CLOSE_EDITOR_IF_MISSING = exports.METHOD_FOCUS_EDITOR = exports.METHOD_FOCUS_TERMINAL = exports.METHOD_PARTS = exports.PROTOCOL_VERSION = void 0;
/** Bumped when a field changes meaning. Modaliser refuses a reply whose
 *  `protocol` is not the version it understands, because the two halves are
 *  installed separately and can skew (ADR-0026). */
exports.PROTOCOL_VERSION = 1;
exports.METHOD_PARTS = "parts";
exports.METHOD_FOCUS_TERMINAL = "focus-terminal";
exports.METHOD_FOCUS_EDITOR = "focus-editor";
exports.METHOD_CLOSE_EDITOR_IF_MISSING = "close-editor-if-missing";
exports.METHOD_FOCUS_VISUALJJ = "focus-visualjj";
/** The methods that answer nothing. */
exports.NOTIFICATION_METHODS = new Set([
    exports.METHOD_FOCUS_TERMINAL,
    exports.METHOD_FOCUS_EDITOR,
    exports.METHOD_CLOSE_EDITOR_IF_MISSING,
    exports.METHOD_FOCUS_VISUALJJ,
]);
//# sourceMappingURL=protocol.js.map