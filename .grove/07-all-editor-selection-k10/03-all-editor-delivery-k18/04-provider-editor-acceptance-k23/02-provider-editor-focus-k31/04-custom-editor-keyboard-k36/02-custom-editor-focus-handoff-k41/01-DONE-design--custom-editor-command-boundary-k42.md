# custom-editor-command-boundary-k42

## Goal
Establish the native command-completion boundary for custom image selection,
test the immediate native-focus hypotheses through the overlay, and record the
resulting handoff constraints in the current design.

## Context
Consume k40's discriminating image evidence. This is the first increment of
custom-editor-focus-handoff-k41; readiness and target-focus design remain with
custom-editor-ready-focus-k43 if command completion does not suffice.

## Done when
- Exact native IDs and runtime custom viewType are recorded in an owned clone.
- Fresh terminal controls, saved selectors, and visible Space effects distinguish
  native navigation, explicit group focus and actual-overlay paths.
- Immediate pre/post-navigation focus hypotheses are tested on repeated hidden
  content without adopting a delay, waiver or unproved mechanism.
- Durable evidence and the current spec state the established boundary, remaining
  uncertainty, ownership/cancellation constraints and next design question.
- Source and tested-byte identities are retained, metadata verification passes,
  and only the owned clone is stopped.

## Decisions (running log)
- The exact-command observer exposed terminal forwarding of the initial diagnostic
  F9 key. Correct the guest-only skip-shell settings and exclude setup attempts.
- Original and logging-only next-in-group reproduce missing Space scrolling.
  Runtime input is TabInputCustom with viewType imagePreview.previewEditor.
- A completion-focus call passes only the first tested hidden selection after
  reload and fails on the next hide/show. Prefocus before navigation fails both
  tested hidden selections. Neither experiment qualifies as a production remedy.
- Public command settlement is not an inner-focus acknowledgment. Preserve the
  existing selector, one-command worker and cancellation contract while k43
  establishes target/readiness evidence and default-key behavior. No ADR is earned:
  no hard-to-reverse mechanism has been selected.
- TestAnyware sometimes times out after returning complete data. Retain those
  envelopes; later probes use uniquely labelled response files to establish the
  read boundary independently of process-exit reporting.
- One fresh-context reviewer examined the research, spec constraints, experiment
  recipe, metadata verifier, command logs and linked screenshot pairs, finding
  no material issues in that bounded scope. No second reviewer or review leaf.
- Metadata verification passes for 11 trials, 157 unchanged guest inputs per
  experimental stage, 57 unchanged original local inputs and 33 matching original
  companion files. A stale sample-label mutation in a separate copy is rejected.
  The owned clone is stopped; the remaining design stays in k43.

## Notes
Deliverables: docs/research/custom-editor-command-boundary.md, its evidence
directory, and the custom-focus constraints in docs/specs/vscode-window-parts.md.
Production source and host installations are unchanged. k43 is live; k41, k36
and their ancestors must not close on this increment.
