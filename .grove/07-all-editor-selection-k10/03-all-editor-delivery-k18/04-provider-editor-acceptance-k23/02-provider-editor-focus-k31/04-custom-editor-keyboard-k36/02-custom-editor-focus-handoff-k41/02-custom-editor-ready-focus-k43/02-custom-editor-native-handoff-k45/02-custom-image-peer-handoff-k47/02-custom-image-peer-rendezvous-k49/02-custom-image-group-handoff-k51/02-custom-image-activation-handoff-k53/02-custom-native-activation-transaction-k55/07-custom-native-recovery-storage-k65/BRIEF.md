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
- Define and verify positive evidence for retiring the exact old peer lifetime,
  including extension-host reload in a surviving window, lost acknowledgements,
  socket absence and PID reuse. An incoming replacement address alone is not
  death evidence. Keep this distinct from k63's physical command drain.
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
