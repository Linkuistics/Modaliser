# custom-native-storage-enrollment-k82


## Goal
Specify the host-owned registration, complete bounded store format and atomic
publication/exclusion boundary needed to enroll an executor store without
turning missing or replaced state into implicit empty initialization.



## Context
Consume custom-native-storage-resolution-k80 and its required review k81 plus
any integration. Read the complete k77 charter and the current storage candidate.
The SQLite fixture's create helper is not production enrollment; its page size,
schema coverage, identities and process lease remain incomplete premises.

## Done when
- Distinguish positively established first enrollment, missing-when-expected
  state and indistinguishable loss of all local markers. An ordinary open never
  creates a database, chooses an arbitrary existing epoch or restores an older
  valid backup. State what external evidence may authorize publication; missing
  evidence retains unknown obligations for the subsequent recovery procedure.
- Define the host-owned runtime registration/recovery actor and exclusion of
  every participating runtime, including lock/store path replacement and
  surviving old file descriptors. Specify correlation for obsolete storage and
  seal notifications; the live resolver's synchronous model supplies no actual
  callback or lease evidence. Keep native-effect quiescence distinct from this
  writer/executor exclusion and preserve k62/k63's unresolved evidence needs.
- Complete the database schema and byte-level identity/receipt encodings against
  the framed transaction contract. Explicitly create 4096-byte pages and reject
  a valid 1-KiB-page database before applying the 1024-page ceiling. Bound peak
  rollback-journal space and allocations, including original/current-seal images,
  rather than treating final file size or journal_size_limit as the peak bound.
- Specify atomic initial database/registration publication, interrupted
  enrollment and unavailable/corrupt metadata behavior, with no period in which
  two runtimes may act or escaped work can be forgotten. Test relevant controls
  using temporary storage and owned headless processes. Separate real filesystem
  behavior from power-loss and unimplemented platform premises.
- Reconcile the durable specs/glossary and affected experimental representation.
  Cut a same-stem design review and sequence it before k83 consumes enrollment.
  Keep routine boot rollover, cross-boot discharge, complete repair policy and
  user-visible recovery steps with k83. No implementation planning or host GUI.

## Notes
This child designs the publication/exclusion mechanism, not permission to erase
unknown obligations. k83 must supply the complete routine and damaged-store
recovery policy using this mechanism, without requesting a host reboot or
altering the user's live environment merely for design/test. Use an owned,
explicitly pinned TestAnyware clone only if GUI evidence is actually needed.

## Integrated resolution constraints

k84 defines join as actual connection/resource destruction and exclusion of
future worker/callback writes; close-v2 success alone is insufficient. Supply
native close-failure controls before and after COMMIT and predecessor-alive
controls for RESERVED and EXCLUSIVE locks. A readable old image behind RESERVED
must not release ownership; the mandatory immediate seal must fail until the
predecessor is joined. A lock-free live connection must not be mistaken for a
joined worker merely because a seal succeeds. Keep the native result distinct
from delayed Scheme notification. These controls belong to this exclusion seam;
the Python probe supplies neither deployed close semantics nor a runtime lease.
