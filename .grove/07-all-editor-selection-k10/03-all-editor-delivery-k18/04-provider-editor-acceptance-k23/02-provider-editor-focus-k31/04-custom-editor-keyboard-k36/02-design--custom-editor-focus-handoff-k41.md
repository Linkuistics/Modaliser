# custom-editor-focus-handoff-k41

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
