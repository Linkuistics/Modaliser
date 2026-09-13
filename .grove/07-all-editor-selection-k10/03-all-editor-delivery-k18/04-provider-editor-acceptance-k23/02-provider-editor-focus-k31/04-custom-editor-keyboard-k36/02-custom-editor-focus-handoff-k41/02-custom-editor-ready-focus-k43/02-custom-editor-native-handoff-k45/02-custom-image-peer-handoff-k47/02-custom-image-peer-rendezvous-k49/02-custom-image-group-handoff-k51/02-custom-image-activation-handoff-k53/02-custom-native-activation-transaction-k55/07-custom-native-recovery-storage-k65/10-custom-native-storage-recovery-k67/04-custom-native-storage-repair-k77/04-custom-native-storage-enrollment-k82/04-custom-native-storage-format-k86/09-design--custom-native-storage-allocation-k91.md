# custom-native-storage-allocation-k91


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
sync. Consume custom-native-storage-recovery-sync-k110 and its required review
and integration before choosing that profile: synchronous/journal_mode pragmas
can trigger recovery before configuration, so ordering those pragmas does not
supply the missing EXTRA recovery barrier. The spec requires per-deployed-library
source/order controls. Reader preflight now admits in-bound partial final pages;
whole-page extent is required after playback. Preserve journal admission bounds
independently of that main-file guard.
