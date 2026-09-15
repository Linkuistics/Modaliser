# custom-native-permission-helper-capture-k218

## Goal
Repair the copied guest helper's capture receipt path before k217 consumes it,
with executable inert launcher/capture controls and preserved predecessor bytes.

## Context
k213 found an apparent out-of-scope defect in frozen tools/helper.mjs capture:
after screencapture returns, it references operation, sequence and stderrPath
from the separate native() function. These are not in capture's scope. Also
capture errors are caught/journaled by the controller while the CLI's local
evidenceComplete variable is never set false. Reproduce and triage these exact
claims rather than assuming the documentation proves capture behavior.

## Done when
Copy before repair; preserve k207/helper-result and native/composition receipts.
Exercise successful and failed capture through the actual copied launcher with
inert executable seams, never the host desktop. Ensure responsible capture
failure reaches the CLI result, while declared semantic steps and native prefix
classification retain their documented behavior. Consume k213's copied complete-
ancestry controller in the new launcher and verify all controller requests use
it. Freeze runnable inputs/results and hand the checked launcher to k217. No
guest, reservation or admission; responsible-process native permission/content
validation remains k192's runtime obligation.

## Decisions (running log)

- k248's retained diagnostic replay reproduces the scope error and stale outer
  evidence flag. Tier 2 graph generation 2026-09-15T18:50:30Z reports matching
  metadata with no recorded gap on helper/controller/classifier; exact-path
  structural search finds no functions, so direct source is the evidence.
- Copy the launcher into tools/helper-capture before repair and import unchanged
  k213 composition/settings-helper.mjs and the original native classifier.
  Retain semantic continuation after capture failure, but report incomplete
  evidence in both CLI JSON and result.json. This is the already mandated repair.
- Plan: exercise the full launcher in fresh Node processes with an explicit
  test-only preload that confines subprocesses to inert Node executables; retain
  failing original controls, then successful/failed capture, nested prompt
  ancestry, every CLI mode and native prefix outcomes. Freeze source, predecessor
  receipts and runnable test inputs before/after; replay named outcomes. No GUI,
  native permission validation, guest, reservation or admission.
- Both full-launcher tests failed against the original for the expected capture
  error and true evidence flag, then passed against the copied launcher. The
  repair consumes the controller's capture-failed journal event so thrown spawn
  errors as well as returned failures reach the CLI without changing continuation.
- Exact k213 --verify replay passed (35 positive requests, 94 rejecting controls,
  14 historical gaps), including its existing predecessor revalidation. Native
  admission/qualification remain false.
- The one bounded fresh review found an actionable control gap: expected capture
  failures were derived from observed captures, allowing an omitted prompt
  capture to pass. Added independent capture counts/order and missing-capture
  mutants, plus press and select prefix cases. The fix is discharged by the
  executable seam; no second reviewer is needed. Review reported no remaining
  production finding.
- Final retained helper-capture-k218 controls passed all 35 named outcomes;
  exact --verify replay matched item by item at
  /var/folders/z1/nw_wk3gj3hqchs4_73xrf2dw0000gn/T/k218-replay-eKS59D/evidence.
  The anchor freezes 84 input subjects before/after and 982 output files. Both
  focused regression tests pass. jj diff shows no frozen predecessor changes.
- k217 and k249 now carry the exact launcher/import/receipt handoff. k249 remains
  live beside this leaf, so k247 and all environment ancestors remain open.
  This repair needs no ADR change: semantic continuation, native qualification
  boundaries and the live-state/no-crash-recovery decision are preserved.
