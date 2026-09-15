# custom-native-permission-settings-helper-k207

**Integrates:** custom-native-permission-settings-helper-k206

## Goal
Triage the k206 review of the offline Settings helper and apply the findings
that are real, before custom-native-permission-row-consumer-k205 builds on it.

## Context
Read the k206 leaf's findings from its own commit and the producer commit of
custom-native-permission-settings-helper-k204. The k192 node brief preserves
every original obligation; item 2 and the helper/consumer boundary bind this
work. All artifacts stay under docs/research/custom-permission-row-evidence/tools.
Re-run check-helper.mjs into a fresh receipt root after any change and re-root
helper-result.json on it; the retained receipts-k204 root stays immutable.

## Done when
- Each k206 finding is classified (applied, rejected with reason, or deferred
  to k205 with the obligation named) in this leaf's running log.
- Applied fixes keep the one-mutation rule, the 15-second step, the
  1,200-node/depth-24 guards and the no-fallback contract, with a control for
  each behavioural change and the retained line-384 tree still grounding the
  fixture.
- No guest, native feasibility or native qualification claim; nativeAdmission
  and nativeQualification remain false; no slot is reserved.

## Decisions (running log)

- Verified the review from commit 8486033f against producer 02f1336a. Graph
  generation 2026-09-15T12:34:25Z has no helper symbols and reports these exact
  files not_tracked; full direct source reads supply the evidence.
- Findings 1–3 are real issues: enabled gates presses, not settable selection;
  expected publication transitions need bounded read-only polling; Later follows
  a checkbox press, including add only when enabling is needed. Repair these
  with delayed-transition and branch controls without retrying any mutation.
- Finding 4 is a real trade-off: preserve whole-tree rediscovery and explicitly
  count snapshots, journal durations, and require k205 to qualify cadence before
  measurement. No native timing claim follows from offline controls.
- Finding 5 is real: classify native prefixes and returned AX errors, including
  returned-success followed by process failure; no error proves no side effect.
- Finding 6 is partly actionable: record capture failure without interrupting
  an already-entered sequence. k205 must verify responsible-process capture
  permission and image content; process exit zero alone is not usable evidence.
- Finding 7 is real but deferred to k205: extract and execute pure native stale
  target/parent/Remove/Add/Open guards against shared fixtures before admission.
  This leaf repairs the selection predicate in both layers; a compile alone
  cannot qualify the remaining native guard logic.
- Findings 8–10 are real: exact control reasons and reproducible mutation
  evidence, selectable-role picker filtering and meaningful parent binding,
  plus boolean checkbox normalization with rejecting unknown-type controls.
- Finding 11 is a real provenance limit: document strict AX enumeration and
  unproved build reproducibility; k205 freezes the actual binary, SDK/toolchain
  and trust/capture evidence. These obligations precede any native admission.

- Applied findings 1–3, 5, 8–10. Eleven new initial regression cases failed
  on the original controller for the expected reasons, then passed after repair.
  Added delayed prompt appearance/dismissal, exact rejecting reasons, invalid
  checkbox types and the retained 37 disabled rows as controls. Native exposure
  validation now precedes the native-enter marker so refusal classification is
  meaningful. The native guard extraction in finding 7 remains explicitly with
  k205, alongside its already-owned continuous monitor and complete admission.
- Applied the evidence/reporting portion of 4, 6 and 11 in source and HELPER.md.
  Capture command errors preserve the declared sequence and mark incomplete
  evidence. Capture content, native cadence, AX trust/strict enumeration and
  exact binary/toolchain freeze are named k205 prerequisites, not native claims.

- Fresh receipts-k207 passes all 48 semantic controls, seven prefix cases,
  the exact installed-identity mutant rejection, Swift build and native clock.
  Swift formatting and helper syntax checks pass. helper-result.json now roots
  the repaired inputs and fresh receipt set; receipts-k204 is unchanged.
  No guest or slot was allocated and both native flags remain false. No ADR
  change is warranted: these are offline helper repairs and explicit limits.
  k192 retains live k205, so this retirement closes no parent node.
