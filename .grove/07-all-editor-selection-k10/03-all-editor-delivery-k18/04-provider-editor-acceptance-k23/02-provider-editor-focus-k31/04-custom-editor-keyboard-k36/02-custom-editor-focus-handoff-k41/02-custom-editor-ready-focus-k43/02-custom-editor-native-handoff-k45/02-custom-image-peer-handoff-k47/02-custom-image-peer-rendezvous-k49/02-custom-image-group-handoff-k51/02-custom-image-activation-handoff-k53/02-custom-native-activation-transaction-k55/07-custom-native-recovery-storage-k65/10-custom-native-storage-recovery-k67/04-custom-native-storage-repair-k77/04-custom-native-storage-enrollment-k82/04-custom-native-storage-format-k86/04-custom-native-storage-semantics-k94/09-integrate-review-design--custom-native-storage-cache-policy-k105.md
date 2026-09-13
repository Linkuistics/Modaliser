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
