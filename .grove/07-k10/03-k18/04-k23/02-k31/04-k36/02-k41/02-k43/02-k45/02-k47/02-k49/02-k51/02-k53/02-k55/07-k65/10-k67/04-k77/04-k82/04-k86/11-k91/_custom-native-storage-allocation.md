# custom-native-storage-allocation-k91 — brief


## Goal
Complete peak rollback-journal and temporary-allocation bounds for the reviewed
fixed native executor store format, before publication consumes k86.



## Context
Consume custom-native-storage-encoding-k90 and its same-stem review/integration,
the k86 charter, the fixed-format section of the storage candidate and the
separate encoding/commit/native-join instruments. The fixed image is 8192 bytes;
the older JSON commit fixture is an abstraction, not a deployed format.

## Done when
- Establish a conservative peak rollback-journal bound for the chosen actual
  SQLite/VFS/transaction profile, including repeated spill headers, sector
  padding, page-image records and any statement/savepoint journal. Do not infer
  the bound from final database size or journal_size_limit. State preflight,
  rejection and failure-preservation behavior; exercise discriminating controls
  using owned temporary files/processes.
- Bound all live image buffers/decoded records across ordinary operations and
  repeated uncertain seals: immutable original before/after, at most one current
  seal before/after, fetched candidate, encoder/decoder/hash temporaries, retained
  receipts/frames and queued notifications. Keep fixed byte-input limits separate
  from the allocator overhead of their host representations.
- Account for native SQLite schema/pager/statement workspace as well as module
  data. Check any proposed memory-cap mechanism against the exact library and
  its scope: cache_size is not a hard total bound, and a process-global heap cap
  is not automatically isolated from other users. Do not adopt a new library or
  VFS premise without stating its deployment and verification cost.
- Reconcile specs and experimental representation, preserving independent source,
  measured and conditional evidence. Cut a same-stem design review before k87
  publishes. At k86 close check its entire original charter, including complete
  encoding/page controls and peak bounds, and promote the reviewed result to k82.

## Notes
No runtime enrollment, epoch repair, native completion, host GUI or implementation
planning. k87 keeps publication/exclusion/all-marker loss; k83 keeps routine boot
rollover and repair; k62/k63 and k55/k57 keep native/runtime acceptance. The codec
and input limits alone are not a total resource-bound proof.

## Reviewed prerequisites

Consume custom-native-storage-semantics-k94 and custom-native-storage-read-validation-k95,
including their required reviews and any integrations, before fixing allocation
bounds. k93's codec pass does not resolve cache-hit representation, application
identity, receiver-state separation or recovered-page validation. All existing
peak journal/SQLite workspace/original-and-current-seal allocation duties remain.

k95's reader now starts a deferred read transaction, triggers playback with a
header-value read, and validates recovered pages/envelope before the ceiling.
It retains one unbuffered fixed-header descriptor until SQLite closes and one
read snapshot through schema/shape/BLOB/integrity validation. Price that lifetime
and the recovery write/sync/journal-finalization work. Main-file preflight does
not bound journal size, advertised original extent or work already performed
before recovered-size rejection. The ceiling pragma can compile schema before
its cap takes effect. Preserve every peak journal, schema/pager, frame/receipt
and original/current-seal-pair obligation; no final-size or one-image argument
completes them. Reader order uses Python-linked SQLite with connection-default
sync; the separate native synchronization probe does not compose that reader. Consume custom-native-storage-recovery-sync-k110 and its required review
and integration before consuming its chosen profile: synchronous/journal_mode pragmas
can trigger recovery before configuration, so ordering those pragmas does not
supply the missing EXTRA recovery barrier. The spec requires per-deployed-library
source/order controls. Reader preflight now admits in-bound partial final pages;
whole-page extent is required after playback. Preserve journal admission bounds
independently of that main-file guard.

## Recovery synchronization input

The k110 candidate retains Apple's system SQLite/unix VFS on local APFS and
selects a private forwarding VFS before every open. Price strict direct journal
and main F_FULLFSYNC, journal-directory synchronization before playback/main
mutation, main synchronization before every unlink, and directory synchronization
after unlink regardless of syncDir. Every joined entry also flushes main then
directory, including cold opens and completed playback followed by format refusal.
Application commits and same-image seals use the same policy after setting and
verifying EXTRA/DELETE outside the read transaction. No later setting covers
an earlier recovery; no base-VFS success substitutes for a failed strict call.

Include retained exact-inode main/journal and directory descriptors, the reader's
header descriptor and read snapshot, failure-latch/worker lifetime, all existing
journal admission/playback/schema/pager work and original/current-seal image
pairs. The redundant pre-delete main flush is a deliberate conservative cost.
A blocked flush has no measured latency bound and keeps its owner. Pin and
contest the actual deployed adapter's setup/order and descriptor lifetime;
the native pager probe is a minimal pager fixture, not the fixed format or
full resource-bound proof. The frozen report separates process exits, injected
failures and real successful direct calls from unmeasured power-loss persistence.
Publication k87 still owns identity binding and exclusion. Consume k110's
same-stem review and any integration before fixing these bounds.

## Integrated synchronization requirements

Consume k112 before allocation. The frozen native trace has five direct flushes
in hot playback plus two at entry, two on cold entry, and seven in its later
commit. The installation directory capability probe is additional and unmeasured
by that fixture. Retained duplicate directory, pre-delete and entry calls are
deliberate conservative costs; underlying fullfsync remains on and its internal
Apple syscall count is unobserved. Price actual statements/spills/seals/cleanup,
not only these fixture counts. Other VFS file kinds must refuse cleanly before
underlying open: establish that the admitted statements avoid statement/temp
file spills or supply a reviewed bounded extension. The fixture abort is not
an acceptable host failure path.

The new commit-phase unlink-directory controls show a reported COMMIT error
with the later revision visible on fresh entry. The probe is not an implemented
seal or resolver; preserve original/current-seal image-pair resources and require
actual adapter acceptance for other commit faults, ERROR-state cleanup and
resolution classification. k87 keeps binding/registration/profile checks; k83
keeps acceptable-volume evidence and usable recovery for failed or unknown
profiles. No power-loss or production-adapter proof is inferred.

## Decisions (running log)

- Adopt k91 with an empty jj working copy after k112. Verify-tier graph startup
  refuses the incompatible active generation; no project, generation or coverage
  is established. Use bounded source reads without stopping other sessions.
- Journal admission/growth and complete native/host memory accounting require
  different instruments. Decompose at that seam: establish the finite journal
  envelope, admitted file/statement surface and failure preservation first;
  retain SQLite workspace, representations, all original/current-seal pairs,
  receipts/frames/notifications and descriptor lifetimes in a subsequent design
  child. Each producer needs review before consumption. Every original k91 and
  k86 completion condition remains; neither a file cap nor measured peak alone
  establishes total allocations. No runtime adoption or implementation planning.

## Decomposition

custom-native-storage-journal-k113 supplies the journal admission/growth and
closed I/O-surface design with native temporary-file controls and a required
same-stem review. custom-native-storage-memory-k114 retains the complete
SQLite/host allocation and lifetime accounting, with its own required review.
The subtree must satisfy this whole charter and k86's original charter before
k87 consumes it. No node closes when journal evidence alone is delivered.

## Human scope decision

The human removed crash recovery from Modaliser during k91: "We don't need any
crash recovery for modaliser - that is way over-engineered!" The recovery work
and completion requirements above are withdrawn, not outstanding obligations
to recreate. This branch closes by abandonment of unfinished work. Completed
experiments remain historical evidence; no recovery design is adopted. The
remaining live handoff and normal-operation checks stay in
custom-native-transaction-overlay-k57 under k55.
