"use strict";
// Token-only dispatch. Editor activation checks the saved position/name;
// conditional cleanup separately checks the exact original Tab across its await.
Object.defineProperty(exports, "__esModule", { value: true });
exports.focusTerminal = focusTerminal;
exports.closeEditorIfMissing = closeEditorIfMissing;
exports.focusEditor = focusEditor;
const tabKind_1 = require("./tabKind");
function refuse(env, method, token, why) {
    env.log(`${method} token=${String(token)} refused: ${why}`);
}
function focusTerminal(env, registry, token) {
    if (!env.focused()) {
        refuse(env, "focus-terminal", token, "this window is not focused");
        return;
    }
    const resolved = registry.lookup(token, "terminal");
    if (resolved === undefined) {
        refuse(env, "focus-terminal", token, "no terminal of this window has that token");
        return;
    }
    const live = env.terminals().find((t) => t === resolved);
    if (live === undefined) {
        refuse(env, "focus-terminal", token, "that terminal is no longer open");
        return;
    }
    live.show(false);
}
/** The live `Tab` identical to RESOLVED, or undefined if the window no longer
 *  holds it. Identity, not equality: a value-shaped match would accept a
 *  different tab on the same resource. */
function liveTab(groups, resolved) {
    for (const group of groups) {
        for (const tab of group.tabs) {
            if (tab === resolved) {
                return tab;
            }
        }
    }
    return undefined;
}
/** Conditional editor mechanics only; the caller chooses which files qualify.
 * The check uses the actual URI, never a label or a reconstructed file path. */
async function closeEditorIfMissing(env, registry, token) {
    const method = "close-editor-if-missing";
    const resolved = registry.lookup(token, "editor");
    const tab = resolved === undefined ? undefined : liveTab(env.tabGroups(), resolved);
    if (!env.focused() || tab === undefined || tab.isDirty) {
        refuse(env, method, token, "unfocused window, stale/wrong-kind token, or dirty tab");
        return;
    }
    const input = tab.input;
    const kind = env.classify(input);
    const uri = (0, tabKind_1.tabUri)(input);
    if ((kind !== "text" && kind !== "custom") ||
        typeof uri !== "object" || uri === null ||
        !("scheme" in uri) || uri.scheme !== "file") {
        refuse(env, method, token, "not a local file text/custom tab");
        return;
    }
    try {
        await env.statResource(uri);
        refuse(env, method, token, "resource still exists");
        return;
    }
    catch (error) {
        if (!env.isFileNotFound(error)) {
            refuse(env, method, token, `resource absence is uncertain: ${String(error)}`);
            return;
        }
    }
    // No await between the live checks and handing the actual tab to the host.
    // The host still owns its ordinary dirty-close confirmation across the RPC.
    if (!env.focused() || liveTab(env.tabGroups(), tab) !== tab ||
        tab.isDirty || tab.input !== input || (0, tabKind_1.tabUri)(tab.input) !== uri) {
        refuse(env, method, token, "window or tab changed during metadata lookup");
        return;
    }
    if (!await env.closeTab(tab, true)) {
        refuse(env, method, token, "host declined to close the tab");
    }
}
async function focusEditor(env, registry, token) {
    if (!env.focused()) {
        refuse(env, "focus-editor", token, "this window is not focused");
        return;
    }
    const selector = registry.editorSelector(token);
    if (selector === undefined) {
        refuse(env, "focus-editor", token, "no editor selector of this window has that token");
        return;
    }
    await env.activateEditor(selector);
}
//# sourceMappingURL=actions.js.map