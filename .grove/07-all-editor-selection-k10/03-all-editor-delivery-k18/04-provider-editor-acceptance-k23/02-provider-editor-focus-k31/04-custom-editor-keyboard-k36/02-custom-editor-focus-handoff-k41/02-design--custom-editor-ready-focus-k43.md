# custom-editor-ready-focus-k43

## Goal
Distinguish target focus, readiness and default scrolling after hidden-image
selection, then establish the smallest supported handoff that works repeatedly
through the actual overlay.

## Context
Consume docs/research/custom-editor-command-boundary.md and its source identities,
11-trial matrix, exact native/adapter traces and guest-only experiment generator.
Native next-in-group and overlay navigation select the right image but can leave
Space ineffective. Explicit later group focus and already-selected overlay focus
restore scrolling. Completion-only extra focus fails after one passing selection;
focus before navigation also fails. Do not repeat those experiments as untested
proposals or treat their first successful result as acceptance.

## Done when
- Establish whether failed default scrolling reflects input targeting, inner
  document focus/readiness, or another default-key condition; use discriminating
  controls and qualify any internal branch that remains unobserved.
- Demonstrate a supported target/readiness observation paired with an effective
  focus action through the actual overlay on repeated hide/show and recreated
  content from freshly verified terminal focus. A manual control, selected flag,
  callback settlement, settable AX attribute or rectangle is not delivery proof.
- Specify the originating peer/group/slot/name validation, native-command and
  handoff completion boundaries, latest-waiting behavior, cancellation,
  supersession and failure behavior at the existing bounded activation seam.
  Keep the 100 ms API-progress window separate from content readiness.
- Record the chosen design and validation plan in the current spec; delegate its
  implementation/acceptance decomposition to a planning leaf once concrete.
- Retain original-byte controls and immutable subjects, and stop only the owned
  TestAnyware clone.

## Notes
The user already permits targeted pointer/click actions. The image provider has
click-to-zoom behavior, so any click proposal must verify its content effects.
Native/accessibility focus remains an option to investigate; this is not a
mandate for generic AX machinery. No fixed readiness delay or unbounded retry.
No custom-editor waiver. Preserve Integrated Browser's passing reading controls
and notebook-diff's separate out-of-scope cell-focus remedy. Loading measurement
stays k32, final fresh version/install k25. The k41-owned clone is stopped; create
and pin a new owned clone and never drive the host desktop.
