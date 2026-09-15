# Repaired permission subject baseline

This is k200's independently replayable provenance and inert-control audit.
It preserves k178's complete evidence directory in `baseline/`, the two external
source replacements alongside it, and the rejected candidate build receipt in
`references/`. `copy-map.json` names every original and copied file with its
SHA-256 digest. The retained original `subject.json`, `build.mjs` and `verify.mjs`
are historical inputs: **do not execute those build/verification entrypoints from
this copy**. Their paths still describe their original experiment.

Run from the repository root:

```sh
node docs/research/custom-permission-row-evidence/repaired/run-audit.mjs --help
node docs/research/custom-permission-row-evidence/repaired/run-audit.mjs revalidate
node docs/research/custom-permission-row-evidence/repaired/audit-check.mjs
```

`run-audit.mjs freeze` creates the immutable `audit-run/` and `audit-result.json`
once. It audits the exact original/copy inventories, retained repaired source
replacement map and engine injection, the full current regular-file production
and dependency inventory recorded by k178, both available reference executable
hashes, and the six bootstrap files against both retained before maps. It runs
eight inherited control programs on a temporary copy, plus the audit's scratch
file controls, with exact command/output receipts and before/after digests.
The temporary copy may change only the declared seven control result files.
No application, GUI, permission probe against macOS, or guest is launched.

The exact-method programs cover native classification, worker/gate ownership,
stale/stop/unknown/self/missing refusal, tap cleanup, Escape, replay, source
arbitration, coherent raw witness traces and the inherited review mutations.
Their native/evaluator boundaries are inert doubles. The strict witness source
is unchanged. Synthetic success never establishes native qualification.

## Limits and next owner

The map and final result are trusted archive roots; hashes test consistency,
not authenticity. The historical build inventory excluded symlinks and `.git`
and `.build` subtrees. Compiler/SDK versions and location are recorded, without
an inventory of all SDK bytes. A missing temporary binary is reported as
unavailable, while a present mismatching binary fails. A sealed run's later
revalidation requires its original binaries still to exist unchanged.

No new candidate build or denial-delivery stream is claimed. `nativeAdmission`
and `nativeQualification` remain false. k201 consumes the audit, creates separate
instrumented copies under `repaired/`, and leaves this baseline and its receipts
immutable. It owns the full worker-to-source causal stream and consuming checker,
all rejecting schedules, the full candidate build, logging-overhead limits and
the final `../instrument-result.json` handoff to k192. Its build must recheck the
six bootstrap files on actual inputs; this audit cannot stand in for that check.
The original native acceptance criteria, setup/guest budgets and k197's final
reconciliation remain in force.
