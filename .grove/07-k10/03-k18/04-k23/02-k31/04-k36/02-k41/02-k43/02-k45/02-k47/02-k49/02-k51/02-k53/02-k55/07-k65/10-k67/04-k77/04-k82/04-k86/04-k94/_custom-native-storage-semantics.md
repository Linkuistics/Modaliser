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

custom-native-storage-cache-k97 supplied the format-3 Cached baseline; k101
reviewed it and k102 classified the policy, outcome and evidence gaps.
custom-native-storage-cache-policy-k103 now supplies the coupled format-4
candidate: a hit publishes Cached with focus Arm or terminal Receipt, established
reuse survives cancellation/storage failure, hit/marker absence enables a later
cold selection, and a live historical focus observation survives failed receipt
publication. Application binding remains the reviewed k96/k99/k100 contract.

The codec-backed traces count native preparation requests and durable commits
separately, exercise old/new images and successor recovery, and isolate outcome
loss/fabrication and stored-label native authorization. They remain finite
simulations with supplied native certificates, exclusion, join and seal premises,
not native timing, actual SQLite cache-transition fault injection or runtime
adoption. Format 4 rejects earlier versions unchanged; the frozen report retains
the prior case/control identities and explains policy-control reinterpretations.

custom-native-storage-cache-policy-k104 reviewed the candidate; integration
custom-native-storage-cache-policy-k105 corrects the transition roll-ups, states
cold marker consumption after successful known accounting, and visibly retains
and prices the conservative no-seeding-after-fence policy. Legacy report IDs
carry their current obligations. The stale-hit alternative is compared explicitly.
Pending confirmation and stop-then-late-observation classification are normative
prerequisites retained with k62/k57; the observe-then-stop traces do not decide
them. No accepted byte combination or format-4 digest domain changes.
custom-native-storage-receivers-k98 consumes this reconciled cache contract.
k98 retains the companion receiver seam and whole-subtree reconciliation, followed
by its required review before k95 or k91 consumes the artifacts. All original
completion criteria and downstream publication/recovery/native/runtime boundaries
above remain in force. Neither this node nor any ancestor closes on this experiment.

## Completed semantics candidate audit

custom-native-storage-receivers-k98 supplies the three design slices, reviewed
by k106 and reconciled by k107. This audit concerns their conditional design
deliverables; it supplies no native/runtime acceptance.

| Original condition | Delivered candidate and remaining boundary |
|---|---|
| Representable cache hit, focus, cancellation, invalidation, uncertain storage and successor recovery; compare caching with policy changes | k97 and the reviewed k103/k104/k105 policy retain format-4 Cached publication with focus Arm or Receipt, independent write debt, live reuse and historical focus outcome. Codec-backed traces cover success and old/new interrupted images and price alternatives. k62/k57 still own pending confirmation, stop-then-late-observation classification and real native timing/certificates. |
| Canonical application lifetime domain distinct from peer evidence | k96/k99/k100 define original-executor capture ordinals, complete-binding equality and canonical padding. Existing binding/capture controls remain; truthful AppKit observations, retained-side changes and host allocator lifetime remain actual runtime premises. Stored labels confer no successor target authority. |
| Typed receipt domain/equality separate from receiver admission | k98 supplies the independent Receipt/ReceiptTuple codec and explicit host projection. The companion fixture owns two descriptors, one history cell and its pending command; positive duplicates, immutable conflicts, first unattached/foreign/absent receipts, retained capacity and successor isolation are tested without a host phase standing in for a descriptor. The transaction table states admissibility, ticket-ordered finalization and retained-only duplicate acknowledgement; the live-outcome premise is explicit. |
| Model changed ownership and reconcile durable/current representations | The receipt fixture exercises six receipt/command/waiter orderings plus supersession, attachment during drain and one-shot initiation. The admission model additionally checks first-old-receipt history ordering, alongside the existing late-drain rule. Storage/transaction/window-parts specs, glossary, research and model README describe the same rule. Byte format, native certificate and cross-boot premises remain distinct. |
| Preserve controls, freeze reports and review before consumption | The encoding verifier inventories the original application/cache/format controls plus the new receiver cases, and hashes executable and contract subjects before/after. The separate admission verifier retains its earlier cases and mutations. k98 cuts its same-stem review naming k96/k97 and the subsequent k103 policy; any integration precedes k95/k91. |

No production adoption or implementation planning is earned. k95 retains
hot-journal/read ordering and partial-page availability; k91 retains peak
journal/allocator/original-and-seal-pair bounds; k87 retains first enrollment,
registration, exclusion and publication; k83 retains boot rollover and repair.
k62/k63 and k55/k57 retain native, command-confinement and actual-companion
keyboard evidence. Valid codec bytes do not close any of those obligations.

custom-native-storage-receivers-k106 completes the required review of k98 and
its contributing k96/k97/k103 artifacts. Integration k107 resolves its five
findings, preserves the format-4/receipt-1 domains and host projection, and
labels host-unreachable robustness inputs separately from the legal capacity
trace shared with Quint. The reports retain all prior named identities and add
five Python cases, six isolated controls and one Quint trace: 358 cases/62
mutations and 48 admission traces/24 mutations. Both simulations retain the
same witnesses item by item.

The five original design conditions are discharged by the reviewed application
binding, cache policy, receiver contract and their reconciled representations.
On k107 retirement this node has no live work; promote the conditional contract
to k86 for k95/k91. This closes the semantics design only after review and
integration, not on codec/model evidence alone. No storage, enrollment, native
or runtime acceptance condition in an ancestor is closed.
