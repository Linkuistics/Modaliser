# custom-native-storage-encoding-k93

**Integrates:** custom-native-storage-encoding-k92

## Goal
Triage the findings of custom-native-storage-encoding-k92 against the fixed
native-storage encoding committed by custom-native-storage-encoding-k90, and
apply the real ones before custom-native-storage-allocation-k91 consumes the
format.

## Context
Read the review's findings from its own commit, by its handle; they are
anchored to commit 3a27937's files. The reviewed artifacts are the fixed
format section of the storage candidate, the transaction spec's receipt and
preparation text, the encoding research note and its codec, tests, verifier
and report. Graph tooling was unavailable to both producer and reviewer.

## Done when
- Every finding is classified: applied, rejected with a stated reason, or a
  visible trade-off recorded where it lands. Rejecting a finding is a
  legitimate outcome and needs only its reason.
- Any change to the format, its transitions or the transaction's preparation
  and receipt text is reconciled across the storage spec, the transaction
  spec, the glossary, the research note and the executable representation, and
  the verifier's report is regenerated from the changed subjects.
- k91 still retains every peak journal, allocator and seal-pair obligation;
  k87, k83, k62, k63, k55 and k57 retain publication, recovery, native and
  runtime acceptance. No parent closes on codec evidence.
- Substantial redesign is externalised as a new producer review chain beside
  this leaf rather than absorbed here.

## Notes
This session may spend one narrow in-session reviewer. Do not infer a native
certificate from valid bytes or an encoding flaw solely from a k91 premise.

## Decisions (running log)

- Read k92 findings from commit 9b44a680 against the named k90 artifacts.
  Verify-tier graph startup refuses the active incompatible generation; no
  project, generation or coverage is established. Use bounded source reads.
- Finding 1 is a real transition gap, and finding 2 is an undefined application
  evidence domain. Choosing a cache disposition changes crash/retirement rules;
  choosing its application identity changes the byte contract. Externalise that
  coupled redesign as a producer with required review before k91. Do not invent
  Accounted evidence or silently remove the transaction cache optimization.
- Findings 3, 4 and 10 are reproducible test gaps in existing accepted behavior.
  Add positive multi-record and Waiter controls and semantic receipt equality
  controls here, with discriminating mutations; no format transition changes.
- Finding 5 is a real seam issue. Remove the storage spec's duplicate receiver
  policy and point to the transaction table; assign the executable receiver-state
  split to custom-native-storage-semantics-k94 with findings 1/2. A host
  LocalRetired key still cannot produce a receipt. This integration does not
  silently reinterpret its host phase as companion authority.
- Finding 6 is a contract/evidence gap: the experiment injects no hot journal,
  and its second page_size call does not prove recovery occurred. Do not adopt
  the reviewer's unexecuted exact pragma-order explanation. Qualify the claim
  and record the preflight partial-page refusal cost now; assign explicit
  recovery/read ordering and discriminating controls to
  custom-native-storage-read-validation-k95, with review before k91. k83 keeps
  actionable boot/repair policy; no permanent-refusal waiver.
- Finding 7 is an unclear contract, repaired in place: NativeQuiescent is a
  redundant structural tag, not a native witness. Retain the closed domain as a
  visible provisional trade-off; k62 may require a versioned format revision
  once it establishes native result classes. No witness is inferred from bytes.
- Finding 8 mixes a real reporting gap with a visible scope trade-off. The
  verifier now records Ruff/format/strict-Pyright commands and outcomes. Retain
  byte-hash case identities and general refusal assertions, explicitly limiting
  those to rejection rather than guard attribution or exhaustive enumeration.
  The named mutants retain exact case/message/line matching; new immutable
  outcome conflict additionally asserts its precise InvalidFormat reason.
- Finding 9 is accepted only as a conditional experiment trade-off: shape and
  fetch are separate statements, but the explicit sole-owner/no-foreign-writer
  premise excludes the proposed race. The reader is not an exclusion detector.
  State this at the decode contract and evidence boundary; k87 retains the
  actual exclusion proof and k95 must reassess a coherent read snapshot.
- Finding 10 is applied with both learned-activation and no-activation Waiter
  LocalRetired positive controls. Findings 3/4 are applied with three accepted
  two-record images, semantic JSON equality and valid conflicting outcome.
  New private mutations contest multi-record over-refusal, Waiter over-refusal,
  byte equality and ignored immutable outcome. Existing format rules unchanged.
- k94 and k95 are new producer-review chains beside this integration, ahead of
  k91, not unreviewed redesign absorbed here. Their producers must cut same-stem
  reviews before their consumers. k86 remains live, with every original peak
  bound and k87/k83/k62/k63/k55/k57 ownership retained. No storage ADR is earned:
  this unadopted format remains reversible; the eventual adoption agreement
  still owns the durable storage/recovery trade-off. No in-session reviewer used.
- Verification: the completed frozen-subject verifier passes all 125 collected
  cases and kills all ten mutants at their exact case/message/line. Ruff,
  formatting and strict Pyright pass and are recorded in verification.json.
  A separate report check matches all four current subject digests and every
  reported pass/control. The initial quality runs exposed formatting/import
  classification and Pyright interpreter configuration; those were corrected
  before the final measurement. No production or GUI tests are claimed.
- Retirement check: k94, k95 and k91 remain live under k86, so there is no parent
  closure/cascade. All ten findings have a disposition above; substantial changes
  are externalised, conditional costs are visible, and the independent evidence
  repairs and report are complete for this integration.
