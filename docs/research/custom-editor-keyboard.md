# Custom image keyboard evidence

Follow-up: [custom image command and focus boundary](custom-editor-command-boundary.md)
records exact native command IDs and runtime viewType, reproduces the failure
with native next-in-group, and rules out the tested immediate pre/post-navigation
focus calls as reliable remedies. Inner readiness and target focus remain the
live design question in `custom-editor-ready-focus-k43`; the k40 observations
and their original attribution limits below are preserved.

`custom-editor-keyboard-evidence-k40`, decomposed from
`custom-editor-keyboard-k36`, 2026-09-12. The real image custom editor has a
discriminating keyboard probe: **Space scrolls the 100% image**, and Shift-Space
scrolls back. The unchanged overlay passes for an already-selected image and
the first selection after the recorded close/reopen reset. Three
hidden-image trials select the correct tab but show no Space scroll effect.
Selecting the now-visible image again restores the observable effect.
**Custom keyboard acceptance remains incomplete; no remedy was implemented.**

This resolves the earlier [inconclusive Page Down probe](provider-editor-acceptance.md)
without converting missing scrolling into a claim about the key's destination.
The follow-up `custom-editor-focus-handoff-k41` owns diagnosing the failed
observable handoff and choosing a supported remedy. Notebook-diff's separate
native cell-focus limitation remains outside this delivery; this evidence does
not reopen its abandoned remedy. Loading measurement stays k32, group/window
acceptance k24, and fresh versioning/installation k25.

## Source, fixture and isolation

All GUI actions used the owned, explicitly pinned TestAnyware clone
`custom-editor-k36`, now [stopped](custom-editor-evidence/clone-stop.json).
Doctor passed. No host GUI, host installation or host restart occurred.
Use the [k22 app/setup recipe](editor-overlay-acceptance.md#reproducing-the-guest)
with `/tmp/k36-project`, `/tmp/k36-profile`, and `/tmp/k36-extensions`.
The apps came from `/tmp/modaliser-k22/apps.tgz`; launch them by absolute app
path before Launch Services has registered their names. Semantic Open Settings
failed with HTTP 400; screenshot-guided guest clicks granted Accessibility and
Screen Recording, including guest-only Quit & Reopen.

Guest Code is 1.137.0, commit
`645f29cc3176500b4b5762ba887cf2a7f0ffdf2c`; macOS is 26.5 (25F71).
The companion manifest requires ^1.136.0. `npm --prefix vscode-extension run build`
passed, and its manifest plus `out/src` were installed into guest
`/tmp/k36-extensions/antony.modaliser-companion-dev`. They retain development
manifest 1.3.0, not the released VisualJJ 1.3.0 payload. Modaliser is the retained
development app with metadata 4.0.0. No production source changed and no new
full-suite pass is claimed.

The [installed provider manifest and CSS](custom-editor-evidence/provider-source.json)
identify media-preview 10.0.0 and its image custom-editor contribution. The
installed `media/imagePreview.js` was downloaded and compared byte-for-byte with
the [official script at the tested revision](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/extensions/media-preview/media/imagePreview.js).
Both hashes are in [source/transfer identities](custom-editor-evidence/transfer-source-hashes.txt).
The script restores zoom and offsets, handles modifier keys for zoom mode, and
does not implement a Page Down handler. Space was chosen by an observed native
scrolling control, not by assuming that all browser scrolling keys work.
The minimum version was not separately GUI-tested in this leaf.

Copy the retained [400 × 2400 SVG](provider-editor-evidence/focus.svg) and create
empty `alpha.txt`. Use the shipped VSCode Scheme example, changing only local
F17 to keycode 97 for VNC F6. Use the unchanged k38
[API observer](integrated-browser-evidence/observer.cjs),
[terminal recorder](integrated-browser-evidence/terminal-probe.mjs),
[parts reader](integrated-browser-evidence/read-parts.mjs), and
[digest utility](integrated-browser-evidence/digest.mjs), retaining their k38
guest filenames and output paths. Install the observer with the
[fixture manifest](webview-focus-evidence/observer-package.json) in
`/tmp/k36-extensions/fixture.k26-observer` and launch Code with that
extension-development path, the isolated directories above,
`--disable-workspace-trust --skip-welcome /tmp/k36-project`.
No debugging port, debugger attachment, DOM injection or image body click was used.

The observer records actual `TabInputCustom`, with `TabInputText` as a positive
control. The rendered Image Preview, manifest and fixture support identifying
the built-in image provider; the observer does **not** record the runtime custom
input's `viewType`, so that exact runtime identifier is not independently proved.

## Procedure and observations

Run the terminal recorder inside a visible Code panel terminal using:

```text
env ELECTRON_RUN_AS_NODE=1 "/Applications/Visual Studio Code.app/Contents/MacOS/Code" /tmp/k38-terminal-probe.mjs
```

Open alpha and keep its editor, then open focus.svg. Set 100% using the status
bar zoom picker, without clicking the image body. Initial 100% zoom centres the
image in its green region. Space reveals the blue BOTTOM landmark; Shift-Space
returns upward. Exploratory Home/Page Up/Down attempts did not establish a
scroll effect and are not accepted keyboard probes.

For each retained trial, select the specified starting tab, invoke the terminal
focus palette query, type its fresh uppercase trial label, and press Down.
The stdin records prove the label and `ESC [ B` arrived in the terminal. Capture
the starting screenshot, parts and API state. For an overlay action, press F6,
wait three seconds, capture the overlay, press its visible `j` row, and wait
three seconds. Capture `*-focused.png` **before** pressing Space, then press
Space once, wait 1.5 seconds and capture the after screenshot and records.
There is no intervening focus action between `j` and Space. The action
[ledger](custom-editor-evidence/actions.json) records the tool calls and timestamps.

Every trial below has correct final group 1, zero-based slot 1, exact label
`focus.svg`, the same originating peer, and unchanged ordered selectors within
the trial. The first image token is 3; after the reset it is 5. Every before
terminal record contains that trial's fresh label and Down; every corresponding
after record is byte-for-byte unchanged. That excludes observed terminal input
after selection but does not establish where an ineffective key went.

| Trial | Starting image state | Observed Space effect |
| --- | --- | --- |
| selected — overlay | Already selected, red/MIDDLE boundary visible | [Before key](custom-editor-evidence/selected-focused.png) → [after](custom-editor-evidence/selected-after.png): MIDDLE leaves viewport; green fills it |
| hidden — overlay | Hidden by alpha after scrolling back | [Before key](custom-editor-evidence/hidden-focused.png) → [after](custom-editor-evidence/hidden-after.png): no image/scrollbar change; a later second Space also shows no effect |
| native-group — palette control | Visible image after the failure | [Before key](custom-editor-evidence/native-group-focused.png) → [after](custom-editor-evidence/native-group-after.png): red/MIDDLE boundary scrolls away |
| native-next — palette control | Hidden by alpha | [Before key](custom-editor-evidence/native-next-focused.png) → [after](custom-editor-evidence/native-next-after.png): red/MIDDLE boundary scrolls away |
| hidden-repeat — overlay | Hidden again after resetting the scroll position | [Before key](custom-editor-evidence/hidden-repeat-focused.png) → [after](custom-editor-evidence/hidden-repeat-after.png): no image/scrollbar change |
| recreated — overlay | Both tabs closed/reopened, image set to 100%, then hidden by alpha | [Before key](custom-editor-evidence/recreated-focused.png) → [after](custom-editor-evidence/recreated-after.png): blue BOTTOM landmark enters viewport |
| hidden-center — overlay | Same recreated image, scrolled back to green and hidden again | [Before key](custom-editor-evidence/hidden-center-focused.png) → [after](custom-editor-evidence/hidden-center-after.png): no effect, despite an interior scrollbar position |
| reselected — overlay | Now-visible image after hidden-center failure | [Before key](custom-editor-evidence/reselected-focused.png) → [after](custom-editor-evidence/reselected-after.png): blue BOTTOM landmark enters viewport |

Native controls queried `View: Focus Active Editor Group` and
`View: Open Next Editor in Group` through the palette. **Their dispatched command
IDs were not captured.** Their observed selection/scroll outcomes are retained;
exact attribution to those native IDs must be verified in k41. The same palette
helper queried `View: Close Editor` during reset, but
[the resulting API record](custom-editor-evidence/recreated-closed-tabs.json)
and screenshot show **both editors closed**. Reopening both changes both tokens.
Do not describe this as an isolated image-only close or conclude that recreation
caused recovery. Hidden-center subsequently fails on the same token 5.

## Boundaries and follow-up

The [metadata verifier](custom-editor-evidence/verify-evidence.mjs) checks fresh
terminal controls, no subsequent terminal bytes, exact selectors, real input
classes, recreated tokens, guest/local per-file immutability and matching
companion payload. It does not infer keyboard focus from metadata or turn a
no-effect screenshot into a pass:

```text
node docs/research/custom-editor-evidence/verify-evidence.mjs
```

Its [result](custom-editor-evidence/verification.json) checks eight trials,
152 unchanged guest files, 72 unchanged local source/build/fixture inputs and
33 matching installed companion files. Guest inventories include the installed
companion/observer, fixtures/probes/configuration, Modaliser executable/manifest/
bundled Scheme, Code manifests, media-preview directory and compiled workbench.
They exclude mutable profiles/storage and the runtime Scheme mirror; they are
not a whole-app or final-release-byte freeze. The before inventory preceded all
eight trials; the after inventory followed them before stopping the clone.

The ledger retains timed-out parts-reader attempts; these are not successful
process results. Later reads used a five-second guest limit and were retried
read-only before proceeding. Each retained trial's before/after metadata came
from a successful read. The extra hidden-second-key attempt timed out and has
only its screenshot, not an accepted additional metadata trial. Test pacing
does not measure activation latency or the adapter's 100 ms post-command
API-progress window.

One fresh-context review independently confirmed the visible outcome matrix and
fresh terminal controls. Its findings were all incorporated: missing scroll
does not locate input; palette text does not prove command identity; both tabs
were reset; runtime custom `viewType` was not recorded. These are evidence
qualifications, not a production fix. No second reviewer was used.

The [current adapter](../../vscode-extension/src/editorActivation.ts) explicitly
focuses an already-selected tab, while assuming native traversal focused a newly
selected tab. The differing overlay outcomes make that assumption worth testing,
but do not establish its exact failure mechanism or a safe automatic retry.
k41 must separate native command identity, focus delivery and scrolling/default
behavior, and verify any completion/handoff decision against pinned source.
No Release Notes waiver applies to custom editors. A targeted click remains
authorized if needed, but none was attempted here and no generic AX mechanism
is implied. Graph CLI startup failed with an incompatible active generation;
no graph project, generation or coverage was established. Bounded source reads
were used without stopping other sessions.
