# custom-native-recovery-storage-k65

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
