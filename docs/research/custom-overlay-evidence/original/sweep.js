"use strict";
// Tidying up after a crashed extension host
// (docs/specs/vscode-window-parts.md, decision 3; ADR-0027).
//
// Because a socket name is never reused, a host that died leaves its socket
// file behind and nothing will ever bind that name again. So the tidy-up is a
// SWEEP at activation rather than an unlink-before-bind — the idiom that, under
// non-recurring names, would be a hijack rather than housekeeping.
//
// The test is a REFUSED CONNECT, and the word is doing work. A bound path with
// no listener behind it is the kernel's own definition of refused
// (`ECONNREFUSED`), which is exactly the crashed-host case. "Did not reply" is
// the wrong test: a wedged extension host is still listening and its own
// window's rows are still valid, so a liveness probe that waited for an answer
// would delete a live peer's socket and reintroduce from the other side the
// very failure unique names exist to prevent.
//
// The sweep lives here rather than in Modaliser because it needs a directory
// listing, which Node has and Modaliser's portable Scheme tree does not.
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
exports.realSweepDeps = realSweepDeps;
exports.sweepRefusedSockets = sweepRefusedSockets;
const fs = __importStar(require("node:fs"));
const net = __importStar(require("node:net"));
const path = __importStar(require("node:path"));
const paths_1 = require("./paths");
function realSweepDeps(log) {
    return {
        readdir: (dir) => {
            try {
                return fs.readdirSync(dir);
            }
            catch {
                return [];
            }
        },
        connectRefused: (socketPath) => new Promise((resolve) => {
            const socket = net.connect(socketPath);
            const settle = (refused) => {
                socket.removeAllListeners();
                socket.destroy();
                resolve(refused);
            };
            socket.once("connect", () => settle(false));
            socket.once("error", (error) => {
                // ECONNREFUSED: bound, nothing listening — a dead host's leftover.
                // ENOENT: already gone, so there is nothing to remove either.
                // Anything else (EACCES, EMFILE, …) says something about US rather
                // than about the peer, and must not cost another window its socket.
                settle(error.code === "ECONNREFUSED");
            });
        }),
        unlink: (socketPath) => fs.unlinkSync(socketPath),
        log,
    };
}
/** Remove every socket in DIR whose connect is refused, except SELF. Returns
 *  the paths removed, so a test asserts the decision rather than the
 *  filesystem. */
async function sweepRefusedSockets(dir, self, deps) {
    const removed = [];
    for (const name of deps.readdir(dir)) {
        if (name === paths_1.POINTER_NAME || !name.endsWith(paths_1.SOCKET_SUFFIX)) {
            continue;
        }
        const candidate = path.join(dir, name);
        if (candidate === self) {
            continue;
        }
        if (!(await deps.connectRefused(candidate))) {
            continue;
        }
        try {
            deps.unlink(candidate);
            removed.push(candidate);
            deps.log(`swept a refused socket: ${candidate}`);
        }
        catch (error) {
            deps.log(`could not sweep ${candidate}: ${String(error)}`);
        }
    }
    return removed;
}
//# sourceMappingURL=sweep.js.map