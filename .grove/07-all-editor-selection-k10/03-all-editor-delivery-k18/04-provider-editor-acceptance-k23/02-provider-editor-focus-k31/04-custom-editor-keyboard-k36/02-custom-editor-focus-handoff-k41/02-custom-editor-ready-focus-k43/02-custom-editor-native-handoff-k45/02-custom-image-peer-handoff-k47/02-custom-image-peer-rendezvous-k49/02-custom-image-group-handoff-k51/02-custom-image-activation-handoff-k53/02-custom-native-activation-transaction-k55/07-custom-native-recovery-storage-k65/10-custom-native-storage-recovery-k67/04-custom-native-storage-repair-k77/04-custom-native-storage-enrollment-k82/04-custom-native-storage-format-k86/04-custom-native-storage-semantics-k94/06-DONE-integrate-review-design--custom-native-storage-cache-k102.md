# custom-native-storage-cache-k102

**Integrates:** custom-native-storage-cache-k101

## Goal
Triage the findings of custom-native-storage-cache-k101 against the cached
preparation design committed by custom-native-storage-cache-k97, and apply the
real ones before custom-native-storage-receivers-k98 consumes the design.

## Context
Read the review's findings from its own commit, by its handle; they are
anchored to commit 9797132's files. The reviewed artifacts are the cached
preparation sections of the storage and transaction specs, the glossary entry,
the encoding research note and its codec, cache model, traces, verifier and
frozen report. The reviewed k96/k99/k100 application binding is consumed
unchanged. Graph tooling was unavailable to both producer and reviewer; the
reviewer recomputed the digest vector with OpenSSL and compared the report's
subject digests to the tree.

## Done when
- Every finding is classified: applied, rejected with a stated reason, or a
  visible trade-off recorded where it lands. Rejecting a finding is a
  legitimate outcome and needs only its reason.
- Any change to the hit path's durable transitions, the cache invalidation
  triggers, the retirement outcome rule or the specs' wording is reconciled
  across the storage spec, the transaction spec, the glossary, the research
  note and the executable representation, and the verifier's report is
  regenerated from frozen subjects. A change to accepted field combinations
  revises the format version and digest domain rather than reinterpreting
  version 3; k93's, k96/k100's and k97's positive controls remain by name.
- The single-entry cache contract, the separation of a skipped write from
  Accounted and NotIssued, and the successor's lack of live cache, target and
  completion authority are preserved or their change is a stated trade-off.
- k98 still retains the companion receiver seam and the whole-subtree
  reconciliation; k95, k91, k87, k83, k62, k63, k55 and k57 retain read
  validation, allocation, publication, recovery, native and runtime acceptance.
  No parent closes on codec or trace evidence.
- Substantial redesign is externalised as a new producer review chain beside
  this leaf rather than absorbed here.

## Notes
This session may spend one narrow in-session reviewer. Do not infer a native
certificate from valid bytes or a passing trace, treat simulated request counts
as native measurements, or grant a stored tag live cache or target authority.

## Decisions (running log)

- Bootstrapped the mandated live integration on an empty jj change following
  review commit cf92debd. Read that commit's findings against the named source,
  the root-to-leaf briefs and cited ADRs. Verify-tier graph discovery and coverage
  both fail at startup with the incompatible active-generation diagnostic; no
  project, generation or coverage is established. Use bounded source reads of
  the cache model, tests, verifier and specifications without stopping sessions.
- Finding 1 is a real conditional liveness issue: equal live capture does not
  observe loss of target preparation, and marker refusal preserves a hit. The
  model has no target-state-loss event. Frequency is unmeasured; a guaranteed
  real-world infinite loop is not established. An explicit retry escape is needed.
- Finding 2 is a real design-comparison gap. Cached/Absent and Absent/Absent
  supply the same no-new-write recovery permission; the separate hit publication
  adds a durability barrier before marker inspection. Both proposed zero-extra-
  commit shapes deserve comparison, but their full correctness is not proved
  by this review. Changing the hit transition and accepted field domain is
  substantial redesign, externalised to a producer before k98, with review
  required before consumption. No format alternative is adopted here.
- Finding 3 is a real unpriced policy trade-off plus an unclear refusal contract.
  cancel clears the entry even during receipt reclamation; the policy-count
  trace contains only uninterrupted selections. Narrowing invalidation changes
  live authority and must be designed with finding 1's stale-hit escape and
  finding 2's revised publication boundary. Retain sticky initiation fencing;
  do not assume it requires clearing a previously established cache.
- Finding 4 is a real outcome-contract gap. After observed/accounted focus and
  a no-commit receipt, finish cancels and retire rejects focus-observed; the
  trace then chooses cancelled. A committed receipt is already immutable.
  The redesign must distinguish fencing new work from preserving a previously
  observed result, with an assertion and mutation for that exact no-commit path.
- Finding 5 is a real evidence gap, not a demonstrated successor safety defect.
  The stored-label mutation tests cache emptiness; arm_focus is also stopped by
  sticky cancellation before its executor/capture checks, so its refusal does
  not isolate executor authority. The producer must add a discriminating control
  against reconstruction of live authority from stored fields. Correct the
  research's format-versus-cache mutation attribution here and state its limit.
- Finding 6 is an actionable placement defect. Move the comparison to
  Alternatives considered and label the separate commit as the current
  experimental choice with unresolved alternatives, not a justified adoption.
  Keep the coupled redesign visible in specs, glossary, research and k94's brief.
  The reversible, unadopted candidate fails the ADR three-part test; no ADR is
  added or superseded. No in-session reviewer is needed for this bounded triage.
- Created custom-native-storage-cache-policy-k103 directly before k98. It owns
  findings 1–4's coupled redesign and finding 5's missing authority control,
  with a same-stem review required before k98 consumes it. Findings 5's attribution
  and 6's placement are repaired here; the research also now states the actual
  current verification totals and the policy trace's uninterrupted scope.
- Regenerated verification.json with verify_format.py: 234 cases and 36
  assertion-specific mutations pass, including wrong-line/wrong-message controls;
  Ruff check, Ruff format and strict Pyright all exit 0. Compared every named
  case and control with the preceding committed report, not just totals. The
  six subjects (codec, format tests, cache model, cache tests, verifier and
  Pyright configuration) match their before/after and prior digests; the regenerated
  report is unchanged. No executable behavior or format domain changed. Checked
  the cited local anchors and the live sibling order k102, k103, k98.
  k94 has live redesign and receiver work, so no parent-chain close is due.
