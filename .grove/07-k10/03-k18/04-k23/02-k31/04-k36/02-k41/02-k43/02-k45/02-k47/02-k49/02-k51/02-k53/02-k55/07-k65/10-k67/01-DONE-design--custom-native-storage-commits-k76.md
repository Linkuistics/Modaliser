# custom-native-storage-commits-k76


## Goal
Specify a bounded, single-writer persistence mechanism for the candidate native
transaction and verify its same-boot commit/interruption semantics on temporary
local storage. Preserve the reviewed admission and opening-retirement rules.

## Context
Consume the k67 brief, k70/k73 and their integrated reviews k72/k75, the candidate
transaction spec and its admission/receiver abstraction. Atomic abstract commits
are premises, not a storage implementation. Graph startup failed with the active
pre-coordination/unverified generation diagnostic; use bounded source fallback.

## Done when
- Specify bounded layout and identities, expected-key/phase/revision updates,
  provisional capacity, reserve/Bind/arm/retirement/reclamation and atomic
  Active/Waiter promotion. No native reference is persisted.
- Realize foreign admission refusal while an Active, live/provisional Waiter or
  promotion owns admission, and same-peer waiter replacement without reviving an
  older selection. Serialize snapshots with Bind/retirement and begin issue.
- Distinguish known no-commit, durable commit with lost callback, and unresolved
  storage outcome; join old work before recovery or reuse. Keep waiter deletion
  before Active recovery explicit, with failure retained for retry/repair.
- Verify the concrete seam using temporary databases, owned child-process
  interruption, failed writes, stale keys/reused slots, bounded capacity and
  discriminating mutations. State exactly which storage/ownership properties
  existing models cover; rerun relevant checks without widening their claims.
- Record the power-loss scope and its separate proof obligations. Cross-boot
  Partial/Waiter never releases admission on these process-crash controls alone.
- Reconcile candidate/parent specs and glossary; cut a same-stem review-design
  before the repair child consumes this mechanism. No production bridge or GUI.

## Notes
The independent custom-native-storage-repair-k77 owns first-use versus all-marker
loss, damaged/unavailable storage, user-visible repair and its quiescence/lease
evidence. This child cannot close k67/k65 or waive native completion (k62), command
confinement (k63), or actual-runtime acceptance (k57).

## Decisions (running log)

- The jj working copy was empty at k75. The graph could not establish any
  project/generation/coverage; direct reads cover the named specs, prior reviews
  and admission model. No graph process or host application is stopped.
- Separate atomic commits from missing/damaged-store recovery: the former has
  a temporary-storage test seam, while the latter requires a quiescence and
  initialization procedure even when every local marker is absent. Preserve all
  original k67 completion conditions in its node brief. No implementation leaves
  are cut and the required tree review spends the review allowance.
- Use one bounded complete-state image in SQLite, with its epoch/revision and
  digest committed in the same row. This makes Active/Waiter/slot changes one
  compare-and-replace transaction rather than a multi-file ordering convention.
  Choose rollback DELETE with synchronous EXTRA and macOS fullfsync; the source
  explicitly distinguishes FULL atomicity from last-commit durability. The
  temporary experiment establishes process-crash behavior, not physical power-loss
  barriers or safe earlier-boot retirement. Repair/initialization remain k77.
- No ownership rule changes: realize the reviewed transitions in an executable
  Python storage model backed by real temporary SQLite files, and rerun the
  unchanged admission abstraction. Bytes, actual transaction errors and physical
  capacity-slot reuse need this seam; another abstract atomic-commit event would
  not establish them. Use the Python style skill for the experimental artifact.
- The first complete storage run passes 40 named traces. Eleven mutation
  controls fail their named assertions; removing COMMIT also broke promotion
  setup, so that result is rejected as evidence of the tested boundary. Use the
  systematic-debugging discipline: the setup depends on earlier commits, while
  the first-reservation case has none. Retarget that one control to committed
  Reserve and require its revision assertion to fail, rather than accepting
  an arbitrary failing test or changing the acceptance predicate.
- A final lost-result check extended the Bind cases to Reserve and reproduced
  double-counting after Reserve committed but its result was lost (`2 == 1`).
  Capacity is now the union of committed positions and pending claims by original
  key. Add the precise regression and a mutation restoring the double count;
  this corrects the executable realization, not the reviewed 16-position rule.
- Final verification passes 42 named storage cases and 13 assertion-specific
  mutation controls, with all four before/after subject digests matching and
  changed-byte controls rejected. READONLY/FULL tests assert the actual SQLite
  error codes. Ruff format/lint and strict Pyright pass. Python 3.14.7, pytest
  9.0.3 and SQLite 3.53.4 on macOS 26.6.2 are recorded in the retained report.
- The unchanged admission verifier passes 46 named traces, 23 mutations and
  2,000 sampled traces in a private copy; its report matches the retained report
  byte-for-byte. The two models are not composed. Link/anchor validation covers
  76 local citations with missing-file/anchor controls and 44 unchanged subjects.
- Applied Grove's scheduled-review rule from doubt-driven-development and
  requesting-code-review: k78 owns the fresh-context read, so no duplicate
  in-session reviewer is used. The candidate's enrollment, missing/damaged-store
  repair, ambiguous seal/rollback and deployment bounds remain explicit under
  k77. No storage ADR is adopted before those prerequisites are resolved.
- k67 is now a node with this first child, review k78 and repair design k77.
  Retiring this child closes no ancestor: both later leaves remain live and the
  original k67/k65 completion conditions are preserved. All changes are durable
  documentation, experimental evidence or Grove task files; no production
  bridge, GUI, installation or keyboard-delivery result is introduced.
