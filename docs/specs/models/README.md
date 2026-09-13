# Editor focus ownership checks

These are retained abstractions of the rejected crash-recovery candidate,
not requirements or acceptance gates for the live handoff. See
[Editor actions use live state](../../adr/editor-actions-use-live-state.md).

These executable abstractions accompany the
[native transaction design](../../research/rejected-native-editor-transaction.md).
They check different parts of its contract; they are not a composed proof of
the complete protocol, an implementation of its wire surface, or native focus
acceptance.

Run from the repository root with Quint 0.32.0 and Node:

```sh
node docs/specs/models/verify-editor-focus.mjs
node docs/specs/models/verify-editor-executor.mjs
node docs/specs/models/verify-editor-opening.mjs
node docs/specs/models/verify-editor-admission.mjs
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
up to 21 generations per peer, 20 distinct requests, up to three executor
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
| Bounded recovery storage without live-record eviction | `boundedRecords`, `onlyTerminalReclaimed`, capacity and eviction traces |
| Address replacement is distinct from process retirement | `replacementAddressIsNotRetirementTest`, socket-loss and unknown-probe traces |
| Explicit selection reclaims ended peers before capacity refusal | `fullTableReclaimsDeadBeforeRefusalTest`, `twentyReplacementsWithLostReceiptsTest` |
| At most one focus attempt | `oneFocusPerRequest`; repeated focus is refused |
| A late offer may escape after private native retirement | `lateOfferAfterEarlyNativeRetirementTest`; the companion cannot read private executor state |

Native retirement writes the receipt and clears admission in one abstract
transition; production must implement the ordered durable writes.
Receipt acceptance does not drain a pending companion command. Replacing a
peer generation invalidates callbacks' destinations but retains old command
records and native obligations. It means **a new address appeared**, and no
longer implies the old process ended. `peerExited` independently represents
actual process retirement; `unknownPeers` represents unavailable observation.
The explicit request's bounded sweep removes only terminal entries with receipt
acceptance or an observable ended peer. It never clears the native reservation.
The retirement fact is an environment assumption, not an OS detector.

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

All 37 named lifecycle traces pass and all 19 mutations are rejected.
Seed `0x60`, TypeScript backend, at most 100 steps per sample:

| Witness | `step`, 10,000 | `steadyStep`, 1,000 | `interruptionStep`, 1,000 |
|---|---:|---:|---:|
| Admission | 9,656 | 1,000 | 1,000 |
| Preparation issued | 0 | 986 | 984 |
| Focus issued | 0 | 897 | 0 |
| Uncertain client return | 0 | 0 | 89 |
| Late effect | 0 | 0 | 629 |
| Recovery | 1,517 | 0 | 423 |
| Another peer admitted before acknowledgement | 697 | 389 | 199 |
| Native retirement | 1,741 | 792 | 482 |
| Actual peer exit | 9,071 | 0 | 0 |
| Terminal reclamation | 1,254 | 729 | 34 |

No invariant violation was sampled. The broad set reaches **no native write**:
early cancellation, peer replacement and repeated crashes dominate its paths.
The verifier first rejected an attempt to credit preparation coverage from that
run. The steady subset reaches preparation and focus. The interruption subset
enables disruption only after a write was reached; every transition is still a
transition of the broad set. It reaches uncertain returns, late effects and
recovery, but no focus write at this seed. Deterministic traces separately reach
both preparation and focus pending across executor death and the uncertain
focus-return path. Peer exit is in the broad set; the focused interruption set
does not include it. Its reclamations use receipt acceptance. Deterministic
traces cover peer exit during a focus call and 20 sequential replaced peers
with no receipt acceptance. Zero witness counts are not proof of unreachability.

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

The replacement-address trace failed against the earlier model, which used a
generation mismatch as permission to evict. Its mutation restores that mistake.
Additional controls omit the explicit-request sweep, ignore failed lifetime
observations, sweep a nonterminal native obligation, or admit a known ended
current peer. Each must fail its named behavioral trace. The sweep mutation
anchor is scoped to the guard, so it does not rewrite the independently stated
reclamation invariant.

## Opening retirement

[editorOpeningRetirement.qnt](editorOpeningRetirement.qnt) isolates the
[opening retirement contract](../vscode-native-editor-transaction.md#opening-retirement).
It starts after successful identity capture, claims capacity before starting
reservation, and separates storage commitment from begin/acceptance/attachment
delivery. Begin bytes may arrive after local close and reclamation; the peer can
then accept only an unattached activation. Tuple persistence may finish after
cancellation, while its send fence still prevents attachment.

The model has three never-reused symbolic opening keys, up to three executor
lifetimes, two recovery slots and one admitted opening at a time. The production
capacity remains 16. Each key fixes its original owner; the activation identity
is abstracted by acceptance plus Full durable state. It is plain Quint grouped
ownership state with delivery events, following the other abstractions, not a
second implementation of the dialog. It neither models nor composes the
same-peer waiter/active queue.
`pendingOpeningOwnsAdmission` is only a consistency invariant of this
one-admitted-opening slice, not a property of the composed design: a real
waiter can hold Partial/Full while another opening is active. `canRetireLocal`
requires the active key here, so waiter retirement cannot be expressed.
`receipt` abstracts an original-owner acknowledgement, including after
unattached retirement. Its concrete bounded receiver conditions are contested
by the separate admission/receiver model below, not by this slice.
`canRetireNative` now requires attachment issue from a live owner: Full with a
live no-send witness must retire locally. The named
`liveFullNoSendCannotChooseReceiptTest` and `live-no-send-receipt` mutation
discriminate that mandatory disposition.
Admission and reclamation are separate operations here; the mandatory
sweep-before-replay-before-capacity policy remains a runtime seam check. The
capacity trace deliberately fills local-retired slots before reclaiming one,
as a storage-bound control, not a prediction that an eligible sweep would refuse.

| Bounded property illustrated | Named traces (mutation scope below) |
|---|---|
| Reserve before begin; cancellation does not settle a pending write | `reserveBeforeBeginTest`, `expiryDuringReserveTest`, `pendingTupleWriteCannotRetireTest` |
| Local retirement needs no companion activation or receipt | `localRetirementIsNotAReceiptTest`, `lostAcceptanceRetiresWithoutReceiptTest`, `uncertainBeginMayArriveAfterReclaimTest` |
| Durable tuple and a live send fence precede attachment | `attachmentNeedsDurableTupleTest`, `cancellationDuringTupleWriteTest`, `cancellationFencesAttachmentTest` |
| Attachment uncertainty cannot use local retirement | `issuedAttachmentCannotRetireLocallyTest`, `cancellationCannotRecallAttachmentTest` |
| A successor cannot recover the live no-send witness from Full | `partialCrashRetirementTest`, `fullTupleCrashCannotRecoverLiveWitnessTest`, `crashDuringTupleWriteTest` |
| Recovery needs predecessor exclusion and settled storage | `disconnectDoesNotPermitTakeoverTest`, `crashAloneDoesNotAuthorizeRecoveryTest`, `pendingReserveBlocksRestartTest` |
| Durable retirement and reclamation precede owner/capacity release | `retirementMustCommitBeforeReleaseTest`, `retirementFailureRetainsOwnershipTest`, `reclaimMustCommitBeforeCapacityReuseTest`, `boundedCapacityIncludesLocalRetirementsTest` |
| Old immutable keys and foreign receipt owners in this slice | `lateAcceptanceCannotBindSuccessorTest`, `successorIdentityIsForeignReceiptTest`, `staleCompletionCannotModifySuccessorTest` |

`pendingReserveCannotRetireTest` illustrates refusal with Empty disk as well as
a pending write; it stays green when the journal guard is removed. The
`retire-over-pending-storage` mutation instead fails
`pendingTupleWriteCannotRetireTest`. The two disconnect tests illustrate the
alive guard, and `crashAloneDoesNotAuthorizeRecoveryTest` illustrates the
exclusion guard; no retained mutation removes either guard. They are not
mutation-validated controls for those predicates. Stale completion/retirement
tests use never-reused keys and no remaining old write, so they cannot establish
callback fencing against a reused physical capacity slot. That requires the
storage/runtime seam. The report's named mutation targets, rather than every
trace in this table, identify the controls seen to fail.

The [opening report](editor-opening-verification.json) records 35 passing named
traces, 13 rejected mutations and unchanged subject digests. Each mutation runs
the entire deterministic suite, retaining its failed and passing test names;
the named failure must occur without a parse/type/unset-state error. Mutation
coverage is bounded to these mechanisms, not every possible defect.

Sampled checks use Quint 0.32.0's TypeScript backend, seed `0x70` and at most
80 steps: 5,000 broad traces and 1,000 steady traces. Broad sampling reaches
local retirement in 87 traces and reclamation in two, but never attachment or a
native receipt. The steady subset reaches attachment 983 times and a receipt
246 times; it omits crash and permits cancellation only after attachment.
Deterministic traces supply live expiry, lost acceptance and tuple-write race
evidence that those sampling distributions cannot establish. The
`witnessedRestartWithRetirement` predicate means both events occurred, not that
retirement happened after restart; the ordered recovery tests establish that
case. All 87 broad retirement traces also witness restart; this does not
identify which actor committed retirement or establish how many live
retirements occurred. The one accepted-local witness likewise identifies
acceptance, not that actor. The steady run witnesses no local retirement.
Every sampled trace witnesses refusal (5,000/5,000 and 1,000/1,000): refused
requests can pad the 80-step runs without useful progress. These are bounded
safety samples, not liveness evidence. `witnessedCancelledFullTuple` reports a
state, not how it was reached.

Storage completion is a truthful atomic commit event and may happen after
expiry/crash. Known failed retirement/reclamation leaves the old valid record;
ambiguous storage remains owned. Exact predecessor exclusion and serialization
of writes across crash are external assumptions, not detectors implemented by
this model. Full-tuple recovery is unarmed here because the slice stops before
native offers: it does not relax either earlier model's effect-debt rules.
The provisional-only known no-commit path, identity captures, corrupt/lost
records, real stream joins, callback fencing and waiter composition still need
the storage/runtime seam checks. A green model cannot establish their physical
atomicity or durability.
The peer cannot close first: `peerEOF` requires local closure, and begin has
no companion-side deadline here. Independent peer expiry/refusal, the excess
identify limit and failed begin/attached sends into a peer-closed stream are
also excluded. Cross-boot Partial validity is a storage assumption, not a
power-loss property checked by these events.

## Admission and receiver recovery

[editorAdmissionRecovery.qnt](editorAdmissionRecovery.qnt) composes the
[durable admission](../vscode-native-editor-transaction.md#durable-admission-and-promotion)
and [bounded receiver](../vscode-native-editor-transaction.md#bounded-receiver-retention-and-eviction)
rules within one peer. It adds the same-peer waiter and a receiver that may
refuse a receipt, rather than assuming acknowledgement. It uses four immutable
keys/tickets, three executor lifetimes, two durable/provisional slots (16 in the
contract), two peer descriptor cells/streams and one retired-receipt cell.
Keys and opening tickets share ordered integers only in this abstraction;
production keys remain opaque and the peer issues the ordering ticket.

Host and receiver observations share one state record but have distinct fields.
Send, delivery, persistent write initiation/commit, host acknowledgement
observation and deletion are separate transitions. Receiver acceptance sets
`reply` in the shared record immediately; ACK loss means the host does not take
`acknowledge`, not that a separate delivery event drops a reply. Legitimate host
receipts have no independently stored payload: `progressStep` and the history
branch of `receiptDischargeable` fix payload 1 (executor-lost/no-effect).
Payload 2 supplies conflicting/focus-success inputs in named receiver tests;
this is not coverage of the complete wire outcome schema. Receiver acceptance
reads only the tuple held in its cells/history, never the host's durable admission role. Unbounded `jobs` history
over this finite key domain is ghost state for assertions; only `held`, `cells`
and `history` count as the corresponding actor's retained records. It is not
permission for an implementation to keep forgotten identities indefinitely.

| Contract property | Named traces and discriminating controls |
|---|---|
| Full Active after EOF has a bounded first-receipt receiver; losing its ACK blocks new same-peer admission until retry/deletion | `firstRecoveredReceiptAfterEOFTest`, `lostAckBlocksNextSamePeerTest`, `identicalRetryThenDeletionTest`; `reject-first-retired-receipt`, `delete-without-ack` |
| Conflicting, foreign and evicted/unknown receipts cannot change a successor; an unattached-retired tuple cannot first report focus success | `conflictingReceiptRefusedTest`, `foreignReceiptRefusedTest`, `evictedReceiptCannotTouchSuccessorTest`, `unknownReceiptRefusedTest`, `unattachedFocusReceiptRefusedTest`; corresponding acceptance mutations, including `accept-unattached-focus-receipt` |
| An armed Active and Full Waiter recover separately; waiter retirement cannot release the Active slot or produce a second receipt | `waiterNeverReleasesArmedOwnerTest`, `fullWaiterNeverCreatesReceiptTest`, `waiterFirstThenActiveRecoveryTest`, `recoveryWaiterMustBeReclaimedFirstTest`; `forget-waiter-no-attachment-evidence`, `waiter-retirement-releases-active`, `retire-uncertified-effect`, `recover-active-before-waiter-reclamation` checks the chosen deletion-first order, not a safety necessity |
| Promotion commits before attachment, preserves identity, and cannot overtake receipt reclamation | `promotionMustCommitBeforeAttachTest`, `committedPromotionCanAttachTest`, `promotionCannotOvertakeReceiptDeletionTest`; `attach-before-promotion-commit` removes Active position, role and idle guards together (idle alone is masked); `promote-before-receipt-reclamation` |
| Interrupted promotion is classified by its actual committed role; live cancellation still uses the no-send witness | `crashBeforePromotionTest`, `crashDuringPromotionCommitTest`, `promotionFailurePreservesWaiterTest`, `cancellationDuringPromotionTest`; the broader role/no-send controls exercise parts of this family |
| Later begins retain unresolved tuples and cannot apply an older retention snapshot; this checks snapshot content/ticket order, not the spec's begin-time fence | `retainedActiveSurvivesWaiterReplacementTest`, `delayedOlderBeginCannotEvictNewFullTest`; `omit-retained-tuples`, `stale-begin-applies-retention` |
| A late old command drain cannot overwrite a newer receipt; acceptance does not settle the command | `lateOldDrainCannotEvictNewReceiptTest`, `receiptAcceptanceDoesNotCompleteCommandTest`; `late-drain-overwrites-history` |
| A first old receipt cannot overwrite a newer unacknowledged receipt either | `lateFirstReceiptCannotEvictNewReceiptTest`; `late-first-receipt-overwrites-history` |
| Reserve/Bind, cancellation, retirement and deletion retain ownership until commit | `reserveAfterExpiryTest`, `bindAfterCancelTest`, `pendingBindCannotRetireTest`, `retirementCommitPrecedesReleaseTest`, `deletionCommitPrecedesReuseTest`; pending-write and early-release mutations |
| Durable capacity and peer streams are independently bounded | `capacityIncludesLocalRetiredTest`, `streamsRemainUntilPeerDrainTest`; `ignore-capacity`, `ignore-stream-bound` |

`safety` checks retained storage/native owners, impossible waiter attachment,
no effects from local retirement, the two independent capacity bounds and
dischargeability of every unacknowledged legitimate host receipt in the modeled
receiver. It also checks retention before possible receipt creation and at most
one unreclaimed receipt for this peer. `receiptDischargeable` checks the actual cells/history, not an
unconditionally successful receipt operation. The late-drain trace failed on
the initial completion-ordered history and passes with ticket ordering.
Deterministic tests cover peer-first close after Bind and a buffered old
attachment after waiter supersession. Bind itself requires an `Unattached` peer
cell, so Bind after peer-first close is disabled; the retained EOF recovery
trace binds before close and then crashes. Begin into a peer-closed stream has
no named trace. The cell-exhaustion guard in `canBegin` also has no named trace
or mutation; while both cells own streams, the two-stream limit refuses first.
`deliverAttach`'s `not peerStopped`, command serialization, and `canBegin`'s
stream-membership conjunct have no isolated mutations. The report lists exact
targets, not mutation coverage for every guard.

Run `node docs/specs/models/verify-editor-admission.mjs` from the repository.
The [retained report](editor-admission-verification.json) records Quint 0.32.0,
47 passing named traces and 24 rejected, uniquely anchored mutations. Each
mutation must typecheck and fail its named behavioral target; passing/failing
test partitions must equal the complete test inventory. Assertion failures and
disabled expected transitions count; parse/type/unset-state errors do not.
The runner digests the model, test module and itself before and after execution.
No model or verifier is edited during that measurement.

Two runs sample 1,000 traces each, seed `0x73`, at most 100 steps. The broad
`step` includes stop, peer-first EOF, write rejection and crash/recovery; it
reaches waiters ten times, receipts three times, live local retirement six times
and recovered local retirement 111 times. It reaches neither promotion, deletion
nor arming. The `progressStep` subset excludes crash/write failure and early
unprompted cancellation/EOF; it reaches promotion in all 1,000 traces, receipts
215 times, deletion 126 times and arming once. Live local retirement occurs in
978 traces; successor retirement is absent because that subset cannot crash.
These are sampled witness counts, not probabilities or liveness evidence.
The deterministic armed-Active/Full-Waiter trace supplies the recovery sequence
that neither sampled distribution establishes. Repeated stop/certification/
receipt actions may extend a stalled run; trace length does not prove progress.

The added first-receipt trace retains the old unattached descriptor after its
host opening retires locally, then promotes the waiter and delivers its terminal
receipt. At that receiver state it injects a first no-effect value for the older
tuple. This is a domain-valid input, not permission for the locally retired host
record to emit it. The former arrival-ordered receive transition overwrote the
newer unacknowledged history and failed the final expectation. The corrected
receive transition uses the same newer-ticket rule as command completion; its
private mutation restores that specific failure. The earlier named traces and
mutation identities remain, and the same two sampled runs are repeated.

The separate [typed receiver fixture](../../research/custom-native-storage-encoding.md#companion-receiver-model)
exercises real receipt field domains and semantic JSON equality using two
descriptor cells and one history cell. It supplies no host admission, storage
or native-witness proof and is not composed with this Quint abstraction. The
two instruments cross-check the history rule at different representations.
They also agree on superseding older descriptors, attachment before old command
drain, and one-shot command initiation. The transaction receiver table is
normative. Quint supplies host admission/promotion and send/delivery ordering;
the typed fixture supplies the full outcome domain, independent dialog tuple
and exact refusal atomicity. A live-assigned tuple trusts truthful host outcomes
in both instruments; only the closed unattached-retired row rejects first native
outcomes. Neither receiver certifies the truth of native success.

`unnamedDrainAndNamedActiveRefuseBeginTest` closes and deletes the old host
receipt while its command still owns a descriptor, attaches the next Active,
then supplies a begin retaining only that Active. Descriptor capacity refuses
it until old command drain. The Python case has the same receiver sequence,
with host deletion/stream join supplied, and a dedicated eviction mutation.
Its separate two-named-retired-descriptor fixture remains a robustness input
outside legal host replacement ordering; a checked transition-to-fixed-state
comparison establishes that fixture's narrower provenance.

The model does **not** compose the complete earlier worker and executor-lifecycle
machines. A single pending-command flag and conditional `certifyEffect` event
contest their interaction with admission and history; they do not implement
navigation, offers, permits or AX completion. Request abstracts a successful
identity opening and ticket allocation with provisional reserve initiation.
Its fence is stronger than the spec: `canRequest` refuses while the Active is
Partial or any write is pending, rather than letting an opening proceed and
holding only its begin until prior binding or cancellation/join. Request also
stops the Active immediately, so its later Bind cannot start. These restrictions
mask one another: removing the Full/Armed test from `canRequest`, `idle` from
`sendableBegin`, or the no-waiter request guard has no isolated trace/mutation.
The snapshot-content control does not establish this begin-time fence. A Bind
completing during a cancelled opening's join before the waiter's begin remains
a required runtime seam check, as does failed Reserve/provisional-only release:
`rejectWrite` excludes Reserve here.

The model has no foreign peer claimant. The candidate's Waiter hold on a vacant
Active position, foreign `busy` refusal during lost ACK/deletion, and atomic
competition with same-peer waiter replacement require the storage and runtime
seam checks. The older two-peer lifecycle slice has no waiter and cannot supply
that evidence.
Excess identify frames, exact timers, invalid retained lists, ticket overflow,
byte framing, callback scheduling, legacy/external actors, peer death/renewal
and arbitrary cross-peer traffic remain separate seam/model obligations.
The host refuses rather than autonomously promoting an old waiter after restart;
that old waiter is locally retired before any later explicit selection.

Truthful serialized journal completion, unchanged keys, safe comparison of
opaque identities, a valid store, predecessor exclusion and established effect
completion are assumptions. Pending writes may commit after crash but must
settle before restart; exact-key physical slot reuse and stale write/callback
fencing are not represented. Role-at-reserve and promotion are atomic events;
the model cannot prove persistence, damaged-store repair or safe earlier-boot
Partial/Waiter inference. The storage and runtime transition lists in the
candidate spec retain those checks. No GUI, shipping protocol or native focus
effect is established by these artifacts.

## What remains outside these models

The [fixed-format experiment](../../research/custom-native-storage-encoding.md)
checks concrete binary fields, per-write disposition combinations, closed
receipt JSON and exact SQLite schema/page size. Its tags assume evidence the
native owner has established; they supply none. It is not composed with the
symbolic commit/seal model or these Quint models. Byte validation is a codec
question; the unchanged atomic-commit and native-witness assumptions do not
certify this codec, peak allocation, enrollment or power-loss ordering.

The separate [native SQLite join controls](../../research/custom-native-storage-join.md)
observe failed/deferred close, main-file destruction and live predecessor locks.
They show that a successful seal can precede an old worker's later write, and
repeat the locking observations without the close observer. This characterizes
the native resource/lock premise; it does not compose worker exclusion into any
model, implement a runtime lease or test Scheme callback fencing.

The separate [storage experiment](../../research/custom-native-storage-commits.md)
now exercises a complete-image candidate against temporary SQLite files,
including same-boot child-writer interruption, physical position reuse and two-peer
provisional admission. It also exercises live resolution across repeated seal
failures, rejected rollback/COMMIT, immutable original outcomes and unresolved
deletion capacity, plus uncertain Arm/Complete phase retention and refusal to
complete Armed without an independently supplied certificate. Native issue,
the synchronized never-issued witness, failed native close and automatic first
resolution scheduling are not modeled. Those failure states are not composed
into the admission abstraction. Its native witnesses and serial runtime are supplied
premises. It is not composed with these Quint models and does not change their
atomic-commit assumption or establish initialization, repair or power-loss safety.

- Actual OS process-lifetime observation, exclusive-lease implementation,
  durable storage, record corruption and real shutdown/reload integration.
  The separate [headless peer evidence](../../research/custom-native-peer-retirement.md)
  probes a candidate process/socket seam; it does not turn `peerExited` into a
  verified actual-companion event. Boot changes and broken storage remain
  outside this model.
- A supported quiescence witness for possibly issued AX effects, including
  deferred target-side work; no sampled result establishes that such a witness
  is implementable.
- Physical workbench command effects across window close/peer replacement,
  native application/marker/grid/link correspondence and AX preparation's
  persistent process-wide behavior.
- Full composition of admission with the earlier worker and lifecycle machines.
  The admission/receiver abstraction covers the bounded interactions listed
  above; the older worker lacks those gates and the lifecycle model refuses an
  active same-peer request. Deferred-command and framed runtime seam tests must
  still establish the actual queue and callback implementation before adoption.
- Complete dialog framing/phase machines, callback queues and eval-lock reentry,
  including the identity-only opening exchange and binding before reservation,
  the native cancellation/issue fence's implementation, milliseconds and
  observation-count budgets.
- Focus observation, trusted key delivery, scrolling and unchanged image zoom.

The lifecycle abstraction includes an expiry event, not a real clock. The
worker model still supplies latest-waiting and focus-loss-history checks;
the lifecycle model does not reimplement that queue. None of these models gives
a liveness proof, exhaustive model checking or automatic keyboard acceptance.
No-op refusal/replay inputs can extend a stalled sample to its step limit;
a 100-step trace is not evidence of 100 steps of useful progress.

Change the relevant abstraction before crediting it for a changed ownership
rule, then rerun its verifier. Keep exclusions and native evidence work explicit
in the design. Do not infer that separate green models are a verified composition.
