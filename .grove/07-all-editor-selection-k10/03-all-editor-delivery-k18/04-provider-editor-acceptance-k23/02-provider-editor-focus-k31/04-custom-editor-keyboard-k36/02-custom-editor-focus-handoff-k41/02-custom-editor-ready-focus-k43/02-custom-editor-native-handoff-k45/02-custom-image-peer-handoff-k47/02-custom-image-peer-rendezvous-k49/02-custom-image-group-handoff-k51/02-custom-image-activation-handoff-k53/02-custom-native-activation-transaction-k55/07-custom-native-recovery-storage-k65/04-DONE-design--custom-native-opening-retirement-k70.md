# custom-native-opening-retirement-k70

## Goal
Define retirement and recovery of a reserved native dialog that never obtained
a companion activation identity, without losing obligations or requiring an
otherwise healthy executor to exit.

## Context
Consume k69's committed narrow-review finding and the current candidate spec's
opening, durable ordering and recovery sections. Reservation precedes begin;
expiry can close the stream while its storage write is pending. A later
successful write leaves a live executor with a durable record but no complete
tuple. Existing terminal receipt and predecessor-exit rules do not supply
that phase's outcome. The opening/attachment composition is excluded from
both existing ownership abstractions.

## Done when
- Establish the owned representation and retirement conditions for
  provably-unsent begin, uncertain begin delivery and acceptance lost before
  attachment. Distinguish a live synchronized no-send witness from what a
  successor can establish from durable state after a crash.
- Preserve reserve-before-begin, no navigation before attachment, bounded
  capacity and exact old-owner correlation. Define local durable retirement
  without inventing a companion activation or receipt obligation when none
  exists. A timeout alone cannot delete a record or settle pending storage.
- Reconcile phase/recovery tables, glossary, parent spec and k67/k57 consumers.
  State atomic storage requirements for k67 without absorbing its initialization
  and damaged-storage design. Contest changed ownership rules with a bounded
  executable abstraction and discriminating interruption controls, or explain
  the separate executable seam that checks them.
- Cut a same-stem review-design leaf naming this producer before k67 consumes
  the changed contract; insert it at the first live sibling after this producer.
  No in-session reviewer duplicates that scheduled review.

## Boundaries
k67 owns storage initialization, durable mechanics and damaged-record repair;
k62 owns executor lease/effect quiescence; k63 owns physical command drain;
k57 owns actual-companion binding/reload and automatic keyboard delivery.
No shipping bridge, protocol adoption, installation, implementation planning
or custom-editor waiver. Substantial further work is externalized.

## Decisions (running log)

- The working copy starts empty at k69. Graph startup refuses an incompatible
  active generation; no project, generation or coverage is established. Use
  bounded source/document reads without stopping another session. The required
  tree review owns the adversarial read; no in-session reviewer is spent.
- Use the existing durable complete-tuple-before-attachment boundary. A valid
  partial reservation after predecessor exclusion proves attachment could not
  have escaped, although it does not prove begin was unsent. A live actor can
  additionally establish synchronized no-begin/no-attachment issue witnesses.
  Full-tuple crash recovery retains the existing receipt path. No new wire
  recovery operation, invented activation identity or begin retry is needed.
- Define local retirement for openings that cannot attach, after joining storage
  and stream work and permanently fencing later callbacks. An accepted but
  unattached companion activation retires on disconnect/cancellation without a
  native receipt, as the existing unattached waiter already does. Local durable
  retirement and capacity reclamation require successful exact-key storage
  transitions; timeout alone supplies neither. Storage mechanics remain k67.
- Check the opening ordering in a separate small plain Quint abstraction,
  following the existing models' grouped ownership-state approach. It models
  storage completion, cancellation, delivery and crashes as distinct events;
  it does not implement disk durability, process exclusion, worker-queue
  composition or native effects. The mandated AFK design and established model
  seam supply the scope; no implementation or new interview is required.
- The spec, parent contract, glossary and k67/k57 consumers now distinguish
  local-retired opening entries from replayable complete-tuple receipts. k67
  owns exact-key durable commit/reclamation and known no-commit versus ambiguous
  storage; k57 owns send fences, callback/stream joins and waiter composition.
  k62/k63 retain their independent platform obligations. No new ADR is adopted
  for this unimplemented candidate; the existing ADR set remains current.
- The 34 deterministic opening traces pass; 12 deliberate mutations fail their
  named behavioral tests. Quint 0.32.0 with the TypeScript backend and seed
  0x70 checks 5,000 broad and 1,000 steady traces, each at most 80 steps.
  The report and README retain witness counts and sampling gaps. All nine
  model/test/verifier subject hashes match the three retained reports; the
  earlier worker/lifecycle checks were integrity-checked, not rerun or changed.
- Ten changed Markdown files pass 53 relative-link/anchor checks and whitespace
  checks; all 13 files read by that check stayed unchanged, and broken-link,
  missing-anchor and unexpected-production-path controls fail as intended.
  The review custom-native-opening-retirement-k71 is the first live sibling
  after this producer, before k67. Those live siblings keep k65 open; no parent
  cascade or automatic keyboard-delivery claim is due. No GUI or host install
  action occurred.
