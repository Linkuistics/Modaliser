# custom-native-storage-recovery-k67


## Goal
Specify durable initialization and actionable recovery from missing, corrupt or
unavailable executor storage without forgetting possibly issued native work.



## Context
Consume custom-native-opening-retirement-k70 and its required design review
before choosing the storage representation for pre-begin reservations. k69
exposes a live expiry/storage-completion case with no companion activation
identity; do not presume the complete-tuple terminal receipt solves it.

Consume the parent k65 charter, the reviewed custom-native-peer-retirement-k66
contract and the candidate native transaction spec. Its terminal sweep assumes a
valid bounded store and does not repair lost or inconsistent records.

## Done when
- Distinguish genuine initialization from loss of expected storage, including
  loss of every local marker. Specify bounded layout, record identity, atomic
  reserve/arm/terminal/release ordering, interrupted commits and write failures.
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
