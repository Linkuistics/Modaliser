# custom-native-permission-helper-guards-k211

**Integrates:** custom-native-permission-helper-guards-k210

## Goal
Triage the k210 review of the extracted native mutation-guard controls and
apply the findings that are real, before
custom-native-permission-row-instrument-k209 consumes the checked root as its
native-guard evidence.

## Context
Read the k210 leaf's findings from its own commit and the producer commit of
custom-native-permission-helper-guards-k208. The k207 helper stays frozen:
SettingsAX.swift, HELPER.md and every other helper-result.json input keep their
bytes, and receipts-k207 stays immutable. NATIVE-GUARDS.md and
check-native-guards.mjs are inputs of the k208 root, so any edit to either
requires a fresh receipt root, named in the document before the run;
native-guards-k208/ stays immutable. The retained real pane is line 384 of
docs/research/custom-permission-entry-history-evidence/procedure/actions.jsonl.
No guest, AX operation, candidate or production app may run.

## Done when
- Each k210 finding is classified (applied, rejected with reason, or deferred
  to k209 with the obligation named) in this leaf's running log.
- Applied changes keep the extraction verbatim, every existing positive and
  rejecting case with its exact reason, and every mutant's discrimination; any
  new root passes its own `--verify` and revalidates k207 and k203 before
  building, and the document names the root k209 must consume.
- No native admission, qualification, feasibility or k205/k192 closure follows;
  nativeAdmission and nativeQualification remain false; no slot is reserved.

## Notes
The review's own body carries the finding list; this leaf's charter is the
triage, so rejecting a finding with a stated reason is a legitimate outcome.

## Decisions (running log)

- Verified k210 against its own commit db240c28 and k208's retained root;
  original verification passes all 44 exact cases and ten mutants. Tier 2 graph
  discovery returned no symbols in the tools scope (generation
  2026-09-15T13:44:28Z); coverage reports changed/untracked metadata for the new
  instrument files, so findings are grounded in direct source reads.
- Finding 1 applied: retain the inherited exact-input inventory, document the
  original-host external-file precondition and report changed/missing/added paths
  instead of a whole-object diff. Do not weaken causal input binding.
- Finding 2 deferred explicitly to k209: cross-layer shape agreement requires
  controller-generated requests and a mapped retained line-384 tree where fields
  exist. This root shares fixtures only between extracted guards and mutants;
  the document will state that limit. The helper remains frozen.
- Finding 3 applied: pin accepted truncated Remove and empty Add parent chains
  and equality when the ancestor role is absent on both sides. Full-chain
  construction remains settings-helper.mjs walk's responsibility.
- Finding 4 accepted as a visible coverage trade-off: retain all ten mutants and
  document block-level Add/Open mutation plus the four unmutated guards.
- Finding 5 applied: add sibling selected rows with the exact changed-row-selection
  refusal; retain the nested case for deterministic mutant discrimination.
- Finding 6 applied: narrow the closure statement and explain why HELPER.md's
  frozen bullet stays unchanged. k209 still owns full-chain composition and
  cross-layer controls. No helper, candidate, admission or native behavior changes.
- Implement these bounded repairs, freeze NATIVE-GUARDS.md naming native-guards-k211
  before building, then build and verify that fresh exclusive root. Preserve
  native-guards-k208 and receipts-k207 byte for byte. No ancestor closes while
  k209 remains live; no ADR decision changes.

- Verification: the inventory diagnostic control failed before repair because
  structured paths were absent, then changed/missing/added inventory mutations
  each returned exit 1 with the exact expected path lists. These were disposable
  manifest-only controls; no retained root or external binary was altered.
- native-guards-k211 build and its own --verify both pass 48 exact cases and all
  ten mutants. The original 44 fixture requests/reasons compare unchanged item
  by item; guards.swift is identical to k208. The build retained successful k207
  helper (48 controls) and k203 causal (12 programs) revalidation before compiling
  the extracted guards. Inputs-before and inputs-after match.
- Final diff is confined to this leaf, NATIVE-GUARDS.md, the runner, the fixture
  generator and the new receipt root. Frozen k207 inputs, receipts-k207 and
  native-guards-k208 remain unchanged. nativeAdmission=false,
  nativeQualification=false and guestSlotsReserved=0. k209 remains live; no
  k205/k192 closure, feasibility claim or native slot follows.
