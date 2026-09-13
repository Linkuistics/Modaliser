# custom-native-storage-recovery-k67 — brief


## Goal
Specify durable initialization and actionable recovery from missing, corrupt or
unavailable executor storage without forgetting possibly issued native work.



## Context
First consume custom-native-admission-recovery-k73 and its review
custom-native-admission-recovery-k74, plus any resulting integration. The
candidate now defines durable Active/Waiter roles, atomic promotion, recovery
order and bounded receiver retention. Do not treat its abstract commits as
the concrete persistence mechanism this leaf must establish.

Consume custom-native-opening-retirement-k70 and its required design review
before choosing the storage representation for pre-begin reservations. The
candidate now distinguishes partial reservations, full tuples and local-retired
openings. k70's separate abstraction assumes valid serialized journal commits;
it does not implement them or compose the active/waiting queue.

Consume the parent k65 charter, the reviewed custom-native-peer-retirement-k66
contract and the candidate native transaction spec. Its terminal sweep assumes a
valid bounded store and does not repair lost or inconsistent records.

## Done when
- Apply k75's admission clarification: a live/provisional Waiter or pending
  promotion holds the vacant Active position for its peer. Refuse foreign
  provisional claims before any peer send; cover lost ACK, failed receipt
  deletion, same-peer waiter replacement and foreign admission after durable
  waiter retirement clears the hold. Serialize replacement-role claims with
  foreign admission; a refused newer selection must leave no older waiter to
  promote. Native retirement still releases the former Active's ownership.
- Keep the chosen waiter-deletion-before-Active recovery sweep explicit.
  Rejected waiter deletion prevents that episode's Active receipt even after
  certified native completion; provide actionable retry/repair rather than
  interpreting this ordering as a native-safety necessity or accepting permanent
  refusal. The single-peer admission model supplies neither foreign-claim nor
  physical storage evidence.
- Distinguish genuine initialization from loss of expected storage, including
  loss of every local marker. Specify bounded layout, record identity, atomic
  reserve/arm/terminal/release ordering, interrupted commits and write failures.
- Realize k70's exact-key/expected-phase reserve, tuple binding, local retirement
  and capacity reclamation with single-writer ordering across crash. Hold
  capacity for writes in progress; never retire over an unresolved earlier
  write. Verify known no-commit versus ambiguous completion, local-retired
  reclamation without a peer request, and the reviewed k73 disposition after
  a crash before actual attachment. Realize its durable admission/promotion
  transitions and recovery ordering for active plus waiter.
- Realize reserve-with-role/ticket, Bind preserving role, expected-key promotion
  transferring the vacant Active position and clearing Waiter atomically, and
  key-specific terminal release. On restart join every old write, retire/reclaim
  valid Partial/Full Waiter before Active recovery, and preserve an uncertified
  armed Active throughout. Cover promotion committed after crash versus known
  no-commit; never infer role from record enumeration or current peer queue.
- Serialize retained-tuple snapshots with Bind/local-retirement and begin issue;
  include every same-peer Full/armed/receipt record until durable reclamation.
  Acknowledgement precedes receipt deletion, and committed deletion precedes
  same-peer admission/promotion. Exercise lost ACK, failed deletion, old callback
  arrival and physical capacity-slot reuse with original-key rejection.
- Establish tuple- and promotion-before-attachment persistence within the boot
  and across power loss before allowing an earlier-boot Partial or Waiter to
  authorize retirement. Lost Bind or promotion with escaped attachment is an
  unsafe release, not just refusal.
  Without that proof, retain the record and use explicit storage/restart recovery.
- Provide a concrete recovery procedure and exact quiescence assumptions for
  corrupt/unavailable state. Neither erase/reset unknown obligations nor accept
  permanent loss of editor selection. State the recovery actor, exclusion of
  other runtimes, user-visible steps and safe behavior if recovery is interrupted.
- Verify the storage seam with temporary local storage and discriminating
  interruption/corruption controls. Model changed ownership/storage rules and
  rerun relevant checks. Keep real durability/platform evidence distinct from
  conditional abstract transitions.
- Reconcile the candidate spec, parent spec, glossary and affected model.
  Cut a same-stem review-design leaf naming this producer before k62/k63/k57
  consume the result. Keep substantial unresolved platform work explicit.

## Notes
This is the remaining storage half of k65, not implementation planning. Native
AX completion is k62's; workbench command confinement is k63's. No shipping
bridge, installation, custom waiver or host GUI tests. Any needed GUI evidence
uses and stops only a new owned, explicitly pinned TestAnyware clone.

## Decomposition

custom-native-storage-commits-k76 defines the intact-store commit mechanism and
temporary-storage interruption controls. custom-native-storage-commits-k78 reviews
it before custom-native-storage-repair-k77 consumes it. The latter owns genuine first use
versus all-marker loss, unavailable/corrupt-store repair, routine boot rollover
separate from repair (including empty stores and old Receipts), and
the exact recovery/exclusion assumptions, then cuts its own review. This is a
design split, not implementation planning. All original completion conditions
above remain this node's obligations; process-crash atomicity does not complete
damaged-store recovery or certify native quiescence.

k77 now separates live uncertain-write/seal resolution (k80, reviewed by k81)
from enrollment/format/exclusion (k82) and routine boot rollover followed by
damaged-store epoch recovery (k83). The latter producers require their own
reviews before consumption. Completing the first child does not complete the
storage-repair node or any original requirement here; k62/k63/k57 remain outside
this conditional storage evidence.

## Human scope decision

The human removed crash recovery from Modaliser during k91: "We don't need any
crash recovery for modaliser - that is way over-engineered!" The recovery work
and completion requirements above are withdrawn, not outstanding obligations
to recreate. This branch closes by abandonment of unfinished work. Completed
experiments remain historical evidence; no recovery design is adopted. The
remaining live handoff and normal-operation checks stay in
custom-native-transaction-overlay-k57 under k55.
