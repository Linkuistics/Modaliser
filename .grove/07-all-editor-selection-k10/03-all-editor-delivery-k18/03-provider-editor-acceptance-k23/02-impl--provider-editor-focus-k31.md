# provider-editor-focus-k31


## Goal
Deliver keyboard focus for provider-backed editor selection, resolving the
notebook-diff failure and establishing a discriminating custom-editor probe.

## Context
Consume `docs/research/provider-editor-acceptance.md` and its evidence from
provider-editor-baseline-k30. Notebook passes. Notebook diff selects correctly
but Shift-Right reaches the terminal, also with native next-editor and later
Focus Active Editor Group. Clicking a modified cell then Shift-Right selects a
character in that cell. Custom image selection and inner DOM focus are observed,
but Page Down does not establish a visible keyboard effect.

The human explicitly said: "It would be acceptable to move the mouse and click
when focusing on editor panels, if that would fix the focus issue." This
authorizes investigating and implementing a targeted pointer/click remedy.
Do not ask for that permission again. Keep tests inside an owned TestAnyware
clone; this does not authorize testing against the host desktop.

## Done when
- Diagnose the provider focus path using pinned installed VSCode source and
  isolated native controls; preserve saved peer/group/slot/name behavior.
- Implement a supported remedy, including a targeted click if needed and
  reliable, and verify it through the actual overlay. Avoid guessing a universal
  panel coordinate from a single fixture; account for content/layout and keep
  inert automated seams for outward pointer reach.
- Establish discriminating notebook-diff and custom-editor keyboard effects
  from terminal-panel starting focus, and repeat after hiding/reopening as
  appropriate. A manual click control is not proof that the overlay does it.
- Rerun relevant automated and GUI checks, retain final-byte identities and
  immutable-subject evidence, and stop only the owned clone.
- If the remedy needs a larger design/implementation split, decompose at that
  seam. Do not extend the Release Notes exception to provider failures.

## Notes
Provider loading measurement follows in k32; host versioning/install stays k25.
