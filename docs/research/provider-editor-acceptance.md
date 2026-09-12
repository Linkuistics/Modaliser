# Provider editor acceptance baseline

`provider-editor-baseline-k30`, decomposed from `provider-editor-acceptance-k23`,
2026-09-12: real built-in notebook, notebook-diff and image custom editors all
receive actionable overlay rows and select the intended tab. Notebook cell
keyboard focus passes. **Notebook-diff keyboard focus fails**, including native
navigation controls; a click into its modified cell restores focus. The image
custom editor reports inner DOM focus, but the Page Down probe is inconclusive.
This is partial acceptance, with no production remedy or host installation.

During this investigation the human explicitly permitted moving the mouse and
clicking the target editor panel to fix focus. That permission is recorded in
the [current-state spec](../specs/vscode-window-parts.md); a manually clicked
control is not proof that the actual overlay implements that behavior.
The later [focus audit](integrated-browser-focus.md#reassessment-and-delivery-scope)
preserves these measured results and revises the delivery scope on the human's
browser priority and pruning request. Notebook cell-focus remedy work k39/k35
is abandoned; notebook row selection and its actual native limitation remain.
k31 retains independent custom keyboard acceptance and k32 retains measured
loading/command/API timing, without a notebook-remedy dependency. Final versioning
and installation stay k25.

The later [custom image trials](custom-editor-keyboard.md) establish Space as a
discriminating key: already-selected/reselected cases pass, while three hidden
overlay selections show no scroll effect. One selection after resetting both
tabs also passes. Custom acceptance remains incomplete; k41 owns diagnosis and
supported handoff design. These observations replace the unresolved Page Down
probe without assigning the ineffective keys a destination or claiming a fix.

## Subjects and isolation

All GUI actions and guest diagnostic execution used the owned, explicitly pinned
TestAnyware clone `provider-editor-k23`, from `testanyware-golden-macos-tahoe`.
Doctor passed and the clone was [stopped](provider-editor-evidence/clone-stop.json).
No host editor, app, terminal or Grove was driven or restarted.

Guest macOS is 26.5 (25F71), Modaliser metadata is 4.0.0, and VSCode is
[1.137.0](provider-editor-evidence/code-version.json), commit
[`645f29cc3176500b4b5762ba887cf2a7f0ffdf2c`](provider-editor-evidence/code-build.json).
The apps are the unchanged k22 archive. The companion was freshly compiled from
source; its manifest still says 1.3.0, requiring VSCode ^1.136.0. These are
development bytes identified by digest, not the released VisualJJ 1.3.0 payload.
The separate guest extensions directory supplies the active companion; the app's
bundled older payload was not installed.

[Transfer hashes](provider-editor-evidence/transfer-hashes.txt) identify the app
archive, companion archive and guest configuration. The
[compiled hashes](provider-editor-evidence/compiled-hashes.txt) match the guest's
corresponding manifest and JavaScript files. The
[before](provider-editor-evidence/subjects-before.json) and
[after](provider-editor-evidence/subjects-after.json) records cover archives,
configuration input and installed configuration, project fixtures, read-only
observers/parts reader, and companion manifest/JavaScript. Their per-path digests
are unchanged. They do not cover VSCode's mutable profile, keybindings or settings
tree, so no immutability claim is made for those surfaces.

`npm --prefix vscode-extension test` passed 134 tests in 12 suites, zero failures:
[log](provider-editor-evidence/npm.log). The
[source/manifest/test input hashes](provider-editor-evidence/source-hashes.txt)
were recorded before that retained run and
[checked afterward](provider-editor-evidence/source-hash-check.log).
No production source was changed in this session.

## Reproducible fixtures and setup

Follow the [k22 setup](editor-overlay-acceptance.md#reproducing-the-guest), with
`/tmp/k23-project`, `/tmp/k23-profile`, `/tmp/k23-extensions` and explicit
`--vm provider-editor-k23` on every guest command. Upload and extract the apps
archive into guest `/Applications`; extract the newly compiled companion's
`package.json` and `out/src` into
`/tmp/k23-extensions/antony.modaliser-companion-dev`. Copy the current shipped
VSCode example configuration into guest `~/.config/modaliser/config.scm`, changing
only the local leader from F17 to keycode 97 for VNC F6. Grant Accessibility and
Screen Recording in guest System Settings, including its Quit & Reopen.
The semantic Open Settings press returned HTTP 400; screenshot-guided VNC clicks
were used after that failure.

Create an empty `alpha.txt`, and copy the retained
[original notebook](provider-editor-evidence/original.ipynb),
[modified notebook](provider-editor-evidence/modified.ipynb) and
[image](provider-editor-evidence/focus.svg) into `/tmp/k23-project`.
The notebooks differ only in `alpha = 1` versus `alpha = 2`; no kernel or cell
execution is required. The SVG is 400 × 2400 with red, green and blue sections.

The installed [provider manifests](provider-editor-evidence/provider-manifests.json)
identify the built-in `ipynb` and `media-preview` providers, both version 10.0.0.
The pinned upstream [ipynb registration](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/extensions/ipynb/src/ipynbMain.ts)
registers the `jupyter-notebook` serializer. The
[image provider](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/extensions/media-preview/src/imagePreview/index.ts)
registers a real custom editor and resolves its webview. The
[image script](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/extensions/media-preview/media/imagePreview.js)
restores zoom/scroll state. Those sources establish fixture provenance, not
correctness of keyboard focus.

Reuse the k26 [type observer](webview-focus-evidence/observer.cjs) and
[manifest](webview-focus-evidence/observer-package.json) under
`/tmp/k23-extensions/fixture.k26-observer`; it still writes `/tmp/k26-tabs.json`.
It records actual public `instanceof` checks, never selects tabs. Reuse the
[read-only DOM probe](webview-focus-evidence/focus.mjs) as `/tmp/k23-focus.mjs`
and the [parts reader](editor-overlay-evidence/read-parts.sh) as
`/tmp/k23-read-parts.sh`. Launch guest Code with:

```text
--user-data-dir /tmp/k23-profile
--extensions-dir /tmp/k23-extensions
--extensionDevelopmentPath=/tmp/k23-extensions/fixture.k26-observer
--remote-debugging-port=9222
--disable-workspace-trust --skip-welcome /tmp/k23-project
```

Open alpha and original with Cmd-P. Use View: Keep Editor for these setup tabs.
Create a panel terminal and type `K23_PANEL` without Enter. Open notebook diff
using the guest `Contents/Resources/app/bin/code` CLI with the same profile and
extension directory and `--reuse-window --diff <original> <modified>`.
`open -a ... --args` did not open the diff in the existing app; the CLI did.
Open `focus.svg` with Cmd-P and choose 100% in its status-bar zoom picker without
clicking the image body. The resulting ordered slots are alpha 0, notebook 1,
notebook diff 2 and image 3, all in group 1.

For each overlay trial, select alpha with Cmd-P and use Terminal: Focus Terminal,
then F6, wait three seconds for the rendered overlay, press the visible row key,
and wait three seconds before the keyboard probe. Native controls use the command
palette. One-second gaps between palette/key steps avoid sending Return before
the result exists. These are pacing intervals, not latency measurements.

## Observed outcomes

Before/after protocol readings retain the same originating peer, group, ordered
names and tokens. Slots below are zero-based. The type observer independently
records the actual input classes; protocol resource paths are not kind evidence.

| Case | Selection and keyboard outcome | Evidence |
| --- | --- | --- |
| Notebook, `original.ipynb`, slot 1/token 2, `TabInputNotebook` | F6 → `j` from alpha/panel selects the notebook. Enter enters its cell, then Shift-Right selects a character. Terminal marker remains unchanged; post-key DOM identifies the editor textbox. Pass for this fixture. | [Before](provider-editor-evidence/notebook-before.json), [panel](provider-editor-evidence/notebook-panel.png), [overlay](provider-editor-evidence/notebook-overlay.png), [keyboard](provider-editor-evidence/notebook-focus.png), [after](provider-editor-evidence/notebook-after.json), [DOM](provider-editor-evidence/notebook-dom.json) |
| Notebook diff, `original.ipynb ↔ modified.ipynb`, slot 2/token 4, `TabInputNotebookDiff` | F6 → `k` from alpha/panel selects the correct diff, but Shift-Right writes `;2C` into the terminal. DOM identifies `xterm-helper-textarea`. Selection passes; keyboard focus fails. | [Kind](provider-editor-evidence/diff-kind.json), [before](provider-editor-evidence/diff-before.json), [panel](provider-editor-evidence/diff-panel.png), [overlay](provider-editor-evidence/diff-overlay.png), [keyboard](provider-editor-evidence/diff-focus.png), [after](provider-editor-evidence/diff-after.json), [DOM](provider-editor-evidence/diff-dom.json) |
| Native diff controls | From original notebook/panel, View: Open Next Editor in Group selects the diff; after five seconds Shift-Right again reaches the terminal. Later View: Focus Active Editor Group, wait three seconds, Shift-Right also reaches the terminal. These reproduce native failure without an overlay action. | [Native next](provider-editor-evidence/diff-native-focus.png), [DOM](provider-editor-evidence/diff-native-dom.json), [later group focus](provider-editor-evidence/diff-native-group-focus.png) |
| Diff click control | Click (1064, 314) in the visible modified cell, then Shift-Right. A character is selected in that cell and terminal suffix stays unchanged. DOM identifies the editor textbox. This is evidence that a targeted click can restore focus in this fixture, not a general coordinate strategy or an implemented fix. | [Click/keyboard](provider-editor-evidence/diff-click-focus.png), [DOM](provider-editor-evidence/diff-click-dom.json) |
| Image custom editor, `focus.svg`, slot 3/token 5, `TabInputCustom` | F6 → `l` from alpha/panel selects the image. Post-Page Down DOM reports the inner image body focused, scrollY 960. However the selected and post-key screenshots already show the same green region, so the scroll probe is inconclusive. No body click was used. | [Before](provider-editor-evidence/custom-before.json), [overlay](provider-editor-evidence/custom-overlay.png), [selected](provider-editor-evidence/custom-selected.png), [Page Down](provider-editor-evidence/custom-pagedown.png), [after](provider-editor-evidence/custom-after.json), [DOM](provider-editor-evidence/custom-dom.json) |
| Already-selected image, terminal-panel focus | Focus the terminal, F6 → `l`, Page Down. Inner DOM focus is again true, but scrollY remains 960 and the image is unchanged. This does not establish a discriminating keyboard effect. | [Overlay](provider-editor-evidence/custom-repeat-overlay.png), [Page Down](provider-editor-evidence/custom-repeat-pagedown.png), [DOM](provider-editor-evidence/custom-repeat-dom.json) |

DOM probes run after keyboard screenshots, so attachment does not precede that
trial's observed key effect. Attachment occurred earlier in the session and its
effects on later trials are not ruled out. No production or installed-workbench
instrumentation was applied. The original notebook has not been body-clicked;
the diff click happened after all failing diff controls.

## Limits and handoff

The k22 parts reader sometimes captured a complete valid response but did not
exit before the guest command timeout. `notebook-after.json`, `diff-after.json`
and the standalone `diff-kind.json` read record exit -1 / timed_out true; these
process results are not successes. Later parts reads use a three-second guest
limit. Evidence uses the captured metadata, visible overlay,
final active flags and separate keyboard/DOM observations together.

All three fixtures rendered and were selected with the unmodified adapter. No
command-settlement or API-event timestamps were measured, and these observations
do not prove provider loading fits 100 ms. That timeout starts after command
settlement in `editorActivation.ts`; it is not a provider-load timeout. k32 must
measure the relevant boundaries, preserving uninstrumented/final-byte controls.

No unknown input was observed among these fixtures. Real unknown-kind coverage
is unavailable in this baseline; the inert unknown-kind test is fake-only.
This is not a claim that the installed editor has no possible unknown input.
The later [Integrated Browser trials](integrated-browser-focus.md) establish a
real unknown input and passing page scrolling; the fixture gap is now resolved.

k31 retains the independent discriminating custom-editor key probe; the human's
later priority and pruning request removes notebook cell-focus remediation from
this delivery. This records the failure without claiming it fixed. k32 closes
provider reconciliation with measured command/API progress and provider controls;
it does not require content to load within 100 ms. Group and preview cases remain
k24; uniquely versioned delivery remains k25.

Graph startup failed with the incompatible active-generation error. No graph
project, generation or coverage was established. Bounded local source reads and
pinned upstream source were used without stopping other sessions.

The follow-up [provider focus diagnosis](provider-focus-diagnosis.md) traces the
installed notebook-diff pane to an empty inherited focus method and reproduces
the native failure in a fresh clone. Native AX discovery was subsequently
established in [k37](provider-accessibility-targets.md), without a focus action
or completion handoff. k38 prunes that unneeded notebook remedy chain and keeps
the independent custom probe. No production notebook fix is claimed.
