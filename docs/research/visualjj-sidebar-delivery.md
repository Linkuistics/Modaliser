# VisualJJ sidebar delivery

Delivered by `visualjj-sidebar-delivery-k15` on 2026-09-11. The exported
`code:focus-visualjj` operation and the shipped and live top-level `v` / `VisualJJ`
rows implement [decision 10](../specs/vscode-window-parts.md). Companion 1.3.0
adds only the fixed `focus-visualjj` notification and capability, retaining
protocol 1 and the released Grove cleanup operation (five methods total).
Version 1.2.0 already identifies the separate browser-tab increment; it is not
reused here.

## Runtime boundary

The Scheme operation takes a fresh `parts` reading on each press, validates the
reply's peer against the socket it dialed, checks the advertised capability, and
sends once to that peer. Missing, incompatible, malformed, or failed delivery
produces a Modaliser explanation. It never retries through a changed pointer.

The companion checks initiating-window focus, awaits registration of
`visualjj.isl.focus`, rechecks focus, reads effective unscoped
`visualjj.showMainViewInPanel`, and dispatches the fixed command with
`{ preserveFocus: false }`. Absent/disabled VisualJJ, panel mode, malformed
preferences, and command failures have bounded notification outcomes. There is
no arbitrary command interface, preference write, extension installation or
enablement, repository operation, or notification response frame.

The adapter cites the official VSCode 1.136.0 API and workbench source beside
the calls; the manifest's minimum API is 1.136.0. The guest runs VSCode 1.137.0,
commit `645f29cc3176500b4b5762ba887cf2a7f0ffdf2c`, with VisualJJ 0.35.1. Earlier
command-delivery research remains in
[visualjj-command-delivery.md](visualjj-command-delivery.md).

## Automated verification

All checks ran against the final runtime, tests and payload before guest transfer
and host installation. The [269 subject hashes](visualjj-sidebar-evidence/automated-subjects.json)
were checked again after installation and remained identical.

| Check | Result and evidence |
| --- | --- |
| `MODALISER_TEST_CONFIG_COPY=/tmp/k15-live-copy/config.scm swift test --filter 'ConfigDslTests\|ModaliserAppsVscode\|ModaliserVscodeGroveCleanupTests\|ModaliserVisualjjTests\|ModaliserJumpList'` | [169 tests, 11 suites passed](visualjj-sidebar-evidence/swift-final.log) |
| `npm --prefix vscode-extension test` | [96 tests, 12 suites passed](visualjj-sidebar-evidence/npm-final.log) |
| `scripts/check-decision-free.sh` | [Passed](visualjj-sidebar-evidence/decision-free.log) |
| `scripts/check-portable-surface.sh` | [Passed](visualjj-sidebar-evidence/portable.log) |
| `scripts/build-app.sh` | [Built and signed development app, payload 1.3.0](visualjj-sidebar-evidence/build-final.log) |

The new tests cover capability advertisement, malformed/missing compatibility,
pointer movement without redirection, send failure without retry, focus loss
across availability awaits, effective preference changes during that await,
absence, thrown failures, exact adapter arguments, hostile notification params,
and zero reply bytes through a real Unix socket. Red tests preceded each new
behavior and the exact-adapter seam.

The shipped example and a temporary, flattened copy of the live configuration
load through inert seams. Their actual three-provider compositions receive
eight canned rows per panel, forcing promoted leaders. Tests inspect the
`VisualJJ` label, exact bound procedure, terminal action node, and disjointness
of `v` from all provider keys. No host native input thunk or live `root.scm` was
executed. After the one-line live patch, all nonblank lines of its flattened
composition matched the tested copy (the flattening expression consumed one
extra blank line after the last include).

One fresh in-session reviewer found no runtime defect and identified a missing
test of the exact VSCode adapter arguments. Extraction of the narrow adapter
and its passing inert test resolved that finding. Graph discovery was
unavailable because the CLI refused the active incompatible generation. No
graph project, generation, or coverage is claimed; bounded source inspection
was used without stopping another session's graph process.

## Isolated editor acceptance

All GUI interaction used the owned testanyware clone `visualjj-k15`, macOS Tahoe
26.5 (25F71), with a guest-owned Code profile and extension directories. The
final app build was transferred before acceptance. Host windows, terminals,
editors and Groves were never driven or restarted for these checks.

Input adaptation: VNC F17 did not activate the guest overlay. The guest-only
configuration mapped its local leader to keycode 97 (F6). Every action below
used **F6, then the actual overlay's `v` row**. The host and shipped F17 mapping
remain unchanged; this is evidence for the overlay action, not VNC F17 delivery.
The [rendered row](visualjj-sidebar-evidence/overlay-row.png) is visible at top
level. Harmless Tab/Shift-Tab navigation supplies keyboard-focus evidence.

The disposable folders `/tmp/k15-project` and `/tmp/k15-second` contain probe
text files. These are project folders, not initialized Jujutsu repositories;
the VisualJJ onboarding webview supplied focus targets. No onboarding identity
was submitted and no repository command was invoked. This proves sidebar
delivery and keyboard focus, not repository graph rendering or operations.

| Starting condition / action | Observed result | Visual evidence |
| --- | --- | --- |
| Editor, sidebar hidden | Sidebar revealed; Tab focuses VisualJJ name input with visible caret | [Before](visualjj-sidebar-evidence/editor-hidden-before.png), [after](visualjj-sidebar-evidence/editor-after.png), [focus](visualjj-sidebar-evidence/editor-tab-focus.png) |
| Invoke again while VisualJJ focused | Sidebar stays visible; Tab advances to email input | [Repeat focus](visualjj-sidebar-evidence/repeat-tab-focus.png) |
| Integrated terminal prompt focused | Sidebar receives action; Tab outlines VisualJJ documentation link | [Before](visualjj-sidebar-evidence/terminal-before.png), [focus](visualjj-sidebar-evidence/terminal-tab-focus.png) |
| Two editor windows, initiating sidebar hidden | Only initiating window reveals VisualJJ; other window retains Explorer/editor; Shift-Tab returns to webview link | [Before](visualjj-sidebar-evidence/two-windows-before.png), [after](visualjj-sidebar-evidence/two-windows-after.png), [focus](visualjj-sidebar-evidence/two-windows-focus.png) |
| User panel preference true, no workspace override | Native notification explains sidebar preference; action opens no substitute panel | [Before](visualjj-sidebar-evidence/user-panel-before.png), [after](visualjj-sidebar-evidence/user-panel-after.png) |
| User true, workspace false | Effective sidebar setting wins; sidebar name field receives Tab focus | [Focus](visualjj-sidebar-evidence/workspace-sidebar-after.png) |
| User false, workspace true | Effective panel setting wins; notification, no substitute panel | [Before](visualjj-sidebar-evidence/workspace-panel-before.png), [after](visualjj-sidebar-evidence/workspace-panel-after.png) |
| VisualJJ absent | Native unavailable notification; editor unchanged | [Before](visualjj-sidebar-evidence/absent-before.png), [after](visualjj-sidebar-evidence/absent-after.png) |
| VisualJJ installed but disabled via `--disable-extension visualjj.visualjj` | Same unavailable outcome, no enablement | [Launch](visualjj-sidebar-evidence/disabled-launch.json), [before](visualjj-sidebar-evidence/disabled-before.png), [after](visualjj-sidebar-evidence/disabled-after.png) |
| Companion absent, VisualJJ installed | Modaliser explains missing compatible companion and convenient restart | [Launch](visualjj-sidebar-evidence/missing-companion-launch.json), [dialog](visualjj-sidebar-evidence/missing-companion-after.png) |
| Companion 1.1.0 active after 1.3.0 copied | Same old socket still lacks capability; Modaliser explains unsupported active companion | [Old peer](visualjj-sidebar-evidence/old-peer-before-install.json), [installer](visualjj-sidebar-evidence/old-peer-install.json), [same peer after copy](visualjj-sidebar-evidence/old-peer-after-install.json), [overlay](visualjj-sidebar-evidence/old-companion-overlay.png), [dialog](visualjj-sidebar-evidence/old-companion-after.png) |
| Restart guest after installation | Fresh peer now advertises `focus-visualjj` | [Reply](visualjj-sidebar-evidence/restarted-peer.json) |

VisualJJ itself automatically opened an editor panel when preparing each panel
preference case. That setup panel was closed before the measured overlay
invocation; the before images establish the starting state.

Each case has before/after JSON beside its image, recording SHA-256 for user
settings, keybindings, and workspace settings (plus the second workspace where
relevant). Repeat uses `editor-after.json` as its before reading. All 11
[per-path comparisons](visualjj-sidebar-evidence/digest-comparison.json) match.
Some testanyware `file exec` responses report timeout/exit -1 **after printing
all requested hashes**; those original responses are retained and are not
represented as successful process exits. Comparisons require every before path
to appear with the same digest afterward. A final
[successful digest command](visualjj-sidebar-evidence/guest-final-digests.json)
also records settings, both text probes, library and compiled handler. The
guest's final capability query exited successfully. The owned clone was
[stopped](visualjj-sidebar-evidence/clone-stop.json).

The matrix establishes the normal contributed sidebar placement. Public APIs
cannot acknowledge actual view placement/focus; user-relocated views are not
reset, and remote extension-host placement was not tested.

## Installed and active state

The tested `.build/release/Modaliser.app` was staged, compared recursively,
installed at `/Applications/Modaliser.app`, and compared again with no
differences. Its bundled `vscode.sld` matches the tested source. The bundled
installer installed companion **1.3.0**; compiled installed files match its
payload. Only then was the live included VSCode screen patched with
`(key "v" "VisualJJ" code:focus-visualjj)` after the unchanged strict-focus
Explorer row. [The complete live diff](visualjj-sidebar-evidence/live-binding.diff)
is one added row: Grove cleanup, cycling, providers, other screens and the
general Apps launcher remain intact. [Installation record](visualjj-sidebar-evidence/host-installation.json),
[installer output](visualjj-sidebar-evidence/host-companion-install.log).

This branch's app metadata remains **4.0.0**; this is a local development build,
not a new tagged release. The previous installed app was 4.4.0. Comparing
runtime source with the released cleanup baseline established that only the
VisualJJ Scheme library/example change affects `Sources/Modaliser` and
`Package.swift`; later browser-tab/release changes were not imported. The
previous app, companion 1.1.0, and live included screen are backed up under
`~/Library/Caches/Modaliser/visualjj-k15-backup/`.

**Activation remains user-controlled:** relaunch Modaliser to load the new
bundled library/configuration and restart VSCode at a convenient point to load
companion 1.3.0. Neither host application was restarted and active host versions
were not probed. Installed bytes alone do not establish active support, as the
guest's old-peer case demonstrates. No editor keybinding prerequisite was added.
