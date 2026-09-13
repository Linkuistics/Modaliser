# custom-native-storage-format-k86 — brief

## Goal
Complete the bounded database format and memory/journal allocation contract
against the framed native transaction, independently of publication authority.

## Context
Read k82 and the reviewed storage-resolution/native-join candidates. The existing
SQLite create helper is a fixture, not enrollment.

## Done when
- Specify exact singleton schema and byte-level identities, receipts, evidence
  tags and valid field combinations against the framed contract. Bound inputs
  before decoding/allocation; reject unknown fields and versions.
- Explicitly create 4096-byte pages, validate before the 1024-page ceiling, and
  reject a valid 1-KiB-page wrong-format database. Exercise complete schema,
  identity and receipt validation using temporary files.
- Bound peak rollback-journal space and temporary allocations, including original
  and current-seal before/after images. Final file size and journal_size_limit
  are not in-flight bounds.
- Reconcile candidate, experimental representation and durable evidence. Cut a
  same-stem review before k87 publishes this format.
- Preserve first-use/unknown-loss/publication/exclusion requirements in k87 and
  k82. No production enrollment, epoch repair, host GUI or implementation planning.

## Notes
This independently verifiable format contract grants no authority to create an
empty store or forget prior obligations.

## Decisions (running log)

- The working copy starts empty after native-join integration k89. Verify-tier
  graph startup and coverage both refuse the incompatible active generation;
  no project, generation or coverage was established. Read the named candidate
  and experimental sources directly without stopping other sessions.
- Exact schema/encoding validation and peak SQLite journal/allocator accounting
  have different instruments. Decompose at that seam: complete and review the
  byte format and page controls first; retain peak journal, SQLite workspace and
  original/current-seal allocation bounds as a subsequent design child. Every
  original requirement remains this node's; neither child alone authorizes k87
  publication. No implementation planning or runtime adoption is earned.

## Decomposition

custom-native-storage-encoding-k90 completes exact schema, byte encodings,
structural field combinations and page-size controls, with its own review.
custom-native-storage-allocation-k91 consumes that reviewed format and retains
peak journal, SQLite workspace and all original/current-seal allocation bounds,
then cuts its review. Only the complete reviewed subtree can satisfy this node's
original charter and feed custom-native-storage-publication-k87. No ancestor
closes when the encoding child retires.

## Integrated encoding review

custom-native-storage-encoding-k93 repairs positive codec/equality coverage and
qualifies conditional reader evidence. Before allocation, new producer
custom-native-storage-semantics-k94 resolves cache-hit transitions, canonical
application identity and the receiver seam, with review. Then
custom-native-storage-read-validation-k95 establishes hot-journal/read ordering
and the partial-page availability boundary, with review before k91. Each producer
cuts its own same-stem review and any integration precedes its consumer.
These are outstanding design requirements, not accepted format defects. k91
retains every original peak journal, allocator and original/current-seal-pair
obligation; k87/k83/k62/k63/k55/k57 retain their existing boundaries. No node closes.

## Reviewed semantics handoff

custom-native-storage-semantics-k94 completes its conditional design through
application binding k96/k99/k100, cache policy k97/k101/k102/k103/k104/k105 and
receivers k98/k106/k107. Consume format 4 and receipt version 1 unchanged. The
typed Receipt/ReceiptTuple codec and host projection remain independent of
receiver state; LocalRetired never projects a receipt. The transaction table
now states conditional history recording, retained-only replay acknowledgement
and the live truthful-host-outcome premise explicitly. Acceptance is not a
native-success certificate.

Python and Quint agree on supersession, attachment before old command drain,
one-shot initiation and ticket-ordered finalization. The unnamed-drain plus
named-active capacity refusal has a legal admission trace; the two-named-retired
fixture is explicitly a robustness input outside legal host ordering. Frozen
reports preserve every prior identity, passing 358 encoding/cache/receiver cases
and 62 isolated mutations, plus 48 admission traces and 24 mutations. These
instruments do not compose the real wire, worker, store or native effect.

k95 supplies recovered-state page validation through an explicit header read and
one coherent read snapshot, with a required review before k91. Its real hot-
journal controls distinguish cached page size, recovery by header/ceiling reads,
recoverable preflight damage and interrupted reads; the source ID is pinned to
Python's linked SQLite. The frozen report preserves the earlier cases/controls,
passes 373 cases and kills 70 isolated mutations. See the recovered-state reader
section of `docs/research/custom-native-storage-encoding.md`.

k91 retains peak journal admission/playback, schema/pager work before the ceiling,
the retained descriptor/read snapshot and every original/current-seal pair bound.
k83 retains controlled repair for refused headers with adequate journal coverage
and separate handling without that data; in-bound partial final pages now enter
ordinary playback. No measured inside-playback interruption or torn-write result
is claimed, and reader refusal grants no epoch reset.
k87 keeps all publication, runtime/callback and path exclusion. k62/k63/k55/k57
retain native, command and actual-companion acceptance. This node and its
ancestors remain live.

## Integrated reader handoff

k109 defers extent divisibility until after playback, qualifies header salvage
by original page-one coverage, removes the invisible-schema authorizer claim,
and states the reader property with per-deployed-library acceptance. The frozen
report records the revised reader cases and controls; prior codec/cache/receiver
coverage remains. Reader preflight and Read snapshot are defined in the glossary.

custom-native-storage-recovery-sync-k110 precedes k91 and must cut its design
review before that consumer. It owns the structural recovery synchronization
gap: synchronous/journal_mode setup can trigger playback before its settings
apply, so the application EXTRA write profile cannot certify recovery. k91
retains resource bounds; k87/k83 and k62/k63/k55/k57 retain their boundaries.
This node and its ancestors remain live; no storage ADR or adoption is earned.

## Recovery synchronization candidate

k110 supplies the Apple SQLite/unix/local APFS synchronization profile through
an explicitly selected forwarding VFS before open. Checked direct journal/main
and directory flushes protect playback and unlink; the recovery entry barrier
also covers cold opens and completed playback followed by format refusal.
Application commits and seals use the same policy. The integrated native instrument passes
42 cases and eight assertion-specific mutations, separating call returns, injected
failures and owned process exits from unmeasured physical power-loss persistence.
See `docs/research/custom-native-storage-recovery-sync.md` and the current storage
spec. Its required same-stem review and any integration precede k91.

k91 now prices the extra descriptors, flushes and retained read snapshot beside
all existing peak bounds. k83 consumes failure/retry and unknown-history limits;
a fresh successful barrier is neither historical freshness nor a seal or native
certificate. k87 keeps exact-inode/directory binding and runtime/path/callback
exclusion. The full deployed reader still owes native-library order/coherence
controls. This node and its ancestors remain live; no storage ADR or adoption.

## Integrated synchronization handoff

k112 applies runtime profile/capability and registration-history requirements,
clarifies same-object descriptor binding under exclusion and clean refusal of
other VFS file kinds, and records conservative flush costs from the actual trace.
Hot playback has five direct flushes plus two entry flushes; the later commit
has seven. Base Apple syscalls are unobserved. Publication k87 and epoch repair
k83 retain acceptable-mount/device evidence, profile identity and exclusion;
k91 must bound the admitted statement/file-kind surface and price all flushes.

The frozen synchronization report adds local-APFS acceptance and two commit-phase
unlink-directory failure cases with fresh-entry later-image observations, plus
two assertion-specific controls. Quality commands/results now run within the
frozen interval. All previous native cases and controls remain; the independent
codec/reader report re-freezes 374 cases and 71 mutations against the clarified
contract. Actual seal/resolver composition, full native reader and deployment
acceptance remain outstanding; no power-loss, metadata-persistence or runtime
proof is supplied and no ancestor closes. Allocation may consume this repair
after k112 retires.

## Human scope decision

The human removed crash recovery from Modaliser during k91: "We don't need any
crash recovery for modaliser - that is way over-engineered!" The recovery work
and completion requirements above are withdrawn, not outstanding obligations
to recreate. This branch closes by abandonment of unfinished work. Completed
experiments remain historical evidence; no recovery design is adopted. The
remaining live handoff and normal-operation checks stay in
custom-native-transaction-overlay-k57 under k55.
