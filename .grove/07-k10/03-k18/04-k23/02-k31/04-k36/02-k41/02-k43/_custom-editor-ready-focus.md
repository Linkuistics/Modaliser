# custom-editor-ready-focus-k43 — brief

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

## Decisions (running log)

- Own and explicitly pin the TestAnyware clone `custom-ready-k43`. Use the
  retained k22 app archive and original compiled companion as controls. Graph
  CLI startup fails with the incompatible active-generation error; no project,
  generation or index coverage is established. Use bounded source fallback
  without stopping other sessions.
- Separate content readiness, actual key destination and default scrolling with
  runtime controls before choosing a handoff. A formal model cannot establish
  those native browser effects. Keep the existing bounded activation seam for
  eventual selector, cancellation and sequencing checks; implementation
  decomposition belongs to a subsequent planning leaf once a remedy is earned.
- On resumption the earlier clone is absent from `testanyware vm list`; retain
  its three setup actions and start a fresh owned `custom-ready-k43` clone.
  Reuse the k41 guest fixture paths inside this new isolated VM. Establish the
  original-byte scrolling control before attaching a passive runtime observer,
  then repeat fresh terminal controls after attachment to detect observer effects.
- The original-byte native group-focus control scrolls; the first hidden overlay
  selection scrolls, and the next hide/show selection fails. A passive CDP
  observer attached to that failure leaves it failing: trusted Space keydown and
  keyup reach the workbench BODY, while the image document is complete, has a
  loaded 400×2400 image at 100%, has scroll room at y=960, is unfocused, and
  receives no Space event. This establishes wrong input targeting in that trial;
  it does not prove the behavior of every later event listener. Internal focus-guard
  branches remain uninstrumented; attachment is diagnostic, not a supported
  production handoff.
- Fresh terminal controls after attachment reproduce the same destination on
  hidden and recreated image selections. Visible-image overlay and native group
  focus controls instead deliver trusted Space to the image and scroll 441
  pixels. Both tabs were recreated; document identities change. No native AX
  target/action was exercised, and no production remedy is earned. Split this
  verified diagnostic from the supported handoff design instead of substituting
  the diagnostic's private document access for a shipping observation.
- The one in-session adversarial review found reversed attachment-control
  wording and a verifier that reported BODY without asserting the event target.
  Correct both: attachment did not restore focus; verification now asserts BODY,
  literal Space and no modifiers. Scratch TEXTAREA and Shift-Space mutations
  initially passed incorrectly and now fail for their intended assertions.
  All four mutation controls and eight-trial metadata verification pass. Named
  inventories match for 66 local and 157 guest files, including 33 original
  companion files. The owned clone is stopped. No new architecture was adopted,
  so the existing ADR set remains current; the distinction belongs in the spec.

## Decomposition

`custom-editor-input-targeting-k44` delivers the original-byte and passive
runtime controls, input-destination diagnosis, current-spec clarification and
immutable evidence in `docs/research/custom-editor-input-targeting.md`.
`custom-editor-native-handoff-k45` owns the remaining supported observation and
effective action through the overlay, including binding and bounded completion.
It adds a planning leaf only after that design is concrete. The original goal
and acceptance criteria above remain this node's obligations; k44 is not a
custom-editor acceptance pass. The owned `custom-ready-k43` clone is stopped.

Within k45, k46 establishes native image target/action controls: setting the
image web area's `AXFocused` restores trusted Space scrolling in hidden and
recreated failures without changing zoom. The setter's immediate read can remain
false. The native target lives outside the group subtree, and no companion
peer/group binding or automatic overlay handoff is established. See
`docs/research/custom-image-native-target.md`. k45 remains live with
`custom-image-peer-handoff-k47`; the owned `custom-native-k45` clone is stopped.
