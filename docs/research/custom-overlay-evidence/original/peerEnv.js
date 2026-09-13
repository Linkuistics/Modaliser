"use strict";
// The whole of the VSCode API this extension reads, as one injected
// interface.
//
// Nothing under `src/` outside `extension.ts` imports the `vscode` module at
// runtime, and this interface is why: the peer's behaviour is written against
// these accessors, `extension.ts` binds them to the real namespace, and the
// tests bind them to fakes. That makes "the extension is tested against fakes
// of the two API surfaces it reads" a structural fact rather than a
// discipline — there is no path by which a test could reach a live editor,
// for the same reason and in the same shape as the `#f`-by-default parameters
// keep `swift test` off a live socket (ADR-0023).
//
// The accessors are FUNCTIONS, not fields, and that is load-bearing for the
// live-read rule: `terminals()` and `tabGroups()` are called again at act
// time, so an action can never be built from a snapshot taken when the rows
// were drawn.
Object.defineProperty(exports, "__esModule", { value: true });
//# sourceMappingURL=peerEnv.js.map