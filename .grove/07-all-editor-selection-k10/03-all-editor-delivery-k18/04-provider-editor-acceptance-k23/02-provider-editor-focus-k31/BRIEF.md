# provider-editor-focus-k31 — brief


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

## Decisions (running log)

- Graph startup fails with the active-generation incompatibility; no project,
  generation or coverage established. Use bounded source reads without stopping
  other sessions. Own and explicitly pin TestAnyware clone `provider-focus-k31`.
- Installed-source revision from k30 is
  `645f29cc3176500b4b5762ba887cf2a7f0ffdf2c`. Its NotebookTextDiffEditor derives
  from EditorPane, which derives from Composite. Neither derived class overrides
  focus; Composite.focus is empty. Native group focus cannot deliver cell focus
  through that method. Verify targetable accessibility semantics in the clone
  before choosing any production pointer path.

## Decomposition

The human subsequently clarified that they do not use notebooks and prioritize
VSCode's Integrated Browser. `integrated-browser-focus-k38` precedes the provider
subtree. k34 now contains the target-discovery evidence k37 and the remaining
notebook-focus-handoff-k39 design; no notebook focus remedy has been delivered.
Reuse browser work where applicable when this subtree resumes.

`provider-focus-diagnosis-k33` delivers pinned source and native controls:
NotebookTextDiffEditor inherits an empty focus method, and native group focus
leaves Shift-Right in the terminal. See `docs/research/provider-focus-diagnosis.md`.
The original implementation is larger than a local command adjustment: a
host-side click needs a live target and selection-completion handoff, neither
of which the current notification/AX probe establishes.

`provider-focus-remedy-k34` settles that design and demonstrates target
feasibility. `provider-focus-remedy-k35` implements it and verifies notebook-diff
focus through the actual overlay. `custom-editor-keyboard-k36` supplies the
independent custom-editor keyboard acceptance and fixes any demonstrated gap.
These children retain the original Done when in full. k31 remains live; k32
still owns loading measurements and k25 final installation.
