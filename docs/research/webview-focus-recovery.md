# Webview recreation focus limitation

`webview-focus-recovery-k28`, 2026-09-11, isolated a native VSCode focus failure
in a fresh owned VM. **No supported automatic recovery was established.** In
`webview-native-focus-acceptance-k29` the human accepted the observed Release
Notes limitation and asked to continue delivery; the bounded
[acceptance treatment](#accepted-treatment) is now in the current-state spec.
The investigation changed no companion runtime, version identity or host
installation. The subsequent decision changes acceptance of immediate inner
focus for Release Notes only; it does not establish completed delivery.

## What the controls establish

The owned TestAnyware clone is `webview-k28`, freshly cloned from
`testanyware-golden-macos-tahoe`. It uses the retained
[guest setup](editor-overlay-acceptance.md#reproducing-the-guest), k22 app and
companion archives, `/tmp/k26-project`, `/tmp/k26-profile`, and
`/tmp/k26-extensions`. Its alpha file is empty. The public-API observer and DOM
probe are the retained [k27 probes](webview-initial-focus.md#subjects-and-reproduction).
Versions are [recorded](webview-recovery-evidence/versions.json): macOS 26.5,
VSCode 1.137.0 commit `645f29cc3176500b4b5762ba887cf2a7f0ffdf2c`, companion
development bytes labelled 1.3.0, minimum VSCode 1.136.0. Modaliser 4.0.0 was
copied/configured but not launched in this native-boundary investigation; the
earlier actual-overlay evidence remains in k22/k27. No host GUI was driven.

Open alpha, then Help: Show Release Notes. Select alpha's native tab, create a
panel terminal, and leave an unexecuted marker there. Invoke View: Open Next
Editor in Group through the command palette. The target remains group 1,
zero-based slot 1, exact name `Release Notes: 1.137.0`; the observer identifies
`TabInputWebview`. No control clicks the webview body.

| Control | Observed result |
| --- | --- |
| Original bytes, first native navigation from alpha/panel, Tab about 16 seconds later; no earlier CDP attachment in the process | Chat is active afterward; both webview documents are unfocused. [DOM](webview-recovery-evidence/native-tab.json), [tab metadata](webview-recovery-evidence/native-tabs.json). The immediate screenshot preceded visible paint; the later [settled image](webview-recovery-evidence/native-tab-settled.png) is after CDP and is not the observer-free visual control. |
| Original bytes, already-visible webview, click terminal, native Focus Active Editor Group, then Tab | Checkbox receives keyboard focus. [Image captured before CDP](webview-recovery-evidence/selected-tab.png), [DOM](webview-recovery-evidence/selected-tab.json). |
| Original bytes, hide that webview by selecting alpha, click terminal, native next-editor navigation, then Tab | Chat receives focus again. [Image captured before CDP](webview-recovery-evidence/renavigation-tab.png), [DOM](webview-recovery-evidence/renavigation-tab.json). |
| Guest logging enabled, fresh recreation from terminal, then Tab | Same failure, with both workbench and preload logs. [Image](webview-recovery-evidence/final-trace-tab.png), [trace](webview-recovery-evidence/final-trace.json). |
| Guest logging enabled, already-visible webview, terminal then native group focus, then Tab | Checkbox receives focus; workbench sends focus and preload receives it. [Image](webview-recovery-evidence/traced-selected-tab.png), [trace](webview-recovery-evidence/traced-selected.json). |
| Original bytes restored, full Code restart without a debugging port, newly reopened never-body-clicked notes, hide to alpha and terminal, native navigation, then Tab | Chat receives focus. [Image](webview-recovery-evidence/restored-native-tab.png), [launch](webview-recovery-evidence/restored-launch.json). No CDP attachment in this process. |
| Same restored process, already-visible webview, terminal then native group focus, then Tab | Checkbox receives focus. [Image](webview-recovery-evidence/restored-selected-tab.png). No CDP attachment. |

Three-second post-navigation and two-second post-focus pacing, and 700 ms between
Tab and screenshot, are observation choices, not production delays or latency
bounds. Every recreated-frame trace control sends Tab and captures its visible
effect before attaching CDP to that frame. Earlier attachments in the same
process remain a possible process-level influence; the original first control
and the final restored run bound that concern separately.

## The failing boundary

The minimum and installed-commit upstream
[WebviewElement](https://github.com/microsoft/vscode/blob/1.136.0/src/vs/workbench/contrib/webview/browser/webviewElement.ts)
and [preload](https://github.com/microsoft/vscode/blob/1.136.0/src/vs/workbench/contrib/webview/browser/pre/index.html)
sources compared byte-identically. The installed commit's corresponding
[element](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/contrib/webview/browser/webviewElement.ts)
and [preload](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/contrib/webview/browser/pre/index.html)
are the source correspondence for the guest trace. This is source comparison,
not a GUI run on minimum-version VSCode.

For frame `9dc441f3-dd6b-4681-bb9a-e5dbb6c0f79d` in the final trace:

1. Native navigation mounts the iframe while the terminal textarea is active.
2. Focus runs with empty `src`; afterward the workbench active element is that
   iframe. The origin-hash continuation then assigns its URL.
3. When `webview-ready` arrives, the workbench body is active. The delayed
   callback later reads internal focus flag true but `isFocused` false because
   the iframe is no longer the active element. Its guard suppresses `_send`.
   Readiness already preceded the guard in this run: waiting longer does not
   itself restore the missing focus state.
4. Inner-frame promotion records **saved `wasFocused: false`**, so its native
   conditional focus branch does not run. Tab subsequently reaches Chat.

The trace locates lost focus between URL assignment and readiness; it does not
capture the precise Chromium event that removes it. The guard and saved preload
condition are directly observed. Source shows why this becomes permanent until
another explicit focus action: neither readiness handling nor unfocused inner
promotion retries focus.

The positive native group-focus control on a ready visible frame records an
active iframe at the delayed guard, a `send-focus` marker, a preload
`receive-focus` marker and an internal checkbox after Tab. It establishes native
recovery **after recreation has settled**, not an automatic readiness protocol.

## Why this does not yield a companion fix

The public [Tab/TabInputWebview/TabGroups declarations](https://github.com/microsoft/vscode/blob/1.136.0/src/vscode-dts/vscode.d.ts)
provide selected state, group/slot metadata, type and change events. They do not
give a consumer of another provider's tab its inner-frame readiness, DOM focus,
or a `WebviewPanel` handle. The companion's saved group/slot/name contract uses
that public surface.

[Focus Active Editor Group](https://github.com/microsoft/vscode/blob/1.136.0/src/vs/workbench/browser/parts/editor/editorActions.ts)
calls `activeGroup.focus()` without awaiting the delayed webview focus path.
Group-local navigation awaits editor opening, whose
[WebviewEditor input setup](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/contrib/webviewPanel/browser/webviewEditor.ts)
claims the overlay; it does not await inner DOM readiness. The earlier immediate
extra-group-focus experiment [failed](webview-initial-focus.md#controls-and-outcomes).
The tab adapter's 100 ms observation window checks selection progress, not this
readiness boundary, and can return immediately when that progress is visible.

No supported condition within those interfaces was found for scheduling a
reliable automatic retry. This is a bounded API/source finding, not proof that
every possible native command composition is impossible. Arbitrary sleeps,
repeated focus loops, DOM scripting and replacing VSCode's internals were not
adopted. Body clicks were outside this investigation's original production
scope; the human subsequently authorized a targeted pointer/click remedy in
k23. That permission does not demonstrate a working automatic remedy or replace
the retained later native-focus control. No guessed workaround was added.
The native failure supplied the evidence for the human's acceptance decision
below; it did not itself authorize changing the focus criterion.

## Accepted treatment

On 2026-09-12 the human answered the proposed exception and verification scope:
"Accept this release-notes limitation and continue delivery (Recommended)".
The [current-state scenario](../specs/vscode-window-parts.md#scenario-release-notes-recreates-its-webview)
accepts the observed native loss of immediate inner keyboard focus when the
built-in Release Notes webview is created or recreated. Correct saved
group/slot/name selection remains required; a later explicit native Focus
Active Editor Group action on the visible webview may be needed before keys
reach its contents. The exception does not extend to other webviews, editor
types or the VisualJJ sidebar and is independent of the earlier race agreement.

The human retained isolated TestAnyware overlay/native-navigation and
keyboard-probe controls. Final delivery verification must record the initial
focus result and successful later native refocus separately, using the final
versioned bytes. The retained k27/k28 evidence supports this bounded acceptance,
not a new passing immediate-focus test or a universal readiness guarantee.
No additional GUI run or runtime workaround was part of the scope decision.
Fresh identity, the remaining acceptance matrix and host installation remain
with the delivery work.

## Probe fidelity and verification limits

[instrument.mjs](webview-recovery-evidence/instrument.mjs) reads an app and writes
instrumented copies to a separate output directory. Only those copies were
uploaded over the owned guest's files; originals were retained and restored.
Unique anchors fail loudly; the inline module's CSP hash is recomputed.
[trace.mjs](webview-recovery-evidence/trace.mjs) reads memory and performance marks
through CDP. Logging changes timing and guest app checksums; instrumented runs
are diagnostic and never acceptance of a modified VSCode build.

One fresh-context review found a missing saved-branch value in the promotion
logger. This was actionable: it now records `wasFocused` and a separate
promotion-focus return marker; the final trace reran the failing control. The
following limitations are retained explicitly rather than rewriting the probe
into a general debugger:

- `outer-focus-return` means the attempt finished, even if the optional call
  was absent or threw. The adjacent `elementActive` value supplies focus evidence.
- An omitted internal `flag` means undefined, not false. An absent `trace` is
  not evidence that no events occurred. An initial reload activated only the
  preload logger; [that incomplete run](webview-recovery-evidence/traced-native.json)
  is not used for workbench ordering. A full guest Code restart with its own
  `CachedData` moved aside produced the [complete trace](webview-recovery-evidence/traced-restart.json).
- CDP target/context enumeration is a snapshot, can miss concurrent navigation,
  and has no per-request timeout; the guest command supplies the outer timeout.
  Raw evaluation errors are retained. Claimed traces have successful reads for
  the workbench and both extant webview documents, not exhaustive process coverage.
- Logger work precedes some focus branches and scheduling, so timings are not
  uninstrumented bounds. A send marker is an attempt; preload receipt is the
  separate evidence for delivery in the successful control.

Original [before](webview-recovery-evidence/subjects-before.json) and
[after](webview-recovery-evidence/subjects-after.json) hashes match per path for
the archives, observer files, original DOM probe, companion manifest/compiled
JavaScript and two VSCode files. The corresponding
[instrumented pair](webview-recovery-evidence/instrumented-before.json) /
[after](webview-recovery-evidence/instrumented-after.json) and final corrected
[before](webview-recovery-evidence/final-trace-before.json) /
[after](webview-recovery-evidence/final-trace-after.json) each freeze their own
subjects, not the entire profile. No test ran while its probe was being edited.
The restored [before](webview-recovery-evidence/restored-before.json) and
[after](webview-recovery-evidence/restored-after.json) hashes match the original
subject record per path. The owned clone was
[stopped](webview-recovery-evidence/clone-stop.json).

No production behavior changed, so no new inert behavioral regression or
extension-suite result is claimed. Syntax, patch anchors, generated CSP and
retained JSON/trace evidence are checked. The unchanged cancellation and
one-command-at-a-time implementation is not re-proved by these GUI diagnostics.
Graph startup failed on an incompatible active generation, so no graph generation
or coverage is claimed; bounded source reads were used.
