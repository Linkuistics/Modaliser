# custom-native-storage-semantics-k94 — brief

## Goal
Reconcile the fixed format with cached accessibility preparation and the
companion's receipt state before allocation consumes it.

## Context
Integration custom-native-storage-encoding-k93 derives the transition and
identity gaps from k92's committed review. Read its classifications and the
current storage/transaction specs plus encoding experiment. At decomposition,
the codec required Accounted preparation before focus, while a valid cache hit
skipped the write. Application metadata capture had no canonical binding mapping.
The receipt reader borrows a host Record/LocalRetired phase for companion state.

## Done when
- Define representable cache-hit preparation, focus and receipt transitions,
  including cancellation, cache invalidation, uncertain storage completion and
  successor recovery. Do not mislabel a skipped write Accounted or NotIssued.
  Retain all possibly issued earlier effects and distinguish live cache evidence
  from what a successor may infer. Compare an explicit cached disposition with
  changing the preparation policy; do not silently discard the cache contract.
- Fix the exact application lifetime domain and capture mapping separately from
  socket peer audit evidence. Specify canonical bytes and lifetime equality;
  test equivalent/different lifetimes and invalid unused bytes. No invented
  kernel capture or completion witness, and no new peer-supplied target authority.
- Separate typed receipt value/domain/equality from receiver admissibility.
  Put admissibility in the transaction receiver table and use an explicit bounded
  companion receiver fixture, not a host LocalRetired record. Exercise retained
  duplicate/conflicting outcome and first unattached receipt, foreign tuple,
  descriptor absence and successor isolation. Preserve k93's positive controls.
- Reconcile storage and transaction specs, glossary, research and executable
  representation. Model changed transition/ownership rules at the relevant seam;
  include cache-hit success and interrupted paths, not only valid record bytes.
  Regenerate the encoding report from frozen subjects after all edits.
- Cut a same-stem review-design naming this producer, ordered before
  custom-native-storage-read-validation-k95 and custom-native-storage-allocation-k91
  consume the changed artifact; any resulting integration must precede them.

## Boundaries
No production adoption, host GUI, enrollment or epoch repair. k91 retains peak
journal/allocator/original-and-seal-pair bounds; k95 retains recovery/read ordering.
k87/k83/k62/k63/k55/k57 retain publication, recovery, native and runtime evidence.
Neither valid bytes nor this redesign closes k86 or any ancestor.

## Decisions (running log)

- Verify-tier graph discovery and coverage both refuse the active incompatible
  generation. No project, generation or coverage was established; use bounded
  source reads of the named encoding and transaction artifacts without stopping
  another session.
- Application capture/encoding, cache-transition recovery and companion receipt
  admission have distinct evidence seams. Decompose, completing only application
  identity in this session. Preserve every original condition above; the later
  producers must supply transition models and receiver controls, with review
  before read-validation/allocation. No production adoption or parent close.

## Decomposition

custom-native-storage-application-k96 defines the host application binding and
canonical bytes, with custom-native-storage-application-k99 reviewing it before
its consumers. The binding is a label for a retained host application, not
socket-peer audit evidence or a successor's native completion witness.
custom-native-storage-cache-k97 retains all cache-hit success/interruption and
ownership-transition requirements above, using that reviewed binding. It cuts
its own review before custom-native-storage-receivers-k98 completes the bounded
companion receipt seam and the whole semantics reconciliation. k98 cuts its
same-stem review of the completed subtree, naming the contributing producers.
Every resulting integration precedes the next consumer. The original same-stem
review requirement is discharged through these actual producer handles, not a
review of this process brief. Neither k95 nor k91 consumes a partially completed
subtree. Every original condition above remains this node's obligation.

## Cache handoff

custom-native-storage-cache-k97 supplies an explicit preparation-only Cached
state in experimental format 3, using the reviewed complete application binding.
It defines live reuse, durable publication and retirement, cancellation,
invalidation, uncertain completion and same-boot successor handling. Finite
codec-backed ownership traces keep simulated native debt independent of call
return and exercise both old/new publication outcomes. They do not supply a
native witness, actual SQLite cache-transition fault injection, enrollment
exclusion or runtime-cost evidence. The frozen report retains prior controls.

custom-native-storage-cache-k101 reviews that candidate before
custom-native-storage-receivers-k98; any resulting integration also precedes
k98. k98 retains the companion receiver seam and whole-subtree reconciliation,
followed by its required review before k95 or k91 consumes the artifacts. This
parent and its ancestors remain live with the boundaries above intact.

Integration custom-native-storage-cache-k102 verifies unresolved stale-hit,
publication-cost, invalidation and receipt-outcome gaps. The coupled cache
policy/transition redesign is custom-native-storage-cache-policy-k103, inserted
before k98. It must cut its same-stem review ahead of k98; any integration follows
that review before consumption. The current format-3 experiment remains intact
as the baseline, with its limitations stated in both specs and the research.
k102 corrects mutation attribution and moves the cache alternatives to their
proper section; it does not adopt either zero-extra-commit representation or
waive a cache/outcome defect. k103 also owns the missing successor-authority
control and interrupted-policy costs. k98 retains its receiver seam and whole-
subtree reconciliation, and every downstream boundary above remains in force.
