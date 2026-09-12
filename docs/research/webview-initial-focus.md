# Initial webview focus diagnosis

`webview-focus-diagnosis-k27`, 2026-09-11, reproduces the release-notes keyboard
failure with both Modaliser and native VSCode navigation. Correct tab selection
does not establish inner-document focus.
`webview-focus-recovery-k28` subsequently captured the native ordering failure;
see [recovery investigation](webview-focus-recovery.md).
`webview-native-focus-acceptance-k29` records the human's acceptance of the
observed Release Notes limitation and instruction to continue delivery; see the
[accepted treatment](webview-focus-recovery.md#accepted-treatment) and
[current-state scenario](../specs/vscode-window-parts.md#scenario-release-notes-recreates-its-webview).
No supported automatic recovery was established. The initial focus failures
below remain failures; the decision accepts that bounded native behavior and
retains the isolated controls. No production code, version identity or host
installation changed.

## Subjects and reproduction

All GUI actions and diagnostic execution used the owned TestAnyware clone
`webview-k26`, cloned from `testanyware-golden-macos-tahoe` and explicitly pinned
with `--vm webview-k26`. Doctor passed. The clone was
[stopped](webview-focus-evidence/clone-stop.json). No host GUI was driven.
[Versions](webview-focus-evidence/versions.json): macOS 26.5 (25F71), Modaliser
4.0.0, VSCode 1.137.0 commit `645f29cc3176500b4b5762ba887cf2a7f0ffdf2c`.
The companion manifest requires VSCode ^1.136.0. Its development payload still
has the old 1.3.0 identity; delivery must assign a fresh version in k25.

Reuse the [k22 guest setup](editor-overlay-acceptance.md#reproducing-the-guest)
with `/tmp/k26-project`, `/tmp/k26-profile` and `/tmp/k26-extensions`. The apps
and companion archives were the same k22 archives, verified by matching archive
digests. The guest project needs an empty `alpha.txt`. The guest-only example
configuration maps its local leader to VNC F6. Grant Modaliser Accessibility and
Screen Recording in the guest, accepting its guest-only Quit & Reopen. Semantic
`agent press` returned HTTP 400 again; screenshot-guided VNC input was used.

For type observation, copy [observer.cjs](webview-focus-evidence/observer.cjs)
and [observer-package.json](webview-focus-evidence/observer-package.json), named
`package.json`, into `/tmp/k26-extensions/fixture.k26-observer`. Launch Code with:

```text
--user-data-dir /tmp/k26-profile
--extensions-dir /tmp/k26-extensions
--extensionDevelopmentPath=/tmp/k26-extensions/fixture.k26-observer
--remote-debugging-port=9222
--disable-workspace-trust --skip-welcome /tmp/k26-project
```

The development-path flag is necessary in this setup: merely placing the observer
beside the already-discovered companion did not activate it. The observer writes
`/tmp/k26-tabs.json` from public API events and uses actual `instanceof` checks.
Release notes are **TabInputWebview**, alpha is TabInputText. The observer never
selects a tab. Protocol `parts` still does not expose input kind.

Copy [focus.mjs](webview-focus-evidence/focus.mjs) to `/tmp/focus.mjs`. Execute
inside the guest through `testanyware file exec`:

```sh
ELECTRON_RUN_AS_NODE=1 "/Applications/Visual Studio Code.app/Contents/MacOS/Code" /tmp/focus.mjs
```

It reads CDP execution contexts, `document.hasFocus()`, active elements, frame
identities and scroll positions. It sends no input or focus command. CDP
attachment/timing effects are **not ruled out**, so discriminating controls send
Tab and capture its visible effect **before** running this observer. Native
commands are invoked through the command palette; overlay cases use actual
F6 then the rendered `j` release-notes row, not a direct protocol focus request.
The k22 read-only `read-parts.sh` supplies before/after metadata.

## Controls and outcomes

Open alpha with Cmd-P; open release notes with Help: Show Release Notes. To
exercise recreation, select alpha, focus the panel terminal, and navigate back
to release notes. Neither the initial opening nor the navigation uses a webview
body click. The panel contains an unexecuted `K26_PANEL` marker. All cases below
use group 1, zero-based slot 1, exact name `Release Notes: 1.137.0`.

| Control | Result | Evidence |
| --- | --- | --- |
| First fresh opening, then overlay from alpha/panel; five seconds after selection; CDP before Tab | Correct slot/name/token 3; both frames and document focused; Tab reaches `showReleaseNotes` checkbox. This successful trial is not consistently repeatable. | [Fresh kind](webview-focus-evidence/fresh-open.json), [before](webview-focus-evidence/overlay-before.json), [overlay](webview-focus-evidence/overlay.png), [after](webview-focus-evidence/overlay-after.json), [Tab](webview-focus-evidence/overlay-tab.json), [image](webview-focus-evidence/overlay-tab.png) |
| Close/reopen release notes; select alpha and panel; F6, wait three seconds, j, wait 2.5 seconds, Tab; no intervening CDP observation | Correct webview row selected, but Tab reaches Chat. Both webview documents report unfocused afterward. Page Down leaves scroll position zero. | [Tab](webview-focus-evidence/repeat-tab.json), [image](webview-focus-evidence/repeat-tab.png), [Page Down](webview-focus-evidence/repeat-pagedown.json) |
| Later native tab click on that already-visible webview, wait ten seconds, Tab | Checkbox receives focus. Subsequent View: Focus Active Editor Group, wait five seconds, Tab reaches LinkedIn. This proves later native recovery, not fresh recreation success. | [Click](webview-focus-evidence/native-tab-click.json), [group focus](webview-focus-evidence/native-focus-tab.json) |
| Hide webview by selecting alpha, focus panel; View: Open Next Editor in Group, wait ten seconds, Tab | Tab reaches Chat; inner document is unfocused. The native command reproduces the failure without Modaliser input. | [State](webview-focus-evidence/native-next-tab.json), [image](webview-focus-evidence/native-next-tab.png) |
| Guest-only experiment: always issue immediate focusActiveEditorGroup after navigation, reload guest Code, reopen release notes, hide to alpha, panel, F6/j, wait five seconds, Tab | Tab still reaches Chat. A simple immediate extra command is not an established fix. Original payload restored afterward. | [State](webview-focus-evidence/extra-focus-experiment-valid.json), [image](webview-focus-evidence/extra-focus-experiment-valid.png) |
| Restored original bytes, reload Code, newly open release notes, hide to alpha, focus panel, click native release-notes tab, wait ten seconds, Tab | Focus goes to the native tab's Close button; inner document remains unfocused. A first native tab click also fails the inner-focus criterion. | [State](webview-focus-evidence/fresh-native-click-tab.json), [image](webview-focus-evidence/fresh-native-click-tab.png) |
| Click visible body text after that failure, then Tab and Space | Tab focuses The Story of VS Code link; Space moves inner `scrollY` from 0 to 463. Keyboard delivery and scrolling work once body focus exists. | [Tab](webview-focus-evidence/body-tab.json), [Space](webview-focus-evidence/body-space.json), [image](webview-focus-evidence/body-space.png) |

Waits are test pacing, not measured adapter latency or a proposed production
timeout. The ten-second native failures rule out simply observing too early
within the earlier 1.5–2.5 second window for those trials. They do not establish
a universal loading bound. Page Down after Tab has left the webview is not a
discriminating focus test by itself; the DOM readings and body-click control
supply that distinction.

## Source correspondence and remaining uncertainty

The pinned upstream [OverlayWebview source](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/contrib/webview/browser/overlayWebview.ts)
clears the backing webview when released without retained context and creates a
new element when shown again. The observed frame IDs change across navigation,
even while the tab token/name/slot stay stable. This is why a previously shown
tab can still exercise initial DOM focus.

[WebviewEditor](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/contrib/webviewPanel/browser/webviewEditor.ts)
claims the webview during input setup and delegates focus to it.
[WebviewElement](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/contrib/webview/browser/webviewElement.ts)
attempts outer-window focus, then uses a 50 ms delayer whose focus and active
element checks can suppress the inner-focus message.
The [preload document](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/contrib/webview/browser/pre/index.html)
handles focus messages separately from content loading and only focuses the new
inner frame at load when its containing document was focused. The installed
preload source was also read locally.

These paths support investigating asynchronous focus versus recreation. They
do **not** establish which precise callback loses focus in these runs: no event
trace was captured. Nor does one native command's completion establish inner DOM
readiness through the public Tab API. The subsequent
[recovery investigation](webview-focus-recovery.md) traced that seam and bounded
observer effects with original-byte controls, without establishing supported
automatic recovery. The human accepted the observed limitation as described
above. No fixed delay, repeated focus loop or DOM scripting was adopted.
The investigation's original no-body-click production restriction was later
superseded by the human's explicit pointer/click authorization during k23;
the [current spec](../specs/vscode-window-parts.md#test-seams) records that scope.
No automatic click remedy was delivered, and a manual click does not replace
the accepted later native-group-focus control for Release Notes.

## Evidence limits and verification

The final restored-byte native-click/body controls have identical per-path
SHA-256 records [before](webview-focus-evidence/controls-subjects-before.json)
and [after](webview-focus-evidence/controls-subjects-after.json): both archives,
observer files, companion manifest and compiled JavaScript, focus probe and guest
configuration. Both commands exited zero. This is not a claim about profile state
or immutable subjects across the separate mutation experiment. Earlier
`subjects-before.json` retains valid hash output but exits 1 because `defaults`
cannot read Code's JSON product file; the separate successful versions record
corrects that setup probe. An earlier `extra-focus-experiment` capture had no
release-notes tab after reload and is invalid as a focus test; only the explicitly
named `extra-focus-experiment-valid` trial supports the table.

No runtime implementation change was made, so no new automated regression is
claimed. GUI evidence identifies a failure that the inert adapter tests cannot
prove away. Graph discovery again failed at startup because an incompatible
active generation was running; no graph project, generation or coverage is
claimed, and bounded source reads were used without stopping other sessions.
