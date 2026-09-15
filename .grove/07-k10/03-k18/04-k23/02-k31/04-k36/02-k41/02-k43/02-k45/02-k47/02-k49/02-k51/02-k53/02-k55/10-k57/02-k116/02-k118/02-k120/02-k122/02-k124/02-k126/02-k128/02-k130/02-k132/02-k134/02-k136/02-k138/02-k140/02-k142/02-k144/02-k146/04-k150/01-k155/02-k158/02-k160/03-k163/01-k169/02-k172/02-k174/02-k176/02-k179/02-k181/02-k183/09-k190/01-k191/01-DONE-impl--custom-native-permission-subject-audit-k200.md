# custom-native-permission-subject-audit-k200

## Goal
Deliver a replayable offline audit of the copied repaired subject and its retained build/bootstrap provenance, with the existing inert controls passing on those exact bytes. No guest or new candidate build.

## Done when
- Preserve a complete immutable k178 copy under docs/research/custom-permission-row-evidence/repaired/baseline, plus both external source replacements and the rejected candidate build receipt. Map every copied file to its original path and digest.
- Audit the complete copy, original inputs, retained replacement map, engine injection, executable availability/digest and six bootstrap files against both retained before maps. Distinguish unavailable temporary executables from an actual byte mismatch; no unavailable binary is qualified.
- Reject changed/missing/extra copied files, replacement drift, bootstrap mismatch, dependency drift and executable mismatch in scratch fixtures. Retain the initial failing test and final per-control outcomes.
- Run all eight inherited control programs on temporary copies of the frozen baseline, including unchanged strict witness coherent raw fixtures. Preserve exact commands, outputs and before/after input digests; never rewrite predecessor receipts.
- Publish audit-result.json and a short reproduction guide with nativeAdmission=false and nativeQualification=false. k201 owns the causal instrument and full new build; no instrument-result.json is published prematurely.

## Implementation plan
1. Copy the retained subject and map original-to-copy paths; preserve the original build/subject files as provenance, never execute their build/verify entrypoints from the new location.
2. Write scratch-tree positive/rejecting audit controls and observe failure before implementing the auditor.
3. Implement the read-only auditor and run it against the real copy and retained build inputs.
4. Freeze all run inputs, run copied inert controls sequentially in an isolated temporary directory, retain receipts, compare the complete after inventory and publish the audit result.
5. Document the bounded handoff, retire this child and seal its jj change. Leave k191 live through k201.

## Decisions (running log)
- Use the existing reviewed experiment design and approved offline seams. No new product behavior or requirements interview is needed. Audit source copies remain frozen in baseline/; k201 creates instrumented copies separately so this result stays replayable.

- The immutable copy map covers 64 original/copied pairs, including all k178 files, the two external source replacements and the rejected build receipt. Both reference executables exist and match their retained hashes. The full repaired before/during/replacement inventory and all six bootstrap files agree with current inputs and both retained bootstrap maps.
- The initial audit false result and missing failed-tool receipt each produced retained red controls. The final audit rejects extra original/copy files, missing/changed bytes, duplicate copies, source/dependency drift, missing bootstrap, mismatching retained maps/replacements and executable drift. An unavailable temporary binary is explicitly distinguished from a mismatch; neither authorizes native admission.
- One fresh-context reviewer found the failed-tool receipt ordering gap, classified valid/actionable and resolved by saving each receipt before checking success. The exact runner's process-boundary failure control now retains the failed status/stdout/stderr and publishes no passing result. This mechanical fix has executable coverage; no second reviewer.
- All eight inherited control programs pass on temporary copies, including nine native-classification cases, worker/gate and tap cleanup counter-controls, Escape/replay, source arbitration, seven exact-method witness schedules, thirteen corrupted-witness controls and the inherited review controls. The unchanged strict witness is exercised on coherent raw synthetic fixtures; no native qualification follows.
- audit-result.json freezes 2,584 named inputs before/after and binds 25 receipts for 15 successful commands (five toolchain queries, two audit controls, eight inherited controls). Read-only revalidation passes. Source/SDK coverage limits and trusted receipt-root assumptions are explicit in README.md. Production inputs and predecessor copies remain unchanged.
- Tier 2 graph generation 2026-09-15T11:56:09Z is available. All 128 original/copied evidence paths and the new auditor/bootstrap paths were coverage-checked: no recorded gaps; new files and several non-code paths are not tracked. Direct source reads, complete filesystem enumeration and per-path byte digests supply the evidence where graph freshness is unavailable. No exhaustive graph or native call-chain claim is made.
- k191 remains live through k201. The copied baseline has no new denial-delivery stream or new full candidate build; k201 owns both with its consuming checker and final instrument-result.json. No guest, reservation, native qualification, acceptance waiver or parent closure occurs here.
