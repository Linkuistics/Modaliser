# custom-native-storage-cache-policy-k105

**Integrates:** custom-native-storage-cache-policy-k104

## Goal
Triage the findings of custom-native-storage-cache-policy-k104 against the
coupled cache publication, reuse and truthful-retirement candidate committed by
custom-native-storage-cache-policy-k103, and apply the real ones before
custom-native-storage-receivers-k98 consumes the design.

## Context
Read the review's findings from its own commit, by its handle; they are
anchored to commit c17bbf0's files, which the review's working tree equalled.
The reviewed artifacts are the cached preparation and Required transitions
sections of the storage spec, the preparation/route-check, time/cancellation,
recovery-decision and Alternatives sections of the transaction spec, the two
glossary entries, the encoding research note and its codec, cache model,
traces, verifier and frozen report. The reviewed k96/k99/k100 application
binding is consumed unchanged. The reviewer recomputed the MDLSTR04 vector with
OpenSSL, compared the report's subject and contract digests to the tree, and
compared case and control identities to the k102 report item by item; graph
tooling was unavailable to producer and reviewer alike.

## Done when
- Every finding is classified: applied, rejected with a stated reason, or a
  visible trade-off recorded where it lands. Rejecting a finding is a
  legitimate outcome and needs only its reason.
- Any change to the storage spec's transition roll-ups, the seeding or
  marker-ordering rules, the terminal-outcome rule or the specs' wording is
  reconciled across the storage spec, the transaction spec, the glossary, the
  research note and the executable representation, and the verifier's report
  is regenerated from frozen subjects. A change to accepted field combinations
  revises the format version and digest domain rather than reinterpreting
  version 4; k93's, k96/k100's, k97's and k103's case and control identities
  remain by name, with any retarget explained.
- The single-entry cache contract, deferred Cached publication, the separation
  of established reuse from initiation fencing and from seeding eligibility,
  the historical focus result, and the successor's lack of live cache, target
  and completion authority are preserved or their change is a stated trade-off.
- k98 still retains the companion receiver seam and the whole-subtree
  reconciliation; k95, k91, k87, k83, k62, k63, k55 and k57 retain read
  validation, allocation, publication, recovery, native and runtime acceptance.
  No parent closes on codec or trace evidence.
- Substantial redesign is externalised as a new producer review chain beside
  this leaf rather than absorbed here.

## Notes
This session may spend one narrow in-session reviewer. Do not infer a native
certificate from valid bytes or a passing trace, treat simulated request or
commit counts as native measurements, or grant a stored tag live cache or
target authority. The review also lists evidence limits that are not defects;
carry them forward rather than closing them here. The consumer k98's own
Context still names the k97 design; the k94 brief carries the current handoff.

## Decisions (running log)

- Read k104's findings from commit 31fc7b51 against c17bbf0. Verify-tier
  graph startup refuses the incompatible active generation; no project,
  generation or coverage is established. Use bounded reads of the named
  experiment and contracts; do not stop other graph sessions.
- Findings 1 and 2 are unclear/contradictory contracts: replace the standalone
  Cached roll-up with combined Arm/Receipt publication and remove impossible
  Full Cached/Absent from the recovery row. No accepted byte combination changes.
- Finding 3 is a real, previously unstated trade-off: retain the conservative
  single seeding point on uninterrupted known Accounted publication. This is
  simpler lifecycle policy, not a native correctness necessity; committed retry
  and resolved-new accounting remain ineligible. Price and exercise those
  storage-caused interruptions separately from user cancellation.
- Finding 4 is an omitted contract premise: consume a cold marker verdict only
  after successful, independently completed, known Accounted publication while
  live. Error preparation is accounted and retires as native-error without marker
  inspection. Publication latency spends the existing budget; expiry fences it.
- Finding 5 is an omitted normative evidence boundary: explicitly retain pending
  confirmation and stop-then-late-observation classification with k62/k57. The
  bounded cache model covers observe-then-stop only and cannot settle that case.
  Already-issued debt remains owned, and stored receipts remain immutable.
- Finding 6 is misleading evidence attribution: keep historical IDs and annotate
  their current obligations directly in the report, including the Absent case's
  absence of durable Cached provenance.
- Finding 7 is a real trade-off: compare next-explicit-selection cold escape
  with same-invocation cold fallback, including one failed selection after loss
  and alternating cold/hit refusal when the marker stays absent. Retain the
  one-time hit choice; no production policy or new ADR is adopted here.

- Final frozen verification passes 293 cases and all 45 assertion-specific
  mutations, with wrong-line/message controls rejected and Ruff/strict Pyright
  successful. All six subject and four contract digests match the final tree.
  Compared all 282 preceding cases and 45 controls by name, outcome and intended
  assertion; none removed or retargeted. Eleven added cases cover recovered
  accounting costs, cold marker ordering/error and persistent marker absence.
  Both legacy entries now carry current_obligation annotations in the report.
- No byte admission or digest-domain change, native behavior change, production
  adoption or new ADR. k94's handoff is reconciled; k98 remains live with the
  receiver seam and subtree reconciliation, so k94 and every ancestor stay open.
  Native certificates, SQLite cache-transition faults, timing/persistence and
  companion/runtime acceptance remain outside this finite experiment.
