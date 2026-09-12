# Editor focus ownership checks

These executable abstractions accompany the
[native transaction design](../vscode-native-editor-transaction.md).
They check different parts of its contract; they are not a composed proof of
the complete protocol, an implementation of its wire surface, or native focus
acceptance.

Run from the repository root with Quint 0.32.0 and Node:

```sh
node docs/specs/models/verify-editor-focus.mjs
node docs/specs/models/verify-editor-executor.mjs
```

Each verifier typechecks its model, enumerates and checks every named
deterministic test, samples the complete and focused transition sets, and
rejects deliberate mutations in private temporary copies. A mutation must
typecheck and fail its named behavioral test; parse errors are not credited.
Each run compares SHA-256 digests of its two Quint files and its own source
before/after, then emits identities, every test result, per-witness counts and
each rejected mutation. No socket, GUI or VSCode import is used.

## Per-peer activation worker

[editorFocusOwnership.qnt](editorFocusOwnership.qnt) retains the original
one-active/latest-waiting abstraction. Three symbolic requests bound this
instance; real request identities must not recycle. Navigation and native work
have separate pending intervals. Offering reserves the companion worker before
delivery is known; a terminal receipt may be lost, replayed or supplied with
another peer/executor/request identity. Cancellation observed by the companion
and executor are separate facts.

It checks ownership of navigation/external work, non-overlap inside that worker,
at most one setter per request, and no setter after cancellation observed by
the executor. The cancellation invariant follows from the issuance guard; its
mutation and `cannotSetAfterLocalCancelTest` give that guard falsification
coverage. The intentional remote-cancellation race remains reachable.

This model assumes truthful external retirement. It does not model initial
attachment, global admission, crash recovery, accessibility preparation,
recovery reply vocabulary, framing or expiry. Its `nativeChecks` observation
never recovers after invalidation in this instance. Public revalidation's guard
consults `nativeCancelled`, though a permit can still be produced after that
bit changes during the revalidation await. There is no separate frame-delivery
event or dedicated one-offer control in this worker model. The lifecycle
abstraction below covers additional ownership questions; it does not make
these exclusions disappear.

The retained [worker report](editor-focus-verification.json) records the tool
version, input hashes, named tests, samples and mutation results.

All 22 named worker traces pass and all eight mutations are rejected.
Seed `0x56`, TypeScript backend, at most 60 steps per sample:

| Witness | `step`, 10,000 samples | `steadyStep`, 1,000 samples |
|---|---:|---:|
| Offer | 10 | 1,000 |
| Public revalidation pending | 1 | 911 |
| Permit | 1 | 897 |
| Setter issued | 0 | 897 |
| Cancellation with native work pending | 8 | 71 |
| Lost receipt | 5 | 0 |
| Receipt accepted | 10 | 897 |
| Owner retired | 2,457 | 910 |

The broad run supplies no setter-path evidence. The steady set is a strict
subset of the same actions, omitting disruptive environment steps. Deterministic
traces cover the interruption/lost-receipt paths it omits.

## Executor lifecycle extension

[editorExecutorLifecycle.qnt](editorExecutorLifecycle.qnt) adds the native
reservation and per-peer drain/replay separation. It uses two symbolic peers,
up to three generations per peer, four distinct requests, up to three executor
lifetimes and two recovery slots. These are exploration bounds, not proposed
production capacities. The design's recovery capacity is 16 slots.

The model groups abstract ownership state in one record rather than implementing
two distributed protocol machines. Its delivery actions represent observable
events, not a real transport. It deliberately uses plain Quint: the small
ownership abstraction does not benefit from a wire-framework implementation.

A job retains its original peer/generation/executor/request through recovery.
The durable native reservation survives executor crash; only the live slot is
lost and restored on restart. All native execution is assumed in-process:
there is no independently surviving helper. Already-issued effects are a
separate debt that may outlive both a client return and process exit.

`nativeCompleted` represents a **proven** completion. `returnUncertain`
instead records a client return while retaining its armed write and possible
effect. `lateEffect` may apply that effect without notifying an owner.
`certifyQuiescence` is a truthful external completion witness, deliberately
distinct from those events. Its implementation is a platform prerequisite;
the model does not derive it from an AX return code, process exit, socket loss
or elapsed time. An armed-before-issue crash is conservative too.
`certifyQuiescence` requires
no pending call and no effect debt. It cannot express a barrier that cancels
an undelivered effect: only completion or `lateEffect` clears that debt today.
If platform evidence yields such a barrier, add its transition and contest
`truthfulReceipts` and `ownsPossibleNative` before crediting the model for it.
The live armed-but-never-issued cancellation disposition likewise remains
conditional on certification here, not an implemented live witness.

| Contract | Check surface |
|---|---|
| Retain possible native work across crash/restart | `ownsPossibleNative`, `liveSlotRestored`; preparation and focus interruption traces |
| Durable terminal receipt before native admission release | `truthfulReceipts`, `nativeReleaseRetainsReceiptTest` |
| Lost `done` does not block another peer | `lostDoneDoesNotBlockOtherPeerTest` |
| Peer command drain is independent and cannot be skipped | `localCommandDrainIsSeparateTest`, `cannotDrainPendingCommandTest` |
| Busy does not cancel another peer's selection | `busyDoesNotCancelUnrelatedSelectionTest` |
| Correct old tuple on recovery; stale/foreign replies do not alter a successor | recovery, foreign-receipt, old-callback and evicted-history traces |
| Preparation and focus stop after locally observed cancellation | `noWriteAfterObservedCancel`, pending preparation, late-permit and cancellation traces |
| Bounded recovery storage without live-record eviction | `boundedRecords`, capacity and eviction traces |
| At most one focus attempt | `oneFocusPerRequest`; repeated focus is refused |
| A late offer may escape after private native retirement | `lateOfferAfterEarlyNativeRetirementTest`; the companion cannot read private executor state |

Native retirement writes the receipt and clears admission in one abstract
transition; production must implement the ordered durable writes.
Receipt acceptance does not drain a pending companion command. Replacing a
peer generation invalidates callbacks' destinations but retains old command
records and native obligations. It is **positive lifetime replacement**, not
EOF or a missing socket.

The model assumes commands remain directed to their original workbench/window.
It checks that an old completion only updates its old record; it does not prove
the physical confinement of a command already dispatched when an extension host
restarts in a surviving window. That premise is part of the platform evidence
work, not an accepted result of the green run.

The cancellation invariant follows directly from `canIssue`/`liveNative`'s
cancellation guard; the `ignore-observed-cancel` mutation contests that guard,
not an independent cancellation channel. `liveDisconnectedExecutorCannotBeReplacedTest`
illustrates the `restart` alive guard, which also refuses without disconnect;
there is no mutation removing that guard, so this is not a falsification control
for alive-but-disconnected recovery. Real lifetime/lease tests remain required.
Receipt loss in this lifecycle abstraction is absent delivery, not a loss event.

### Verified run and sampling limits

The retained [lifecycle report](editor-executor-verification.json) records the
corresponding lifecycle run independently. Matching witness counts across models
are not evidence of a shared run; compare their subjects, seeds and named results.

All 30 named lifecycle traces pass and all 14 mutations are rejected.
Seed `0x60`, TypeScript backend, at most 100 steps per sample:

| Witness | `step`, 10,000 | `steadyStep`, 1,000 | `interruptionStep`, 1,000 |
|---|---:|---:|---:|
| Admission | 9,637 | 1,000 | 1,000 |
| Preparation issued | 0 | 986 | 987 |
| Focus issued | 0 | 897 | 0 |
| Uncertain client return | 0 | 0 | 89 |
| Late effect | 0 | 0 | 667 |
| Recovery | 2,194 | 0 | 375 |
| Another peer admitted before acknowledgement | 1,058 | 389 | 174 |
| Native retirement | 2,546 | 792 | 448 |

No invariant violation was sampled. The broad set reaches **no native write**:
early cancellation, peer replacement and repeated crashes dominate its paths.
The verifier first rejected an attempt to credit preparation coverage from that
run. The steady subset reaches preparation and focus. The interruption subset
enables disruption only after a write was reached; every transition is still a
transition of the broad set. It reaches uncertain returns, late effects and
recovery, but no focus write at this seed. Deterministic traces separately reach
both preparation and focus pending across executor death and the uncertain
focus-return path. Zero witness counts are not proof of unreachability.

The model also initially prevented late offers by consulting the executor's
private retirement bit in companion guards. The new deterministic trace failed,
then passed when that impossible knowledge was removed. A mutation restores
that restriction and must fail the trace. Native fencing still prevents an old
offer from causing an action.

The other mutations make admission wait for all acknowledgements, cancel an
unrelated selection on busy, forget the restart reservation, treat death/timeout
as effect settlement, bypass quiescence or cancellation, accept another
executor's receipt, evict a live record, remove the storage bound, reuse a
pre-issue certificate, repeat an offer, or release without storing a receipt.
Each is checked against its named discriminator. These are controls for those
mechanisms, not exhaustive mutation coverage or proof that every invariant is
independent.

## What remains outside both models

- Actual OS process-lifetime observation, exclusive-lease implementation,
  durable storage, record corruption and real shutdown/reload integration.
- A supported quiescence witness for possibly issued AX effects, including
  deferred target-side work; no sampled result establishes that such a witness
  is implementable.
- Physical workbench command effects across window close/peer replacement,
  native application/marker/grid/link correspondence and AX preparation's
  persistent process-wide behavior.
- The composition of admission, accepted-but-unattached latest-waiting dialogs,
  waiter replay-slot reservations and peer-local replay. The worker queue model
  does not contain these gates; the lifecycle model refuses an active same-peer
  request. Neither verifies the composed queue. Deferred-command and framed
  runtime seam tests must cover it before adoption.
- Complete dialog framing/phase machines, callback queues and eval-lock reentry,
  the native cancellation/issue fence's implementation, milliseconds and
  observation-count budgets.
- Focus observation, trusted key delivery, scrolling and unchanged image zoom.

The lifecycle abstraction includes an expiry event, not a real clock. The
worker model still supplies latest-waiting and focus-loss-history checks;
the lifecycle model does not reimplement that queue. Neither model gives
a liveness proof, exhaustive model checking or automatic keyboard acceptance.
No-op refusal/replay inputs can extend a stalled sample to its step limit;
a 100-step trace is not evidence of 100 steps of useful progress.

Change the relevant abstraction before crediting it for a changed ownership
rule, then rerun its verifier. Keep exclusions and native evidence work explicit
in the design. Do not infer that the two green models are a verified composition.
