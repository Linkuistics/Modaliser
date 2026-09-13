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

## Decisions (running log)

- Adopt the mandated design leaf and the reviewed format-4/receipt-version-1
  semantics without changing their ownership rules. Verify-tier graph startup
  refuses the incompatible active generation; no project, generation or coverage
  is established. Use bounded source reads without stopping other sessions.
- Use the existing Python-linked SQLite reader and owned temporary databases to
  establish recovery order. A new abstract model would assume the pager behavior
  this leaf must measure. Preserve the independent ownership/native models; this
  experiment provides no epoch-reset, runtime-exclusion or native-effect witness.
- The producer requires a tree-level same-stem review before allocation k91.
  Do not spend an in-session reviewer beside that scheduled review.
- The official 3.53.4 amalgamation's source ID exactly matches Python's linked
  SQLite. Its page-size pragma reads cached B-tree metadata; max-page-count
  requires schema loading. A read-only application-id pragma instead emits a
  read transaction and recovers page one without loading the schema. Retain
  strict byte/header preflight, install limits, begin one read transaction,
  read application-id, validate the recovered page size and file envelope, then
  apply the ceiling and inspect schema/rows in that same snapshot.
- Both new discriminators failed against the original reader: a hot 1-KiB
  original with a simulated 4-KiB current header was accepted, and a writer
  committed a new valid revision between shape and BLOB reads. The revised
  reader passes both. A read snapshot blocks the cooperating SQLite commit,
  but grants no runtime lease or path-replacement exclusion; k87 keeps those.
- Retain strict preflight for partial pages and invalid magic/page/rollback
  headers. Four real-journal fixtures refuse without changing main or journal,
  while explicit fixture-only SQLite bypass restores each original. This exact
  cost belongs to k83's controlled repair route; ordinary reader failure never
  authorizes deletion, header patching, backup restoration or an epoch reset.
- Keep the fixed-header descriptor open until the SQLite connection closes and
  use unbuffered rereads. A separate mutation closing it mid-read lets the
  cooperating writer commit despite the retained transaction and fails the
  snapshot assertion. This is a POSIX lock-lifetime condition, not k87's lease.
- Explicit controls measure both application-id and the legacy page ceiling as
  recovery triggers after cached page_size leaves the crashed bytes unchanged.
  SQLITE_INTERRUPT before recovery leaves the hot pair intact; interruption
  after completed playback returns no snapshot despite restored bytes. A fresh
  read succeeds in both cases. No interruption inside playback is measured;
  k83 retains that policy case and k91 the playback/admission resource bounds.
- Final frozen verification passes 373 cases and 70 assertion-specific mutants,
  with Ruff, formatting and strict Pyright recorded. Named comparison preserves
  all 358 prior cases and 62 controls unchanged. Every executable/config/source
  record and durable contract digest matches before/after and the final files;
  the report retains the different crashed image and equal original/recovered
  image digests. No ownership model, native adapter or host GUI evidence is added.
- Reconcile the existing storage spec and encoding research note in place. This
  reversible, unadopted reader decision earns no separate ADR or new glossary
  term. k83 and k91 receive the concrete recovery/resource handoffs; every
  publication/native/runtime boundary remains with its existing owner.
- Cut same-stem review-design custom-native-storage-read-validation-k108 before
  allocation k91; its body requires any findings integration to precede that
  consumer as well. k86 still has live review/allocation work, so retirement
  closes no parent and causes no ancestor cascade.
