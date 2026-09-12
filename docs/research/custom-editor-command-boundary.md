# Custom image command and focus boundary

`custom-editor-command-boundary-k42`, decomposed from
`custom-editor-focus-handoff-k41`, 2026-09-12.

**A native navigation command can settle with the correct image selected while
Space still has no scrolling effect.** This is reproduced with the exact native
command ID and through the actual Modaliser overlay. An extra focus command
immediately after navigation passes once after reload, then fails on the next
hide/show cycle. Focusing the current editor before navigation also fails.
Neither experiment is a supported remedy. A later explicit native group-focus
control still restores scrolling on the visible image.

Production source is unchanged. The [current design](../specs/vscode-window-parts.md)
retains the selection and cancellation contract and now states the additional
evidence required before choosing a custom focus handoff. The remaining question
belongs to `custom-editor-ready-focus-k43`: distinguish target focus from default
scroll behavior and establish a supported readiness/target boundary. No custom
waiver, fixed readiness delay, or generic AX mechanism is adopted. Notebook-diff
cell remediation remains outside delivery; the passing Integrated Browser
controls remain independent.

The subsequent [input-targeting study](custom-editor-input-targeting.md)
distinguishes loaded image content from trusted-key delivery: hidden/recreated
failures target the workbench BODY. A supported observation and effective focus
action remain to be established in `custom-editor-native-handoff-k45`.

## Subjects and controls

All GUI actions used the owned TestAnyware clone `custom-focus-k41`, now
[stopped](custom-focus-evidence/clone-stop.json). Setup used the retained k22
app archive, a freshly built source companion, `/tmp/k41-project`,
`/tmp/k41-profile`, and `/tmp/k41-extensions`. No host GUI or installation was
used. Modaliser's development metadata remains 4.0.0; the companion's development
manifest remains 1.3.0, distinct from the released 1.3.0 payload.

Code is 1.137.0, installed product commit
`645f29cc3176500b4b5762ba887cf2a7f0ffdf2c`; guest macOS is 26.5 (25F71).
The runtime observer records `TabInputCustom` and the exact viewType
`imagePreview.previewEditor`, with `TabInputText` as a positive control. The
installed image script matches the official revision already checked in k40,
SHA-256 `a4148ee6aff9afb56f9face6a5171d9ac8b19632a15fcb34e7cbef7c4aa2d886`.
The [source identities](custom-focus-evidence/source-identities.json) name the
pinned files read here. The manifest minimum was not separately GUI-tested.

The [observer](custom-focus-evidence/observer.cjs) records public tab state and
explicit native control calls, including their IDs and settlement. Its
[manifest](custom-focus-evidence/observer-package.json) binds F7 to terminal
focus, F8 to next editor in group, F9 to active editor group focus, F10 to
previous editor in group, and F11 to keep editor. The native IDs are recorded
at `executeCommand`, rather than inferred from palette text.

An initial F9 control went to terminal stdin as `ESC [ 20 ~`: a contributed
command is not automatically excluded from terminal key forwarding. Only after
the guest-only [commandsToSkipShell settings](custom-focus-evidence/settings.json)
took effect did the log record the native call. `native-initial-*` files are
setup diagnostics and are excluded from the accepted matrix. This is a control
failure caught by the command log, not a product focus result.

The fixture is the retained 400 × 2400 SVG at 100% zoom, with an interior green
viewport position. Space brings the blue BOTTOM landmark into view when it
works; Shift-Space returns upward when focus permits. No image-body click,
debugger attachment, DOM injection, or provider modification was used. Clicking
the status-bar zoom picker is setup, outside measured actions. This session's
strip order is image at slot 0, alpha at slot 1, both in group 1; k40's order
was the reverse.

## Measured matrix

Every row begins by invoking terminal focus, typing a unique uppercase label,
and pressing Down. The stdin recorder receives that label and `ESC [ B`.
The image does not respond to that starting control. After selection, the
`focused` screenshot is taken before Space, and `after` follows Space after
rendering settles. Terminal records remain byte-for-byte unchanged across the
selection and target key. Saved peer/group/slot/name and token remain unchanged
within each trial; extension-host reloads create new peers between stages.

`base` is the unmodified built companion. `trace` adds only command logging.
`focus` adds the same logging plus one explicit group-focus call after reaching
the selected target, including after navigation. `prefocus` instead focuses the
current editor before navigating to a different target, retaining original
already-selected behavior. The [generator](custom-focus-evidence/make-experiment.mjs)
reconstructs these guest-only variants from a fresh compiled adapter; their
[hashes](custom-focus-evidence/variant-hashes.json) match the guest inventories.
No variant was copied back to production source.

| Trial | Selection/control | Space effect: before key → after key |
| --- | --- | --- |
| base-group | Visible image; exact native group focus | [Green](custom-focus-evidence/base-group-focused.png) → [BOTTOM visible](custom-focus-evidence/base-group-after.png) |
| base-next | Hidden image; exact native next-in-group | [Green](custom-focus-evidence/base-next-focused.png) → [unchanged](custom-focus-evidence/base-next-after.png) |
| base-selected | Visible image; overlay `h` | [Green](custom-focus-evidence/base-selected-focused.png) → [BOTTOM visible](custom-focus-evidence/base-selected-after.png) |
| base-hidden | Hidden image; overlay `h` | [Green](custom-focus-evidence/base-hidden-focused.png) → [unchanged](custom-focus-evidence/base-hidden-after.png) |
| trace-hidden | Hidden image; logging-only overlay | [Green](custom-focus-evidence/trace-hidden-focused.png) → [unchanged](custom-focus-evidence/trace-hidden-after.png) |
| focus-hidden | First hidden selection after reload; completion-focus overlay | [Green](custom-focus-evidence/focus-hidden-focused.png) → [BOTTOM visible](custom-focus-evidence/focus-hidden-after.png) |
| focus-repeat | Same image hidden again; completion-focus overlay | [Green](custom-focus-evidence/focus-repeat-focused.png) → [unchanged](custom-focus-evidence/focus-repeat-after.png) |
| focus-selected | Now-visible image; completion-focus overlay | [Green](custom-focus-evidence/focus-selected-focused.png) → [BOTTOM visible](custom-focus-evidence/focus-selected-after.png) |
| prefocus-hidden | Hidden image; focus-before-navigation overlay | [Green](custom-focus-evidence/prefocus-hidden-focused.png) → [unchanged](custom-focus-evidence/prefocus-hidden-after.png) |
| prefocus-repeat | Hidden again; focus-before-navigation overlay | [Green](custom-focus-evidence/prefocus-repeat-focused.png) → [unchanged](custom-focus-evidence/prefocus-repeat-after.png) |
| prefocus-group | Visible image after failure; exact native group focus | [Green](custom-focus-evidence/prefocus-group-focused.png) → [BOTTOM visible](custom-focus-evidence/prefocus-group-after.png) |

The [adapter trace](custom-focus-evidence/prefocus-adapter.jsonl) records all
three experimental stages in order. The logging-only row calls next-in-group
and settles on slot 0. Both completion-focus hidden rows record next-in-group
settling on slot 0 before group focus is issued and settles. Both prefocus rows
record group focus settling on alpha before next-in-group selects the image.
The [native-control log](custom-focus-evidence/final-native.jsonl) independently
records the explicit controls. The [action ledger](custom-focus-evidence/actions.jsonl)
includes inputs, screenshots, metadata reads, uploads and reload setup.

These results resolve k40's command-identity and runtime-viewType gaps. They
do not establish the destination of an ineffective Space key. In particular,
unchanged terminal bytes exclude observed terminal input; they do not prove
inner-image focus. The earlier palette next-editor result remains an observed
pass with unknown dispatched identity and palette focus effects. This session
does not retroactively assign it an ID. Reload, first reveal, and one successful
selection are not established remedies.

## Source boundary and design consequence

The pinned [navigation action](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/browser/parts/editor/editorActions.ts)
awaits the chosen group's `openEditor`; the active-group action invokes the
group's focus method. [EditorPanes](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/browser/parts/editor/editorPanes.ts)
conditionally focuses the pane after setting its input. These operations do
not return an acknowledgment from the image document.

[WebviewEditor](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/contrib/webviewPanel/browser/webviewEditor.ts)
delegates focus to its webview. The
[overlay](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/contrib/webview/browser/overlayWebview.ts)
disposes non-retained webview content on release; the image provider does not
request retain-context-when-hidden in its registration. The
[webview element](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/contrib/webview/browser/webviewElement.ts)
attempts outer focus and schedules a guarded, delayed inner-focus message.
Its [preload](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/contrib/webview/browser/pre/index.html)
can focus the outer window when no active inner frame exists, and transfers
focus to a newly loaded frame only under its focus condition. The
[image script](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/extensions/media-preview/media/imagePreview.js)
restores zoom/scroll state and does not cancel Space's default key behavior.

This explains why native command settlement is an insufficient design boundary
for inner focus, and why an already-visible document differs from a hidden
webview being reconstructed. **Which internal guard, frame, or browser default
causes each failed trial was not instrumented.** The trace does not prove a
particular VSCode branch ran, or prove that every hidden image fails. The
restored-frame path is a source-supported hypothesis, not a measured causal
trace. Choosing a delay from the native focus scheduler's implementation would
not supply a supported content-readiness contract.

Keep one bounded `activateEditor(selector)` operation at the existing injected
peer seam. Any future handoff must preserve the originating peer and immutable
group/slot/name selector, wait for pending native commands to settle, revalidate
before later effects, and stop after focus loss, supersession, selector mismatch,
failure or disposal. The latest waiting selection replaces older waiting work;
already-issued commands remain uninterruptible. The 100 ms post-command window
is for public API progress, not image readiness. No caller-selected command or
generic input-emission method is added to the wire.

The remaining design must establish both a target/readiness observation and
an action that produces the image key effect through the actual overlay on
repeated hide/show cycles. Native or accessibility focus and the already
authorized targeted pointer action remain candidates. An AX rectangle or
settable focus attribute alone is insufficient. A click must also account for
the image provider's click-to-zoom behavior. Existing inert adapter tests can
check ownership, cancellation and sequencing; GUI controls must establish
readiness, focus and default scrolling separately. No implementation leaf is
cut until that design exists; its eventual decomposition belongs to planning.

## Verification and reproducibility limits

`npm --prefix vscode-extension run build` passed. The metadata verifier runs as:

```text
node docs/research/custom-focus-evidence/verify-evidence.mjs
```

It checks 11 trials, command identities/sequencing, fresh terminal controls,
unchanged selectors, 157 unchanged guest inputs per experimental stage, 57
unchanged original local inputs, and 33 matching original companion files.
The [verification result](custom-focus-evidence/verification.json) is metadata
evidence; the screenshot pairs supply the scrolling observations. No new
production test-suite or final-delivery pass is claimed.

A separate [stale-sample mutation](custom-focus-evidence/mutation-control.json)
is rejected by the verifier. One fresh-context adversarial review of the
evidence, experimental recipe and spec constraints found no material issues in
its bounded scope; no second review was run.

Inventories cover the named companion and observer payloads, configuration,
fixtures and probes, Modaliser executable/manifest/bundled Scheme, Code
manifests, media-preview directory, compiled workbench and webview preload.
They exclude mutable editor storage and the runtime Scheme mirror, and are
not whole-app inventories. Before/after files compare per path and hash;
experimental stages differ in the compiled adapter. The unchanged local source
inventory spans the complete GUI run. Generated variants are reconstructable
with the retained recipe and hash list; temporary build copies are not required
by the verifier.

TestAnyware sometimes reports process timeout **after complete output**. The
base-stage parts samples retain their complete JSON response and the timeout
envelope; these are not successful process runs. Later samples use a read-only
[response-file probe](custom-focus-evidence/read-parts.mjs), writing a unique
sample label only after receiving and validating the full socket reply. A
separate download and label check establish read completion independently of
the launcher report. The [inventory probe](custom-focus-evidence/digest-file.mjs)
uses the same explicit output-file boundary. Setup and failed launcher attempts
remain in the ledger. None measures activation latency or content readiness.

Use the [k22 guest setup](editor-overlay-acceptance.md#reproducing-the-guest), the
retained SVG and terminal recorder, the supplied observer/settings, and F6 for
the actual overlay via the example's local leader keycode 97. Native controls
use the recorded wrapper keys; they require the skip-shell settings to have
taken effect. The companion variants require a guest Code window reload before
use. Each stage needs its own frozen inventory and fresh terminal-start controls.
Graph startup was unavailable because of an incompatible active generation;
no project/generation/coverage claim is made. Bounded source reads were used.
