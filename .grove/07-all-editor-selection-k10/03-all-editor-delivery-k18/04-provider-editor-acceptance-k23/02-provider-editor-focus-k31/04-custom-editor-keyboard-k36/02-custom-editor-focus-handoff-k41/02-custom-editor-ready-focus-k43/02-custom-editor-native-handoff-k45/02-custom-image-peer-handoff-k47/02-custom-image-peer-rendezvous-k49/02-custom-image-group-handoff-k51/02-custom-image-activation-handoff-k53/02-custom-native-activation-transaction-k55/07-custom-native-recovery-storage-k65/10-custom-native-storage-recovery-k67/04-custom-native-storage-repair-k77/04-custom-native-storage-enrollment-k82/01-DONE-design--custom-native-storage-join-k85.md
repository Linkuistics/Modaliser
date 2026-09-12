# custom-native-storage-join-k85

## Goal
Establish the candidate's native SQLite connection-destruction boundary with
owned headless processes, including failed/deferred close and a live predecessor
behind a readable image or successful seal.

## Context
Consume the integrated resolution constraints in k82, the storage candidate's
join/seal contract and the temporary SQLite experiment. Its synchronous Python
connection is not the native C API. Original enrollment obligations remain in k82.

## Done when
- Exercise native sqlite3_close failure before and after COMMIT, accounting for
  unfinished statements, BLOBs and backups. Observe connection-file destruction
  separately from sqlite3_close_v2's successful deferred result.
- Keep owned predecessors alive with RESERVED and EXCLUSIVE locks. RESERVED
  permits the old image read but refuses an immediate seal; EXCLUSIVE refuses
  the read. Join each predecessor and verify the correct image and a successful
  seal. A failed seal cannot supply join or capacity release.
- Demonstrate a lock-free live connection that permits a seal and can still
  write afterward, falsifying seal-success-as-worker-join.
- Specify resource teardown/reporting order, sticky cancellation on failed close,
  and native saved results versus delayed notifications. Preserve registration,
  path replacement and actual callback fencing in k87.
- Retain reproducible named observations, subject digests and discriminating
  controls; rerun the unchanged storage instrument separately. Reconcile storage,
  transaction, parent spec and research without claiming composition or power loss.
- Cut a same-stem review-design before downstream enrollment consumption.
  No production code, installation, GUI, native effect or implementation planning.

## Decisions (running log)

- k82's complete format, enrollment authority/publication and native connection
  destruction have independent evidence seams. This child owns native join
  controls; k86 retains format bounds and k87 registration/exclusion/publication.
- Graph startup refuses an incompatible active generation. No project,
  generation or coverage is available; use bounded direct reads without stopping
  another session. The working copy began empty at integrated resolution k84.
- Use native SQLite calls in temporary C executables and owned headless processes.
  Observe main-file xClose forwarding to the original method; do not infer
  destruction from close-v2 success. The existing storage model is unchanged:
  these controls contest its join premise rather than its transition rules.
  Required tree-level review supplies the fresh context.

- The first native run reached 21 controls but its two EXCLUSIVE cases failed
  in the probe's synchronous-setting PRAGMA, before the intended read. Keep
  EXTRA/fullfsync on the predecessor and use connection-default synchronization
  for the separate lock-only read/seal probes. This isolates the claimed SQL
  boundary and carries no new durability claim.
- Native controls distinguish failed ordinary close from successful deferred
  close for an unstepped statement, read-only BLOB and unstepped backup source.
  The main-file observer delegates the original method; it never decides cleanup.
  Plain runs without that observer reproduce both lock states and the late old
  worker write. Keep explicit native resource teardown plus independent future-
  worker/callback exclusion; neither close-v2 nor seal success is their substitute.

- Final native verification passes 30 named cases and four assertion-specific
  mutations. A second run reproduces every observation/control and the complete
  report byte for byte; all four C/Python/configuration subject digests match
  before/after and current files. Plain runs reproduce the instrumented lock
  and late-write outcomes. C compiles with warnings as errors; Ruff format/lint
  and strict Pyright pass. The annotation was updated to Generator for the
  current type checker's contextmanager contract.
- The unchanged storage verifier passes 73 cases and 24 mutations in a private
  copy, reproducing its retained report byte for byte. Model, tests, verifier,
  configuration and report digests are unchanged. No abstract transition rule
  changes, so no new composed model or native-completion claim follows.
- The storage candidate now chooses explicit resource cleanup and ordinary
  close, preserving native outcomes before delayed reporting. Research and
  transaction/window-parts/model/glossary summaries distinguish this native
  characterization from actual adapter/lease/callback evidence. No storage
  architecture is adopted; the existing ADR set remains current.
- The original k82 charter is retained byte for byte below its retitled header.
  All 110 inline links/anchors in seven affected durable documents validate,
  with missing-file and missing-anchor controls rejected. The required review
  custom-native-storage-join-k88 precedes k86/k87. Grove's scheduled review
  supplies the doubt-driven and final-review read; no in-session reviewer
  duplicates it.
- Retirement audit: this child's native join contract, controls and independent
  verification are complete. k88/k86/k87 remain live, so no ancestor closes.
  k87 retains the whole-enrollment review before k83; k82 retains all original
  format/publication/exclusion requirements. k83 and k62/k63/k55/k57 retain
  their recovery and native/runtime acceptance boundaries. Only Grove artifacts,
  durable documentation and experimental evidence changed; no production build,
  GUI, installation or host restart was performed.
