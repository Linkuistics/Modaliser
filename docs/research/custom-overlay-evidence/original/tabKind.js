"use strict";
// Runtime constructors are injected, so classification is testable without
// importing vscode. Activation itself is independent of input kind.
Object.defineProperty(exports, "__esModule", { value: true });
exports.classifyTabInput = classifyTabInput;
exports.tabPath = tabPath;
exports.tabUri = tabUri;
/** Constructor name → kind. The classes are unrelated, so the order this is
 *  walked in cannot change an answer. */
const KIND_OF_CONSTRUCTOR = [
    ["TabInputText", "text"],
    ["TabInputNotebook", "notebook"],
    ["TabInputCustom", "custom"],
    ["TabInputWebview", "webview"],
    ["TabInputTextDiff", "text-diff"],
    ["TabInputNotebookDiff", "notebook-diff"],
    ["TabInputTerminal", "terminal"],
];
function classifyTabInput(ctors, input) {
    for (const [name, kind] of KIND_OF_CONSTRUCTOR) {
        const ctor = ctors[name];
        if (typeof ctor === "function" && input instanceof ctor) {
            return kind;
        }
    }
    return "unknown";
}
/** The tab's single resource path, or null. The diff kinds carry `original`
 *  and `modified` and no single `uri` at all; a webview carries no resource of
 *  any kind. */
function tabPath(kind, input) {
    switch (kind) {
        case "text":
        case "notebook":
        case "custom": {
            const uri = input?.uri;
            return typeof uri?.fsPath === "string" ? uri.fsPath : null;
        }
        default:
            return null;
    }
}
/** The resource used for conditional missing-file cleanup. */
function tabUri(input) {
    return input?.uri;
}
//# sourceMappingURL=tabKind.js.map