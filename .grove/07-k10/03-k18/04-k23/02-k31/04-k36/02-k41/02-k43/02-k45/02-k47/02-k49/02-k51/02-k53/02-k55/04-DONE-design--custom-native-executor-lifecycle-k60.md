# custom-native-executor-lifecycle-k60

## Goal
Repair the native transaction's executor-loss recovery and coordinator release
contract before the actual-overlay experiment, keeping companion pending work
owned until settlement and admitting no successor while old native work can act.

## Context
Consume `docs/research/rejected-native-editor-transaction.md`, its review-prerequisites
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

## Decisions (running log)

- The working copy begins empty at k59. Graph startup reports an incompatible
  active generation; project, generation and coverage cannot be established.
  Use bounded source reads without stopping another session. The required
  producer review will run as a leaf before k57; spend no in-session reviewer.
- Separate native-call settlement, companion-command draining and receipt
  acknowledgement. Extend the executable ownership abstraction deliberately;
  no model result will stand for an OS process-death or late-effect guarantee.
  Preserve k57's runtime acceptance and the existing unshipped boundary.
- Keep native execution in-process in Modaliser, under a host-held exclusive
  executor lease and a durable outstanding/terminal record. A replacement
  executor recovers the old tuple rather than assigning it its own identity.
  Release global native admission after durable native retirement, independently
  of remote `done`; retain replay and command draining per peer. Reject another
  peer locally while the native slot is occupied, before its activation enqueue.
- Process exit prevents future in-process initiation but does not establish
  completion of already-issued AX effects. The SDK's `AXUIElement.h` setter
  contract reports messaging failure without a target-side drain guarantee;
  the public messaging-timeout documentation specifies timeout configuration,
  not cancellation. Recover an unarmed predecessor or replay a durable terminal
  record; retain an armed, uncertified predecessor. Externalize the exact
  platform-quiescence question before k57, as this leaf explicitly permits.
  This is an unresolved adoption prerequisite, not an accepted permanent wedge.
- Native preparation belongs after the image offer, before route inspection:
  validate the captured frontmost supported Code application, then make at most
  one owned `AXManualAccessibility = true` attempt. It is a persistent
  process-wide effect with the same cancellation, journal and settlement rules
  as focus. Do not reset it on cancellation or copy the shell-helper lifecycle.
- The runtime dependency has three closed host contracts (lifetime/record,
  framed dialog and image-native operation) under one portable Scheme seam.
  Scheme owns coordinator/dialog policy; Swift owns native references, actual
  call joins, the issue/cancel fence and callback reentry. Keep ordinary callers
  at peer/token. Comparison with a monolithic native runner and independent
  query phases belongs in the current spec, not a new ADR for unshipped code.
- The added lifecycle model covers two symbolic peers, bounded generations and
  requests, native reservation across restart, per-peer draining, preparation,
  expiry and receipt capacity. It separates client return from a possibly
  outstanding effect. Completion/certification remain external facts; workbench
  command confinement and OS/disk/lifetime behavior are not proved by the model.
- The broad sampler reaches no native write because early disruptive steps
  dominate. Keep it, and add a strict subset that enables disruptions only after
  reaching a write, alongside the existing steady subset and deterministic
  traces. Do not credit the broad green result as write-path coverage.
- Self-check found the abstraction incorrectly let the companion consult the
  executor's private retirement bit before offer. A deterministic late-offer
  trace failed, then passed after removing that consultation from companion
  initiation guards. The executor's own fence still refuses the late offer;
  add a mutation restoring the faulty assumption so this ordering stays live.
- Verified with Quint 0.32.0: 30 lifecycle traces and 14 deliberate mutations
  pass their expected outcomes; 10,000 broad, 1,000 steady and 1,000 interruption
  samples find no invariant violation. The broad run reaches no writes;
  steady reaches 897 focus witnesses, interruption reaches 89 uncertain returns
  and 667 late effects but no focus writes. Deterministic preparation/focus
  interruption traces cover both write kinds. The unchanged worker verifier
  also passes all 22 traces, eight mutations and its two sampled transition sets.
  Both verifiers confirm unchanged subject digests and enumerate per-item results.
- Cut the required `custom-native-executor-lifecycle-k61` review with
  `leaf-insert` at k57, then the bounded `custom-native-effect-quiescence-k62`
  and `custom-native-command-confinement-k63` evidence designs before k57.
  These close named platform premises the model cannot establish; no
  implementation leaves or runtime adoption are created. Reconcile the k55
  brief, k57 context, parent spec and glossary with that boundary.
- Final self-check clarifies the accepted but unattached same-peer waiter,
  replay-capacity reservation before sends, and pre-offer application capture
  from host metadata rather than an AX query. Native retirement distinguishes
  the absence of a live client call from completion of its possible target
  effect, including exact executor exit. The model's bounded peer generations
  are stated accurately; complete phase and queue composition remain excluded.
- Final validation checks all 37 local Markdown links and their anchors across
  the four durable documents; a deliberately missing target is rejected.
  Both verifier reports still match the current model/test/verifier source
  digests: 52 deterministic traces, 22 mutation controls and 23,000 samples in
  total. The diff contains only design documents, model checks and Grove state.
- Retirement leaves k61, k62, k63 and k57 live under k55, so no node closes and
  no parent-chain cascade is due. The candidate remains unshipped and within
  the existing host-installed-reach doctrine; no ADR rewrite is earned.
