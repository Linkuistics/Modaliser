# Provider focus diagnosis

`provider-focus-diagnosis-k33`, decomposed from `provider-editor-focus-k31`,
2026-09-12. The notebook-diff failure has a concrete upstream cause: its editor
pane inherits an empty focus method. A fresh isolated native control reproduces
keyboard input remaining in the terminal. No production remedy is delivered by
this diagnosis. The later [browser focus audit](integrated-browser-focus.md#reassessment-and-delivery-scope)
preserves the actual failure but removes notebook cell-focus remediation from
this delivery on the human's priority and pruning request. Custom acceptance
and loading measurement remain independent work.

## Pinned source path

The companion manifest requires VSCode ^1.136.0. The tested app is 1.137.0,
commit `645f29cc3176500b4b5762ba887cf2a7f0ffdf2c`, independently read from the
guest's product manifest and API [record](provider-focus-evidence/code-kind.json).
These source findings concern that installed revision, not every permitted
version. Official source was fetched from GitHub at that commit; the downloaded
files have [SHA-256 identities](provider-focus-evidence/upstream-hashes.txt).

1. [FocusActiveGroupAction](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/browser/parts/editor/editorActions.ts#L259)
   calls the active group's focus method.
2. [EditorGroupView.focus](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/browser/parts/editor/editorGroupView.ts#L1115)
   calls the active pane's focus method when a pane exists. Its group-container
   focus is only the alternative for no pane. It then emits a group-focus event.
3. [NotebookTextDiffEditor](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/contrib/notebook/browser/diff/notebookDiffEditor.ts#L91)
   extends EditorPane and has no focus override. Its diff list is configured
   with keyboard support disabled; this does not prevent a nested cell editor
   receiving keys after a click.
4. [EditorPane](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/browser/parts/editor/editorPane.ts#L49)
   extends Composite and also has no focus override.
5. [Composite.focus](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/browser/composite.ts#L141)
   is empty. The group event is not a request to focus a notebook cell.

The inheritance conclusion was checked by parsing the complete three class
declarations with the installed TypeScript parser, with the base method as the
positive control; the [declarations](provider-focus-evidence/source-structure.json)
record both inheritance edges and each class's focus method. This is a bounded
source claim, not an exhaustive search for every possible VSCode recovery
command. It explains why repeating native group focus need not fix the failure;
it does not prove that every alternative command is unavailable.

## Isolated controls and reproduction

Owned clone `provider-focus-k31` was created from
`testanyware-golden-macos-tahoe`, explicitly passed to every guest operation,
and [stopped](provider-focus-evidence/clone-stop.json). Doctor passed. No host GUI
was driven. Apps came from the retained k22 `/tmp/modaliser-k22/apps.tgz`; the
companion was freshly compiled from unchanged source, with manifest 1.3.0.
No new companion identity or host installation was performed.

Reuse the [k30 fixtures and setup](provider-editor-acceptance.md), replacing
the project/profile/extensions paths with `/tmp/k31-project`,
`/tmp/k31-profile`, `/tmp/k31-extensions`. The read-only k26 type observer was
installed unchanged. Code launched with that observer's extension-development
path and remote-debugging port 9222, but no debugger/DOM probe was attached in
these trials. Modaliser was not launched; these are native controls, not overlay
acceptance. Configuration was copied only to make installed input identities
explicit for the handoff.

The first CLI diff opened as **TabInputTextDiff**; opening the original initially
also yielded plain text. Use **View: Reopen Editor With… → Jupyter Notebook**
on `original.ipynb`, then invoke Code CLI `--reuse-window --diff` with original
and modified paths again. Do not accidentally choose the similarly named
**Reopen Editor with Text Editor** command. The retained
[kind record](provider-focus-evidence/diff-kind.json) proves the resulting
`TabInputNotebookDiff` in group 1, slot 1, alongside the original notebook in
slot 0. The [initial screenshot](provider-focus-evidence/diff-initial.png)
shows the modified cell containing `alpha = 2`.

- Create a panel terminal, type `K31_PANEL` without Return, run **View: Focus
  Active Editor Group**, wait about three seconds, and press Shift-Right.
  The terminal becomes `K31_PANEL;2C` in the
  [native control](provider-focus-evidence/native-focus.png).
- Run **Toggle Screen Reader Accessibility Mode** as a diagnostic. Guest
  settings then explicitly contain `editor.accessibilitySupport: on`.
  Focus the terminal, Ctrl-U, type `K31_REPEAT` without Return; capture
  [before](provider-focus-evidence/repeat-before.png). Run the same native group
  focus command, wait about three seconds, Shift-Right, and capture
  [after](provider-focus-evidence/repeat-after.png): `K31_REPEAT;2C`.
  This setting does not repair the native failure in this fixture.

Palette steps used approximately 900 ms pacing gaps. These are not latency
measurements. No body click was made in this session; k30 retains the separate
successful click control.

## Accessibility and the implementation seam

TestAnyware full snapshots of the matching window, with explicit depth 30/40,
returned the window shell but no notebook-cell target, both
[before](provider-focus-evidence/diff-ax-default.json) and
[after](provider-focus-evidence/diff-ax-accessibility.json) the accessibility
toggle. These observations establish a limitation of this probe/setup, **not**
that macOS accessibility can never expose the target. Chromium accessibility
activation and direct AX queries were untested in this diagnosis. The later
[target discovery](provider-accessibility-targets.md) establishes that discovery
path, without a focus-action or selection-completion proof. The earlier
[text-diff snapshot](provider-focus-evidence/ax-default.json) is setup evidence,
not notebook-diff evidence.

Local source establishes two implementation questions which must be settled
together before adding a production click:

- `focus-editor-tab!` in the Scheme VSCode library sends a one-way notification
  to the saved peer. The companion awaits native navigation internally, but
  Modaliser receives no selection-completion result. A click immediately after
  sending could reach the previous editor or terminal while selection loads.
- `AccessibilityLibrary.axClickHandleFunction` clicks the current center of a
  cached AX element and activates its owning app. Existing role-based discovery
  carries neither VSCode peer/group identity nor a demonstrated notebook-cell
  match. A group center need not intersect a cell, and activating an app is not
  selecting the originating VSCode window. The pointer path also needs the
  inert host-installed seam required by ADR-0023 before automated tests use it.

These are conditional design obligations for a production click if one is
chosen. Notebook cell-focus remediation was subsequently removed from this
delivery in k38; these obligations do not create a dependency for another
provider. Any future design must
establish a supported target and the completion handoff, preserve saved
peer/group/slot/name checks, account for focus loss and layout/content, and
demonstrate a real target in an owned clone. It should test a supported native
alternative first if one is found. It must not infer universal coordinates from
the single k30 click or turn a debugging protocol into production reach.

## Evidence boundaries and follow-up

The [before](provider-focus-evidence/subjects-before.json) and
[after](provider-focus-evidence/subjects-after.json) records bracket **only the
second native control**, after the accessibility toggle. Both guest commands
exited zero without stderr and their per-path hash records are identical.
Subjects include every fixture and installed companion/observer file, transfer
archives, input/installed configuration, the explicit settings file, Code's
product/package manifests and compiled desktop workbench. This does not freeze
the entire app, profile, workspace storage, or earlier setup/first control.

The retained [extension test log](provider-focus-evidence/npm.log) and
[input identities](provider-focus-evidence/source-hashes.txt) cover the unchanged
source, tests, manifest, lockfile and TypeScript configuration; the
[post-run check](provider-focus-evidence/source-hash-check.log) verifies those
same inputs. This suite is automated regression evidence, not GUI focus proof.
All 134 tests in 12 suites passed. All 33 installed companion files in the guest
hash record also matched the local manifest and compiled output byte for byte.

`provider-focus-remedy-k34` closes with its native AX discovery preserved;
notebook-focus-handoff-k39 and provider-focus-remedy-k35 are abandoned following
the human's pruning request during k38. `custom-editor-keyboard-k36` establishes
discriminating custom-editor keyboard effects through the overlay, including hidden/recreated
content and terminal-panel starts. The image provider's
[script](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/extensions/media-preview/media/imagePreview.js)
restores scroll position and handles modifier keys; no custom keyboard trial
was run here. Use distinct before/after scroll positions and allow rendering to
settle; k30's unchanged Page Down screenshot remains inconclusive.

The parent k31 remains live for the independent custom-editor acceptance and
preserves the measured notebook limitation under its revised scope.
k32 still owns loading measurements; k25 still owns final versioned delivery.
The Release Notes exception is unchanged. Graph startup again failed with an
incompatible active generation; no graph project/generation/coverage was
established, and no other sessions were stopped to obtain it.
