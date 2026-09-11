# visualjj-delivery-baseline-k14


## Goal

Reconcile the released Grove cleanup baseline so the later VisualJJ installation
preserves the live configuration's existing operations.



## Context

Released commit `104b81d2` (in v4.4.0) owns the complete conditional cleanup
increment. The live screen uses `code:close-editor-if-missing!` and
`grove:task-path?`; this branch predates both. Installed app and extension
payloads are companion 1.1.0. Reuse that increment, excluding its historical
Grove files, and merge its docs with the current VisualJJ design.

## Done when

- The released source and test changes are present, preserving cleanup's
  clean-tab, local-file, missing-file, focus, and peer checks.
- The source and protocol documents agree about the existing cleanup method
  and the designed VisualJJ addition. Decision 10 remains intact.
- Cleanup, affected VSCode/Grove, configuration, extension, decision-free,
  and portable-surface checks pass. Verify the current live config and includes
  in an inert temporary environment, without loading live root.scm.
- No installed payload or live configuration changes. The subsequent leaf owns
  the VisualJJ binding, version bump, installation, and full GUI acceptance.

## Notes

Graph access failed before discovery with an incompatible active generation;
bounded direct source and jj history were used. Guest preflight succeeded for
owned clone `visualjj-k13`; it was stopped without running any app acceptance.

## Decisions (running log)

Reuse the released cleanup commit's exact code and tests rather than inventing
a second implementation or installing an older library under the live config.
Only documentation needs reconciliation with this branch's later VisualJJ design.

The copied live configuration loads with the reconciled libraries in a bare
SchemeEngine, with an isolated config directory, inert shell runners and no
socket pointer. No live root or keyboard action was evaluated. The restored
VSCode and Grove libraries also match the installed app's copies byte for byte.

## Verification

- Before source import, the released Swift cleanup tests failed on the missing
  task-path and composition operations (13 tests, 5 issues).
- After import, `npm test` passed all 80 extension tests.
- `swift test --filter 'ConfigDslTests|ModaliserAppsVscode|ModaliserToolsGroveLibraryTests|ModaliserVscodeGroveCleanupTests|JumpList|LocalBaselineValidationTests'`
  passed 174 tests in 12 suites, including example/default config loads and the
  copied live config. The one-off local validation test was removed afterward;
  the released regression tests remain. Its source and logs are in
  `/tmp/k14-LocalBaselineValidationTests.swift`, `/tmp/k14-swift.log`, and
  `/tmp/k14-npm.log` on this host.
- `scripts/check-decision-free.sh` and `scripts/check-portable-surface.sh`
  passed. SHA-256 verification covered Sources, Tests, extension source/tests,
  the temporary config/includes, Swift/npm manifests and lockfiles, tsconfig,
  and both check scripts before and after the run; every subject was unchanged.
- One bounded reviewer found no actionable issue in extraction or document
  reconciliation. Source and committed test changes match `104b81d2` exactly.
- `testanyware vm stop visualjj-k13 --json` confirmed `stopped: true`.
  No GUI acceptance was run. Installed bytes, active editor state, and live
  user configuration were not changed.
