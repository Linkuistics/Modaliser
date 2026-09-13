"use strict";
// The last-focused pointer file (docs/specs/vscode-window-parts.md,
// decision 3; ADR-0027).
//
// One small piece of shared mutable state, written by whichever window last
// took focus and outliving the process that wrote it. Modaliser consults it to
// START a read and never consults it again — every action goes to the `peer`
// path the reply itself carried — so a pointer that moves between the read and
// the press cannot redirect an action.
//
// WRITTEN ATOMICALLY, because a reader is a plain `read-file-text` with no
// locking: write a sibling temp file, then rename over the target. `rename`
// within one directory is atomic, so a concurrent reader sees either the old
// path or the new one and never a truncated one.
//
// AND WRITTEN AT ACTIVATION TOO, not only from the event.
// `onDidChangeWindowState` is declared to fire when the state CHANGES, so a
// window that is already focused when `onStartupFinished` runs has nothing to
// change and a subscription-only design never writes a pointer for it. That is
// not an edge case — it is the ordinary single-window case, every window after
// an extension-host restart, and the first run after installing — and its
// symptom is two empty panels until the human clicks away and back, with no
// error anywhere. `extension.ts` does both halves; this module does the write.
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
exports.realPointerFs = realPointerFs;
exports.writePointer = writePointer;
const fs = __importStar(require("node:fs"));
const paths_1 = require("./paths");
function realPointerFs() {
    return {
        writeFileSync: (file, data, options) => fs.writeFileSync(file, data, options),
        renameSync: (from, to) => fs.renameSync(from, to),
        unlinkSync: (file) => fs.unlinkSync(file),
    };
}
/** Replace the pointer in DIR with SOCKETPATH. The temp name carries the pid
 *  so two windows racing to claim focus cannot collide on it. */
function writePointer(dir, socketPath, pid, io) {
    const target = (0, paths_1.pointerPath)(dir);
    const temp = `${target}.${pid}.tmp`;
    try {
        io.writeFileSync(temp, `${socketPath}\n`, { mode: 0o600 });
        io.renameSync(temp, target);
    }
    catch (error) {
        try {
            io.unlinkSync(temp);
        }
        catch {
            // The temp file may never have been created; nothing to clean up.
        }
        throw error;
    }
}
//# sourceMappingURL=pointer.js.map