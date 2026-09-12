# custom-native-executor-lifecycle-k60

## Goal
Repair the native transaction's executor-loss recovery and coordinator release
contract before the actual-overlay experiment, keeping companion pending work
owned until settlement and admitting no successor while old native work can act.

## Context
Consume `docs/specs/vscode-native-editor-transaction.md`, its review-prerequisites
section, the ownership model's exclusions, k59's triage and review commit
`63c1a629` (review handle `custom-native-transaction-contract-k58`). k59 repaired
phase/expiry documentation but deliberately did not redesign the owner structure.
The source seams are `editorActivation.ts` (one active/latest waiting, pending
commands awaited), `server.ts` (one line and 5 s idle timeout), the Scheme VSCode
operation, `UnixSocketLibrary.swift`, `AccessibilityLibrary.swift` and the shell
callback pattern. Graph startup was unavailable; re-establish or use source.

## Done when
- Specify an executable recovery rule for a surviving companion whose executor
  dies, including identity reuse, crash/relaunch, alive-but-disconnected behavior,
  pending native calls and already-issued effects. Establish what constitutes
  quiescence; neither a socket loss nor a new process identity proves it. Do not
  assume a helper shares the executor's lifetime. If source cannot establish a
  required fact, externalize the bounded evidence question rather than invent it.
- Separate global native admission from per-peer command draining and receipt
  replay. Remove the global dependence on lost `done` only with an argument or
  model covering old local commands, another peer, window close/extension-host
  restart, stale callbacks and receipt eviction. An inadmissible request must not
  silently cancel an unrelated peer's selection. Define bounded bookkeeping and
  how a later explicit selection makes progress after a lost acknowledgement.
- Name the Scheme-owned coordinator/dialog state and the minimum host-installed,
  inert-by-default outward contracts. Address asynchronous framed delivery,
  cancellation observed during native work, final resolve/compare/set without
  an intervening await, callback re-entry and actual call settlement. Ordinary
  callers still choose only peer/token; no generic PID/AX/rectangle dispatch.
- Own Electron accessibility preparation explicitly: actor, phase, target
  application checks before the marker can be observed, persistent process-wide
  effect, cancellation, pending-call retention and finite initiation budget.
  An `AXManualAccessibility` write is not read-only inspection. Preserve the
  established Modaliser execution context; add no Code permission requirement.
- Rework the spec and parent cross-references in place. Reconcile phase rules,
  expiry, recovery replies and all model-scope statements with the final owner
  contract. Extend and verify an abstraction for the ownership changes it claims
  to cover; provide deterministic interruption traces and falsification controls.
- Cut a `review-design` step for this producer with `leaf-insert` at k57, so
  review runs before k57 consumes the changed contract. Put the above lifecycle
  and effect-boundary doubts in its body.
  Do not spend an in-session reviewer beside that scheduled review route.

## Notes
This is a design repair, not the runtime bridge or implementation planning.
Do not run the user's GUI, restart their processes, install bytes, adopt a wire
method or waive custom-editor acceptance. k57 retains the owned-VM automatic
keyboard-delivery matrix, native compatibility and measured budget tuning.
