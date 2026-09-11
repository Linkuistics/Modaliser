# VisualJJ view-focus delivery: verified limitation

The exact `visualjj.isl.focus` command is reachable through a user keybinding,
but it silently does nothing when `visualjj.showMainViewInPanel=true`. A bare
keystroke wrapper therefore fails the requested unavailable-view explanation.
The next design question is how to obtain window-local availability and report
that condition through a bounded operation.

## Source evidence

Inspected VSCode 1.137.0, commit
`645f29cc3176500b4b5762ba887cf2a7f0ffdf2c`, and VisualJJ 0.35.1
(`visualjj.visualjj-0.35.1-darwin-arm64/package.json`). The extension contributes
activity-bar container `visualjj` and webview `visualjj.isl`, conditional on
`!config.visualjj.showMainViewInPanel`, with no contributed keybindings.

VSCode's [focus registration](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/services/views/browser/viewsService.ts#L557-L602)
derives the command ID from the view ID and calls `openView` with focus enabled.
Its handler discards the result. The [open implementation](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/services/views/browser/viewsService.ts#L302-L325)
returns `null` for a missing container or inactive view descriptor, with no
notification. Both paths were checked in the installed minified workbench;
the matching official source was fetched successfully with curl.

The current companion dispatcher (`vscode-extension/src/dispatch.ts`) accepts
`parts`, `focus-terminal`, and `focus-editor`; it exposes neither view
availability nor a view-focus action. The Scheme input facilities can send the
chord but do not receive its semantic outcome. Reading installed extension files
cannot establish per-window enablement or effective configuration. This is a
bounded failure of the proposed keyboard-only delivery, not proof that every
possible configuration workaround is impossible.

## Isolated editor experiment

On 2026-09-11, testanyware clone `visualjj-k9` was created from the macOS Tahoe
golden. VSCode was copied from the inspected app; VisualJJ was copied from the
inspected extension. Only this session's clone was driven. The guest used
`/tmp/visualjj-user`, `/tmp/visualjj-extensions`, and a disposable
`/tmp/visualjj-project/probe.txt`. No repository operation was invoked.

The guest keybindings contained this unconditional entry:

```json
{"key":"ctrl+alt+v","command":"visualjj.isl.focus"}
```

With panel preference true, VisualJJ initially opened its own onboarding editor
on startup. That editor was closed before the command experiment. No onboarding
identity was supplied. VSCode's keyboard-shortcut troubleshooting was enabled
through its visibly matched palette command, then Ctrl-Alt-V was pressed.
The owned clone was stopped after evidence capture; testanyware confirmed
`stopped: true` for `visualjj-k9`.

- The [dispatch transcript](visualjj-command-evidence/dispatch.json) records
  the user binding resolving to, and invoking, `visualjj.isl.focus`.
- The [result screenshot](visualjj-command-evidence/panel-mode-after.png)
  shows the same Explorer sidebar and text editor, no VisualJJ sidebar, no
  substitute editor panel, and no explanatory notification. The Output panel
  is the troubleshooting log opened before the press.
- [Before](visualjj-command-evidence/before-digests.json) and
  [after](visualjj-command-evidence/after-digests.json) SHA-256 records match
  item by item for settings, keybindings, the workbench bundle, and the VisualJJ
  manifest. The measured press changed none of those subjects. VSCode had
  normalised `extensions.autoUpdate` from false to `"off"` during startup,
  before these digests; it was not a change caused by the measured press.
- As a separate positive control, the test operator explicitly changed the
  disposable profile's panel preference to false. Pressing the same chord then
  displayed the [VisualJJ sidebar](visualjj-command-evidence/sidebar-mode-control.png).
  This establishes visible delivery, not the full keyboard-focus contract.

## Boundary and remaining work

This experiment establishes the silent failure and a positive visibility
control. It is not acceptance of the Modaliser overlay feature: no operation,
binding, or live configuration change has been shipped. The actual overlay,
integrated terminal, repeated keyboard focus, hidden sidebar, second-window,
absent-extension, and disabled-extension cases remain required by the parent
brief. Modaliser's pure suites were not run for this documentation-only boundary.

The bounded design is now in the [window-parts specification](../specs/vscode-window-parts.md#10-the-visualjj-sidebar-action-checks-and-explains-inside-its-own-window)
and the [companion-source decision](../adr/0026-vscode-parts-come-from-a-companion-extension.md).
It adds one fixed notification, advertised by an optional active-peer
capability; VSCode explains unavailable views and Modaliser explains missing
delivery/support. The [peer-addressing decision](../adr/0027-vscode-window-addressed-by-pointer-acted-on-by-peer.md)
keeps the query and action on the same peer. The retained install-and-user-restart
flow is unchanged. Implementation, composition, live adoption, and the full
guest matrix still belong together; this record does not establish those effects.

## API checks supporting the design

These are source findings against the same pinned VSCode commit, not additional
guest results. The installed VisualJJ manifest declares `extensionKind:
["workspace"]`; Modaliser Companion declares UI placement. Stable
[`extensions.getExtension`](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/api/common/extHost.api.impl.ts#L602-L645)
searches the caller's host registry. Its cross-host form requires a proposed
API. An undefined result therefore cannot safely diagnose absence from the
window, particularly in a remote workspace. `isActive` describes activation,
not whether a contributed view can be opened.

[`commands.getCommands`](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/api/common/extHostCommands.ts#L324-L332)
asks the workbench for command registrations; its `true` argument only filters
underscore-prefixed names, leaving `visualjj.isl.focus` visible. The design
uses that exact registration as its availability check, without exporting the
list. The [view-focus registration](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/services/views/browser/viewsService.ts#L557-L602)
places the view's condition on its palette menu and keybinding, rather than
turning the handler into an unavailable-view explanation. Registration alone
therefore still needs the panel-preference check.

The [configuration context reader](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/platform/contextkey/browser/contextKeyService.ts#L150-L174)
resolves `config.visualjj.showMainViewInPanel` with an unscoped configuration
read. The matching public configuration read supplies no URI or language
scope; reading the active editor or first folder would ask a different
question. The [enabled-extension filter](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/services/extensions/common/abstractExtensionService.ts#L1457-L1492)
excludes effectively disabled contributions during extension registration.
The absent/disabled guest cases must verify the actual window after the chosen
enablement state has taken effect; a disk-only change is not evidence of that.

The registered focus command calls asynchronous `openView` without returning
its result. Neither a successful command dispatch nor a delivered notification
acknowledges keyboard focus. Stable sidebar placement and the required failure
cases remain editor acceptance observations, with the existing asynchronous
focus race documented rather than hidden behind a successful promise.
