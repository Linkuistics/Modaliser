# custom-native-storage-semantics-k94

## Goal
Reconcile the fixed format with cached accessibility preparation and the
companion's receipt state before allocation consumes it.

## Context
Integration custom-native-storage-encoding-k93 derives the transition and
identity gaps from k92's committed review. Read its classifications and the
current storage/transaction specs plus encoding experiment. The codec currently
requires Accounted preparation before focus, while a valid cache hit skips the
write. Application metadata capture has no canonical audit-token mapping.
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
