# custom-native-recovery-storage-k65 — brief

## Goal
Make the candidate transaction's bounded durable recovery usable across ordinary
peer replacement and storage failure, without releasing uncertain native work.

## Context
Integration custom-native-executor-lifecycle-k64 identifies a substantial design
gap in terminal replay reclamation and first-use/corrupt-storage recovery. Read
its decisions and the current transaction spec. The conditional model's
replacePeer event is not a concrete old-peer-lifetime witness.

## Done when
- Define and verify positive evidence for retiring the exact old peer lifetime
  through source/headless controls, including the surviving-parent replacement
  shape, lost acknowledgements, socket absence and PID reuse. Assign the actual
  extension-host reload in a surviving window and companion binding checks to
  k57 under k55; those checks remain required before runtime adoption.
  An incoming replacement address alone is not death evidence. Keep this
  distinct from k63's physical command drain.
- Show how a later explicit selection can reclaim terminal entries for dead
  peers before capacity refusal, with bounded work and no unrelated network
  retries. Cover more than 16 successive replacements with lost receipts.
- Specify durable initialization versus missing-when-expected storage, atomic
  ordering and corrupt/unavailable-record behavior. Provide an actionable
  recovery path with its exact quiescence assumptions; neither delete/reset
  unknown obligations nor silently accept permanent loss of editor selection.
- Reconcile the candidate spec, parent spec, glossary and affected ownership
  model. Rerun changed model checks with discriminating controls. State native
  and storage seam evidence separately from abstract lifetime assumptions.
- Cut a review-design leaf for this producer before k62/k63/k57 consume the
  changed contract; use the same bare stem and the producer handle. Substantial
  unresolved platform work remains explicit. No shipping bridge, installation,
  custom waiver, or implementation planning.

## Boundaries
The native AX result/completion witness stays with k62; physical command effects
in a replacement peer's surviving window stay with k63. If GUI evidence is
needed, use and stop a newly owned, explicitly pinned TestAnyware clone only.

## Decisions (running log)

- Graph startup refuses an incompatible active generation; no project,
  generation or coverage is established. Use bounded source reads for the
  companion server, activation teardown and ownership models without stopping
  another session. The initial Jujutsu working copy is empty at k64.
- Peer retirement/reclamation and damaged-storage recovery need independent
  platform controls. Decompose at that seam: first establish a kernel-bound
  peer-incarnation witness and bounded terminal sweep; a separate design child
  retains initialization, durable ordering and actionable corrupt/unavailable
  storage recovery. All original completion conditions remain this node's.
- Use the existing plain Quint lifecycle abstraction for the changed ownership
  rule, with process/socket probes as separate evidence. Its green traces cannot
  certify real process identity, storage durability or native quiescence.
  Each producer receives a tree-level design review before downstream use;
  no in-session reviewer duplicates that scheduled read.

## Decomposition

custom-native-peer-retirement-k66 establishes the same-boot process/socket
witness and bounded terminal sweep, with its review in
custom-native-peer-retirement-k68. The independently checkable process controls
do not establish disk durability or repair lost records.

custom-native-storage-recovery-k67 retains first-use versus lost storage,
atomic reserve/arm/terminal/release and deletion ordering, corrupt/unavailable
records, cross-boot behavior and actionable recovery with exact quiescence
assumptions. It must cut its own same-stem producer review. The whole subtree
precedes k62/k63/k57; all original completion conditions above remain live until
both reviewed designs are delivered. No implementation planning is earned.

Integration custom-native-peer-retirement-k69 assigns the actual-companion
binding and surviving-window extension-host reload check to the downstream
runtime experiment custom-native-transaction-overlay-k57. The first Done when
bullet now separates this node's conditional process/socket design from that
runtime acceptance. The latter is explicitly retained in k55 and k57 and must
not be reported as delivered when this storage subtree completes. The reviewed
conditional contract can feed k67/k62/k63 before the runtime experiment;
at subtree close, preserve the outstanding k55/k57 pointer without adding a
duplicate experiment or a dependency cycle.

k69's one narrow review exposes a distinct pre-begin retirement gap.
custom-native-opening-retirement-k70 precedes k67 and must cut its same-stem
design review before storage consumption. It owns reservation retirement when
expiry/storage completion or crash occurs without an assigned activation tuple;
initialization and damaged-record mechanics remain k67. The candidate keeps
this unresolved case explicit instead of claiming opening deadlines finish it.

k70 now defines local no-attachment retirement, with separate bounded opening
checks, before storage consumption. The live native send fence and a successor's
valid partial-record evidence are distinct; Full after crash retains receipt
recovery. custom-native-opening-retirement-k71 reviews that design immediately
before k67. Actual journal durability, stream/callback fencing and waiter/active
composition remain assigned to k67/k57; no native completion or keyboard proof
is supplied by these conditional rules.

Integration custom-native-opening-retirement-k72 verifies two connected gaps:
Full-tuple recovery lacks receipt discharge after unattached retirement, and
durable records cannot distinguish a same-peer waiter from the active owner.
custom-native-admission-recovery-k73 defines durable Active/Waiter roles and
atomic promotion, bounded receiver descriptors/history, retained-tuple snapshots
and peer-issued opening tickets. Its composed model contests two-record recovery,
first receipts after unattached retirement, stale eviction and a late old command
drain overwriting newer history. custom-native-admission-recovery-k74 reviews
that candidate before k67 consumes it. k67 retains actual storage ordering/repair and explicit
cross-boot Partial validity; k57 retains real stream/callback/queue checks.
k62/k63 boundaries are unchanged. The opening README now limits its evidence
to the one-admitted-opening slice and identifies uncovered guards, physical
slot reuse, peer-first closure and sampled actor attribution; the separate
admission/receiver model adds the bounded composition without claiming a complete
worker/wire model.

Integration custom-native-admission-recovery-k75 clarifies that a live/provisional
Waiter or pending promotion holds vacant admission for its peer, retaining
foreign-claim/replacement checks explicitly in k67/k57. Deletion-before-Active
recovery remains a visible fail-fast storage-sweep cost, with actionable repair
still required from k67. The model now refuses first focus-success for a retained
unattached tuple; its README narrows ACK, snapshot-fence and guard evidence.
Original-peer recovery and inert retention costs remain candidate adoption
considerations, not a waived delivery requirement. k67 remains live and must
produce its reviewed concrete storage design before k62/k63/k57 consumption.

## Human scope decision

The human removed crash recovery from Modaliser during k91: "We don't need any
crash recovery for modaliser - that is way over-engineered!" The recovery work
and completion requirements above are withdrawn, not outstanding obligations
to recreate. This branch closes by abandonment of unfinished work. Completed
experiments remain historical evidence; no recovery design is adopted. The
remaining live handoff and normal-operation checks stay in
custom-native-transaction-overlay-k57 under k55.
