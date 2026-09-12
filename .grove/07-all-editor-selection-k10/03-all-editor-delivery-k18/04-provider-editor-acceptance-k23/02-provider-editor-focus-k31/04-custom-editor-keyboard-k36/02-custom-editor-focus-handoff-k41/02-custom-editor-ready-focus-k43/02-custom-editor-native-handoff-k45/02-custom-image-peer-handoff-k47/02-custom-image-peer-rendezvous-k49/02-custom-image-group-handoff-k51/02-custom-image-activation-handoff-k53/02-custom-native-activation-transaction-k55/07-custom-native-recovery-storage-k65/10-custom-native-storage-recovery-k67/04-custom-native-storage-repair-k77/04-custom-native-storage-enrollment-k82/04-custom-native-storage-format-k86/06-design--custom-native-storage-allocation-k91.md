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
