# custom-editor-focus-handoff-k41 — brief

## Goal
Diagnose the reproduced hidden-image keyboard gap and specify the smallest
supported completion/focus handoff that restores custom-editor acceptance.

## Context
Consume `docs/research/custom-editor-keyboard.md`, its action ledger, eight-trial
matrix and immutable inputs. k40 proves missing Space scroll effects on three
hidden-image overlay selections while already-selected/reselected image cases
pass. One hidden selection after both tabs were recreated also passes. No input
destination, exact palette command IDs, or causal recreation remedy is proved.

The adapter in `vscode-extension/src/editorActivation.ts` explicitly focuses
step-zero selection and assumes native traversal focuses a changed tab. Treat
that as a hypothesis to test, not an established root cause. Read pinned Code
source and the installed provider before choosing an intervention.

## Done when
- Distinguish native command identity, target focus and default scrolling/key
  behavior using discriminating controls in an owned TestAnyware clone. Capture
  the actual dispatched native IDs and runtime custom viewType where material;
  avoid palette-query attribution and debugger-induced focus assumptions.
- Explain the hidden versus already-selected outcome, qualifying any remaining
  uncertainty. Choose a supported seam only with evidence that it delivers the
  target's key effect through the overlay; manual clicks remain controls until
  the production path performs the action.
- Specify selector/peer validation, command completion, cancellation/supersession
  and error behavior for any handoff. Preserve bounded API-progress semantics;
  do not substitute a fixed content-load delay for completion evidence.
- Record the design and its validation plan durably, then grow concrete
  implementation/acceptance work needed to satisfy k36. Preserve notebook-diff's
  separate native limitation and the passing Integrated Browser controls.
- Retain tested-byte identities and stop only the owned clone.

## Notes
Targeted pointer/click actions are already authorized if needed. This is not a
mandate for a generic AX mechanism or notebook remediation. No Release Notes
waiver applies to custom editors. Loading measurement remains k32; final fresh
version/install remains k25. The k40 clone `custom-editor-k36` is stopped.

## Decisions (running log)

- Use the owned, explicitly pinned TestAnyware clone `custom-focus-k41` and
  retained k22 app archive. Capture exact native command calls and runtime
  custom viewType in a guest-only observer; keep actual-overlay trials distinct
  from native controls. Graph CLI startup fails with the incompatible active
  generation error, so no project, generation or coverage is established; use
  bounded source reads without stopping other sessions.
- The question is native focus/default scrolling in a real editor. A formal
  model cannot establish that effect. Use source tracing and discriminating GUI
  controls first; retain the existing inert adapter seam for any subsequent
  cancellation, selector and command-sequencing tests. Production implementation
  and its decomposition belong to a later planning leaf if a remedy is earned.
- Exact-command controls now reproduce missing Space scrolling with native
  `workbench.action.nextEditorInGroup` from fresh terminal input. Explicit
  `workbench.action.focusActiveEditorGroup` and already-selected overlay focus
  produce scrolling. Runtime input is `TabInputCustom` with viewType
  `imagePreview.previewEditor`. Initial diagnostic F9 keys reached the terminal;
  only trials after the guest's commandsToSkipShell configuration took effect
  count. Those setup attempts are retained separately, not credited as controls.
- A guest-only experiment issues one explicit group-focus command immediately
  after navigation settles. Its first hidden selection after window reload
  scrolls, but the next hide/show cycle fails despite both command settlements;
  already-selected focus passes. Therefore a completion-only extra focus call
  is not an established remedy. Next test whether focusing the current editor
  before native traversal supplies the native navigation context the palette
  controls may have supplied, without introducing a content-load delay.
- The prefocus experiment fails both hidden-image trials; later exact native
  group focus still scrolls the visible image. No reliable supported handoff is
  established. Split the command-boundary design from the remaining readiness
  and target-focus question, retaining the original goal for this node.

## Decomposition

`custom-editor-command-boundary-k42` delivers exact command/provider attribution,
the native and actual-overlay matrix, rejection of the immediate pre/post-focus
experiments, and the current spec's handoff constraints. See
`docs/research/custom-editor-command-boundary.md`.

`custom-editor-ready-focus-k43` now separates the measured input-targeting
diagnosis (k44) from the remaining supported native handoff design (k45).
Hidden/recreated failures deliver trusted Space to the workbench BODY while the
image is loaded and unfocused; visible-image controls deliver it to the image
and scroll. See `docs/research/custom-editor-input-targeting.md`. k45 must earn
an observation/action pair through repeated overlay use before externalizing
implementation and acceptance decomposition to planning. No production remedy
is adopted. The owned k41 and k43 clones are stopped; this node and k36 remain
live.
