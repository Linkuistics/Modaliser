"use strict";
// The socket itself: connect-per-request, one line each way
// (ADR-0020, reused unchanged; docs/specs/vscode-window-parts.md, decision 2).
//
// Modaliser's `unix-socket-request` / `unix-socket-send` own the newline
// framing on their side and expect the same here: one request line in, at most
// one reply line out, then close. There is no pool, no keep-alive and no id
// correlation to track — one request per connection is trivially one-to-one.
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
exports.createServer = createServer;
const net = __importStar(require("node:net"));
const dispatch_1 = require("./dispatch");
/** A connection that has said nothing for this long is abandoned. Modaliser's
 *  own read gives up at 200 ms, so anything still open here is not a caller
 *  waiting for an answer. */
const CONNECTION_IDLE_MS = 5000;
/** The most a single request line may be. A request is `{"id","method",
 *  "params":{"token":N}}` — tens of bytes — so this is four orders of
 *  magnitude of headroom, and it exists so a peer that never sends a newline
 *  cannot grow this buffer without bound. */
const MAX_REQUEST_BYTES = 64 * 1024;
function createServer(env, registry) {
    const server = net.createServer((socket) => {
        let buffer = "";
        let handled = false;
        socket.setEncoding("utf8");
        socket.setTimeout(CONNECTION_IDLE_MS, () => socket.destroy());
        // A caller that abandoned its reply has already closed its end, so a
        // write can land on a closed pipe. That is the normal notification path,
        // not a fault.
        socket.on("error", (error) => env.log(`connection error: ${String(error)}`));
        socket.on("data", (chunk) => {
            if (handled) {
                return;
            }
            buffer += chunk;
            if (buffer.length > MAX_REQUEST_BYTES) {
                env.log("request exceeded the maximum line length; dropping it");
                socket.destroy();
                return;
            }
            const newline = buffer.indexOf("\n");
            if (newline < 0) {
                return;
            }
            handled = true;
            // Anything after the first line is discarded: one message per
            // connection is the model.
            const line = buffer.slice(0, newline);
            if (env.nativeExperiment?.(line, socket)) return;
            void (0, dispatch_1.dispatch)(env, registry, line).then((reply) => {
                if (reply !== null && !socket.destroyed) {
                    socket.end(`${reply}\n`);
                }
                else {
                    socket.end();
                }
            }, (error) => {
                // `dispatch` is written not to reject; this is the belt on top of
                // the braces, because an unhandled rejection in the extension host
                // is a report the human has to go looking for.
                env.log(`dispatch rejected: ${String(error)}`);
                socket.end();
            });
        });
    });
    server.on("error", (error) => env.log(`socket server error: ${String(error)}`));
    return server;
}
//# sourceMappingURL=server.js.map