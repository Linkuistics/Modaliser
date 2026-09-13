# provider-editor-focus-k31 — brief


## Goal
Establish discriminating custom-editor keyboard acceptance and preserve the
measured notebook results under the revised delivery scope.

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
- Establish a discriminating custom-editor key effect from freshly verified
  terminal-panel input, including already-selected and hidden/recreated cases.
  Remedy only a demonstrated in-scope defect at a supported, inertly testable
  seam. A manual click control is not proof that the overlay performs it.
- Preserve notebook and notebook-diff row-selection evidence and the actual
  native notebook-diff cell-focus failure. Cell-focus remediation is outside
  this delivery on the human's priority and pruning request during k38.
- Rerun relevant automated and GUI checks, retain final-byte identities and
  immutable-subject evidence, and stop only the owned clone.
- If a custom-editor remedy needs design work, externalize that concrete gap.
  Do not infer a shared defect from notebook or Release Notes behavior.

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

The human does not use notebooks and prioritizes VSCode's Integrated Browser.
During k38 they requested verified focus detection, reassessment of earlier
claims, and pruning. All three browser overlay cases and both native controls
pass with fresh terminal stdin controls and page arrow-key scrolling. See
`docs/research/integrated-browser-focus.md`. No shared remedy is needed for it.

`provider-focus-diagnosis-k33` delivers pinned source and native controls:
NotebookTextDiffEditor inherits an empty focus method, and native group focus
leaves Shift-Right in the terminal. See `docs/research/provider-focus-diagnosis.md`.
A host-side click, if chosen, would need a live target and selection-completion
handoff. That conditional design cost is not proof that every native alternative
is unavailable, or that another provider requires that mechanism.

`provider-focus-remedy-k34` closes with k37's completed AX discovery preserved;
its notebook-focus-handoff-k39 and downstream provider-focus-remedy-k35 are
abandoned. The notebook-diff failure remains real and documented; its cell-focus
remedy is removed from this delivery. Notebook row-selection coverage remains.
`custom-editor-keyboard-k36` is independent acceptance: k30's unchanged Page Down
viewport did not establish a custom focus defect. k31 remains live for that
probe and any demonstrated custom gap; k32 owns loading measurement and k25
final installation without a notebook-remedy dependency.

k40 now supplies discriminating Space-scroll evidence in
`docs/research/custom-editor-keyboard.md`: already-selected/reselected passes,
three hidden-image overlay no-effect outcomes, and one passing selection after
both tabs were reset. Selectors and fresh terminal controls pass throughout;
missing scrolling does not locate the key. k36 decomposes into completed
evidence k40 and live diagnosis/handoff design k41. No custom remedy or waiver
is claimed; k31 remains live for that concrete gap. The owned k36 clone is stopped.
