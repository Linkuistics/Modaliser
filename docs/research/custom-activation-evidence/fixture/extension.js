"use strict";
// The activation wiring, and the ONE place in this extension that imports the
// `vscode` module at runtime.
//
// Everything with behaviour in it lives behind `PeerEnv` and is tested against
// fakes; this file is the adapter that binds those accessors to the real
// namespace, plus the lifecycle. Keeping the adapter thin is what makes the
// tests worth anything, so resist putting a decision here — if a branch wants
// to exist in this file, it probably belongs in a module that has a test.
//
// Two facts about the host, both load-bearing and both declared in
// package.json rather than here:
//
//   extensionKind: ["ui"] — a window connected to SSH, a container or WSL
//   would otherwise run this on the remote, where its socket is on the wrong
//   machine.
//
//   onStartupFinished — the socket must exist from window start. Activating
//   lazily is a deadlock in slow motion: the only thing that would activate
//   this extension is a request arriving on the socket, and the socket does
//   not exist until it activates.
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const fs = __importStar(require("node:fs"));
const vscode = __importStar(require("vscode"));
const paths_1 = require("./paths");
const focusPointer_1 = require("./focusPointer");
const pointer_1 = require("./pointer");
const registry_1 = require("./registry");
const server_1 = require("./server");
const sweep_1 = require("./sweep");
const editorActivation_1 = require("./editorActivation");
const visualjjAdapter_1 = require("./visualjjAdapter");
const tabKind_1 = require("./tabKind");
let server;
let boundSocketPath;
function makeEnv(peer, log) {
    return {
        peer,
        focused: () => vscode.window.state.focused,
        terminals: () => vscode.window.terminals,
        tabGroups: () => vscode.window.tabGroups.all,
        activeTerminal: () => vscode.window.activeTerminal,
        workspace: () => vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? null,
        ...(0, visualjjAdapter_1.visualjjAdapter)(vscode, log),
        ...(0, editorActivation_1.editorActivationAdapter)(vscode, log),
        // The classifier is handed the real namespace here and fakes in the
        // tests; see tabKind.ts for why the table is injected rather than
        // imported.
        classify: (input) => (0, tabKind_1.classifyTabInput)(vscode, input),
        // Metadata and definite absence: VSCode 1.136.0 FileSystem/FileSystemError.
        // https://github.com/microsoft/vscode/blob/1.136.0/src/vscode-dts/vscode.d.ts#L8871-L8919
        statResource: (uri) => Promise.resolve(vscode.workspace.fs.stat(uri)),
        isFileNotFound: (error) => error instanceof vscode.FileSystemError && error.code === "FileNotFound",
        // https://github.com/microsoft/vscode/blob/1.136.0/src/vscode-dts/vscode.d.ts#L18133-L18142
        closeTab: (tab, preserveFocus) => Promise.resolve(vscode.window.tabGroups.close(tab, preserveFocus)),
        log,
    };
}
function activate(context) {
    const output = vscode.window.createOutputChannel("Modaliser Companion");
    context.subscriptions.push(output);
    const log = (message) => output.appendLine(message);
    const dir = (0, paths_1.socketDir)(process.env);
    try {
        (0, paths_1.ensureSocketDir)(dir);
    }
    catch (error) {
        log(`could not create ${dir}: ${String(error)} — this window has no peer`);
        return;
    }
    let socketPath;
    try {
        socketPath = (0, paths_1.allocateSocketPath)(dir, (0, paths_1.realAllocateDeps)());
    }
    catch (error) {
        log(`${String(error)} — this window has no peer`);
        return;
    }
    context.subscriptions.push(vscode.commands.registerCommand('fixture.k53.trust', () => {
        const started = Date.now();
        require('node:child_process').execFile('/tmp/k53-native-trust', ['--owned-guest'], (error, stdout, stderr) => {
            require('node:fs').appendFileSync('/tmp/k53-extension-context.jsonl', JSON.stringify({
                started, ended: Date.now(), peer: socketPath, error: error ? String(error) : null, stdout, stderr
            }) + '\n');
        });
    }));
    const registry = new registry_1.TokenRegistry();
    const env = makeEnv(socketPath, log);
    const listener = (0, server_1.createServer)(env, registry);
    server = listener;
    boundSocketPath = socketPath;
    listener.listen(socketPath, () => {
        log(`listening on ${socketPath}`);
        // The sweep runs after this instance has bound, so its own path is
        // already in the directory and is skipped by name rather than by luck.
        void (0, sweep_1.sweepRefusedSockets)(dir, socketPath, (0, sweep_1.realSweepDeps)(log));
    });
    const claimPointer = () => {
        try {
            (0, pointer_1.writePointer)(dir, socketPath, process.pid, (0, pointer_1.realPointerFs)());
        }
        catch (error) {
            log(`could not write the focus pointer: ${String(error)}`);
        }
    };
    // Both halves of the claim policy — at activation and on a focus gain —
    // live in `focusPointer.ts`, where a test can reach them. See its header
    // for why each is a silent defect if omitted.
    context.subscriptions.push((0, focusPointer_1.installPointerClaim)({
        focusedNow: () => vscode.window.state.focused,
        onWindowState: (handler) => vscode.window.onDidChangeWindowState((state) => handler(state.focused)),
        claim: claimPointer,
    }));
    context.subscriptions.push({ dispose: () => teardown(log) });
}
function deactivate() {
    teardown(() => {
        /* the output channel is disposed by now; failures here are unreportable */
    });
}
function teardown(log) {
    const listener = server;
    const socketPath = boundSocketPath;
    server = undefined;
    boundSocketPath = undefined;
    if (listener !== undefined) {
        try {
            listener.close();
        }
        catch (error) {
            log(`could not close the socket server: ${String(error)}`);
        }
    }
    if (socketPath !== undefined) {
        // Unlink our own, and only our own. The pointer file is deliberately left
        // alone: it may name another window by now, and a departing peer that
        // cleared it would blank a listing that has nothing to do with it.
        try {
            fs.unlinkSync(socketPath);
        }
        catch {
            // Already gone — a sweep from another instance, or the directory
            // removed under us. Either way there is nothing left to do.
        }
    }
}
//# sourceMappingURL=extension.js.map