# custom-native-storage-memory-k114


## Goal
Complete total native/host allocation bounds after the journal contract is
reviewed, preserving every original k91 and k86 resource obligation.



## Context
Consume custom-native-storage-journal-k113 and its same-stem review/integration,
the k91/k86 charters, format-4 semantics/reader and k112 synchronization inputs.
The journal envelope is an I/O bound, not a SQLite or host-allocator bound.

## Done when
- Bound immutable original before/after, at most one current seal before/after,
  fetched candidate, encoder/decoder/hash workspace and decoded representations
  through ordinary operations and repeated uncertain seals. Price actual host
  representation overhead separately from fixed input lengths.
- Bound schema compilation, pager, prepared statements, statement/savepoint
  workspace, validation and cleanup against the exact native library. Check
  scope and failure behavior of any memory cap; neither cache_size nor a
  process-global heap limit supplies an isolated store bound automatically.
  State deployment/verification cost before changing library or VFS premises.
- Bound retained receipts, outer frames, retained-tuple snapshots and queued
  notifications under the transaction's receiver rules; no retry-history growth.
  Price the header read snapshot, all exact-inode main/journal/directory
  descriptors, VFS bookkeeping, failure latches and blocked worker lifetime.
  Joined retry/seal resource reuse cannot release earlier possibly pending work.
- Exercise discriminating owned-file/process controls, reconcile specs and
  experimental representations, then cut a same-stem design review. At k91/k86
  close check the entire original charters and reviewed encoding/page, journal,
  synchronization and peak allocation evidence before promoting to k82/k87.

## Notes
No runtime enrollment, epoch repair, native completion, host GUI or planning.
k87 keeps publication/exclusion/all-marker loss; k83 keeps rollover and repair;
k62/k63 and k55/k57 keep native/runtime acceptance. All original duties survive.

## Human scope decision

The human removed crash recovery from Modaliser during k91: "We don't need any
crash recovery for modaliser - that is way over-engineered!" The recovery work
and completion requirements above are withdrawn, not outstanding obligations
to recreate. This branch closes by abandonment of unfinished work. Completed
experiments remain historical evidence; no recovery design is adopted. The
remaining live handoff and normal-operation checks stay in
custom-native-transaction-overlay-k57 under k55.
