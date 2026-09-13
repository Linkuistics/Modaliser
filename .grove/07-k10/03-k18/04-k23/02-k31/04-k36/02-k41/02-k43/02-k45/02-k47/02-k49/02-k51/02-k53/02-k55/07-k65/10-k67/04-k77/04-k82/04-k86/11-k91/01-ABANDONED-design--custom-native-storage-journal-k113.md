# custom-native-storage-journal-k113


## Goal
Establish a bounded rollback-journal admission/growth contract and a closed
file-kind/statement profile on the reviewed native SQLite synchronization VFS.



## Context
Consume k91's complete charter and k112's integrated synchronization profile.
The fixed format is version 4 with an 8192-byte image; the existing native
synchronization probe uses a different pager fixture. Keep that distinction.

## Done when
- Specify the peak main/journal byte envelope through recovery, commit,
  repeated spill headers, sector padding and failure/cleanup. Bound existing
  journal admission and advertised recovery extents before dangerous I/O.
- Enumerate the permitted transaction/statement and VFS file-kind surface;
  characterize statement/savepoint journals and refuse unsupported file kinds
  cleanly before underlying open. Retain obligations on every refusal.
- Exercise real native SQLite with owned temporary files/processes, including
  ordinary fixed-format updates, spills, cap violations and preserved recovery.
  Keep enforced bounds, measured peaks, source explanations and unimplemented
  deployment assumptions separate. Cut a same-stem review before memory consumes.
- Reconcile the storage spec and evidence. Preserve all memory, buffer, queue,
  descriptor and total-resource obligations in the following design child.

## Notes
No production adapter, enrollment, boot repair, native effect, GUI or planning.
The journal cap does not bound filesystem metadata/COW retention or SQLite heap.

## Decisions (running log)

- Apply model-led development at the existing VFS/temporary-storage seam:
  concrete byte offsets and SQLite I/O need native/source controls, not another
  ownership abstraction. The existing conditional ownership models are unchanged.

## Human scope decision

The human removed crash recovery from Modaliser during k91: "We don't need any
crash recovery for modaliser - that is way over-engineered!" The recovery work
and completion requirements above are withdrawn, not outstanding obligations
to recreate. This branch closes by abandonment of unfinished work. Completed
experiments remain historical evidence; no recovery design is adopted. The
remaining live handoff and normal-operation checks stay in
custom-native-transaction-overlay-k57 under k55.
