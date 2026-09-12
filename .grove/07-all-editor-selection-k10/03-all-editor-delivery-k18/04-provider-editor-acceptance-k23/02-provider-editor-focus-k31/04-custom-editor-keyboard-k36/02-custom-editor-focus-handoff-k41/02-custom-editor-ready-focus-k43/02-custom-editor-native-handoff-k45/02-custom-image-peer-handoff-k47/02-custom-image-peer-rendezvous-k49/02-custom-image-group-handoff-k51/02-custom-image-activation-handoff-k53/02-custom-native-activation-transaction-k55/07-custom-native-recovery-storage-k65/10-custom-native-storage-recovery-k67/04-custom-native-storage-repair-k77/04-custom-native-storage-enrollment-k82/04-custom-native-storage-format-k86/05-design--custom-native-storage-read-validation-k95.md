# custom-native-storage-read-validation-k95

## Goal
Establish the fixed-format reader's recovery and validation order with a real
hot-journal control before allocation and publication consume it.

## Context
Consume custom-native-storage-semantics-k94 and its required review/integration.
k93 accepts k92 finding 6's evidence gap, but does not adopt the reviewer's
unexecuted claim about exactly which pragma first triggers recovery. The current
reader observes page_size before max_page_count without proving recovery occurred.
It also refuses partial final pages before SQLite opens them.

## Done when
- Verify the actual Python-linked SQLite source/runtime order and establish an
  explicit recovered-state page validation before the page ceiling. Preserve
  initial byte/page/header bounds and connection limits before schema work.
- Exercise an owned temporary hot rollback journal with an observable before/
  recovered image and a discriminating negative control for checking too early.
  Keep intact wrong-1-KiB-format rejection distinct from recoverable damage.
  No host database, power-loss claim or deployed native-adapter inference.
- State and test preflight refusal for partial pages and invalid headers that
  SQLite playback might otherwise repair. Decide the reader boundary without
  granting epoch-reset authority; retain the exact availability cost and route
  with custom-native-storage-epochs-k83, including interrupted recovery.
- Reassess shape-before-copy and BLOB retrieval in separate autocommit statements.
  k93 accepts this only under the explicit sole-owner/no-foreign-writer premise.
  Use one read snapshot if the reader is to validate against concurrent change;
  no read transaction replaces k87's runtime/path exclusion. Bound any changed
  pager/schema/journal effects for k91's subsequent allocation work.
- Reconcile the storage spec, experimental representation and research note;
  regenerate the frozen-subject report with exact controls. Cut a same-stem
  review-design naming this producer before k91 consumes it, with any integration
  also preceding that consumer.

## Boundaries
k91 retains every peak bound; k87 retains publication and all runtime/path
exclusion, k83 retains boot/damaged-store policy, k62/k63 native/command witnesses,
and k55/k57 actual-runtime acceptance. No parent closes on reader evidence.
