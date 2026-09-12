# Integrated Browser reading focus

`integrated-browser-focus-k38`, 2026-09-12. The unchanged all-type adapter
selects the real VSCode Integrated Browser through the actual Modaliser overlay
and gives its page arrow-key scrolling focus. Already-selected, hidden/shown,
and closed/recreated browser cases pass in the owned clone. No browser focus
remedy or implementation-planning leaf is needed. Final delivery bytes and the
remaining group/window matrix still need their scheduled acceptance checks.

The human challenged the starting-focus evidence and asked to revisit earlier
working/failing assumptions and prune unnecessary future work. The accepted
trials below prove starting focus with fresh terminal stdin bytes, then prove
the destination with page key events and viewport movement. A terminal's
`active` flag means active **or most recently active**; the selected-tab flag,
window focus, an unchanged old terminal marker, or a single DOM focus flag
cannot establish where the next key goes.

## Actual editor and pinned focus path

The guest runs Code 1.137.0, commit
`645f29cc3176500b4b5762ba887cf2a7f0ffdf2c`; see the
[version record](integrated-browser-evidence/guest-versions.json). The companion
requires ^1.136.0. [Source identities](integrated-browser-evidence/upstream-sources.json)
pin 18 downloaded files at the tested commit and manifest minimum 1.136.0;
each was compared byte-for-byte with its official URL. The minimum received
source verification, not a separate GUI run.

The [public API observer](integrated-browser-evidence/observer.cjs) records the
browser's actual `tab.input === undefined`, `typeof input === "undefined"`, and
no matching exported `TabInput` class. The adjacent text tab supplies the
`TabInputText` positive control. See the
[selected-browser API record](integrated-browser-evidence/selected-after-tabs.json).
This is a real unrecognised-input fixture, not a type inferred from appearance
or a null path.

The internal [BrowserEditorInput](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/contrib/browserView/common/browserEditorInput.ts)
is a native editor input. The
[main-thread conversion](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/api/browser/mainThreadEditorTabs.ts)
falls through to `UnknownInput` for it, and the
[extension-host conversion](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/api/common/extHostEditorTabs.ts)
returns `undefined` for that kind. The corresponding minimum-version files
have the same relevant behavior. Its content renderer is an Electron
WebContentsView, distinct from a Release Notes webview or a notebook renderer.

[BrowserEditor.focus](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/contrib/browserView/electron-browser/browserEditor.ts#L538)
asks its registered contributions to claim focus. The
[WebContentsView renderer](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/contrib/browserView/electron-browser/features/webContentsViewRendererFeature.ts#L153)
first focuses its workbench container, then schedules a 10 ms native focus
handoff. The callback checks document focus and that the container is still
active; a visible model receives `focus()`. Its visibility-refresh path can
retry when the view becomes visible. A blank browser with no URL does not claim
this page-focus path. The
[native view](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/platform/browserView/electron-main/browserView.ts#L954)
normally requires its owning window already focused before calling
`webContents.focus()`. These guards and the relevant focus handoff also exist
in the minimum-version sources.

The existing adapter's fixed group-local next/previous-editor and next-group
navigation, plus explicit Focus Active Editor Group for an already-selected
tab, remain the production path. Their minimum/source boundary is recorded in
[all-tab activation research](vscode-tab-activation-boundary.md). **Browser:
Open Integrated Browser** creates the fixture during setup; it is not a
selection remedy. The browser's URL-input focus action targets the address bar
and does not supply reading focus. No browser-specific command, native AX
operation, pointer handoff, protocol field, retry or new setting is added.

## Reproduction and discriminating controls

All GUI and guest commands used the explicitly pinned owned TestAnyware clone
`integrated-browser-k38`, created from `testanyware-golden-macos-tahoe` and now
[stopped](integrated-browser-evidence/clone-stop.json). Doctor passed. Guest
macOS was 26.5 (25F71); Modaliser metadata was 4.0.0. No host GUI was driven,
and no host installation or restart was performed.

Use the [k22 app/setup recipe](editor-overlay-acceptance.md#reproducing-the-guest)
with `/tmp/k38-project`, `/tmp/k38-profile`, and `/tmp/k38-extensions`.
The apps came from the retained k22 archive. Run
`npm --prefix vscode-extension run build`, then install its `package.json`
and `out/src` into guest
`/tmp/k38-extensions/antony.modaliser-companion-dev`. These development bytes
still carry manifest 1.3.0; they are not the released VisualJJ 1.3.0 payload.
Use the current shipped VSCode Scheme example, changing only local F17 to
keycode 97 for VNC F6. This exercises the real overlay action; it does not test
VNC transport of F17. Grant Accessibility inside the clone.

Install the [observer](integrated-browser-evidence/observer.cjs) with the
[existing fixture manifest](webview-focus-evidence/observer-package.json) as
`/tmp/k38-extensions/fixture.k26-observer`. Launch Code with the isolated
profile/extensions paths, that extension-development path,
`--disable-workspace-trust --skip-welcome /tmp/k38-project`, and no debugging
port. The observer only reads public tab/group state; no debugger or DOM probe
was attached. Create empty `alpha.txt` in slot 0.

Copy [reading-server.mjs](integrated-browser-evidence/reading-server.mjs),
[terminal-probe.mjs](integrated-browser-evidence/terminal-probe.mjs),
[read-parts.mjs](integrated-browser-evidence/read-parts.mjs), and
[digest.mjs](integrated-browser-evidence/digest.mjs) to their corresponding
`/tmp/k38-*.mjs` guest paths. Run the server with Code's bundled Node runtime:

```text
env ELECTRON_RUN_AS_NODE=1 "/Applications/Visual Studio Code.app/Contents/MacOS/Code" /tmp/k38-reading-server.mjs
```

Open **Browser: Open Integrated Browser** and navigate to
`http://127.0.0.1:8765/reading`. Its title is `K38 Reading`, in group 1, slot 1.
The ordinary long page has no links, controls, editable elements or autofocus.
Its listeners record keys, focus and scrolling to a guest-loopback log and
update a visible badge. They do not focus, click, select, scroll, prevent default
key behavior or redirect input. Run the terminal probe using the same Node
invocation in a visible Code panel terminal; it requires a TTY and records real
raw stdin bytes, including arrow sequences.

For **each** accepted trial:

1. Establish its initial selected tab, then invoke **Terminal: Focus Terminal**.
   Type the fresh trial label (`SELECTED`, `HIDDEN`, `RECREATED`, `NATIVEGROUP`
   or `NATIVENEXT`) and press Down. Capture the terminal's literal input and
   `ESC [ B` bytes; the page log must not advance in response. This is the
   starting-focus positive control and page negative control.
2. Capture before screenshot, terminal/page logs, read-only parts and API state.
   For overlay cases press F6, wait three seconds for the overlay, capture it,
   press its browser row key `j`, and wait three seconds. For native controls
   use the named command below through the palette, with the same post-action
   pacing. No page body click was used anywhere in these trials.
3. Press Down five times, about 300 ms apart; wait about one second and capture
   the same observations. No intermediate click, Tab traversal, element
   selection or additional focus command occurs between selection and these
   arrows. The keys must reach the page, move its viewport, and add no terminal
   bytes. Empty selection and active `BODY` distinguish reading from selecting
   text or typing in a control.

The [action ledger](integrated-browser-evidence/actions.json) retains the 147
final-trial tool calls and host start timestamps. These pacing intervals are
not activation-latency or load-readiness measurements. The adapter's 100 ms
post-command API-progress window does not promise content readiness within
100 ms or make an immediate key before native focus settles reliable.

## Observed outcomes

Every row below recorded five `ArrowDown` page key events with document focus,
active `BODY`, empty text selection and no new terminal bytes after selection.
Each target was group 1, zero-based slot 1, exact name `K38 Reading`, in the
same originating peer. Its row token was 3 for the first two trials and freshly
minted as 4 after closing/recreating the editor. Tokens and ordered labels/groups
remained stable within each trial; no replacement/reopen was requested by the
selection operation.

| Trial and operation | Initial selected tab | Page viewport y | Screenshots |
| --- | --- | --- | --- |
| Already-selected browser, actual overlay | K38 Reading | 200 → 400 | [before](integrated-browser-evidence/selected-before.png), [overlay](integrated-browser-evidence/selected-overlay.png), [after](integrated-browser-evidence/selected-after.png) |
| Browser hidden by alpha, actual overlay | alpha.txt | 400 → 600 | [before](integrated-browser-evidence/hidden-before.png), [overlay](integrated-browser-evidence/hidden-overlay.png), [after](integrated-browser-evidence/hidden-after.png) |
| Browser closed, newly opened at the same URL, then hidden by alpha; actual overlay | alpha.txt | 0 → 200 | [before](integrated-browser-evidence/recreated-before.png), [overlay](integrated-browser-evidence/recreated-overlay.png), [after](integrated-browser-evidence/recreated-after.png) |
| Native Focus Active Editor Group | K38 Reading | 200 → 400 | [before](integrated-browser-evidence/native-group-before.png), [after](integrated-browser-evidence/native-group-after.png) |
| Native Open Next Editor in Group | alpha.txt | 400 → 600 | [before](integrated-browser-evidence/native-next-before.png), [after](integrated-browser-evidence/native-next-after.png) |

Adjacent `{trial}-{before,after}-{terminal,events}.jsonl`, `parts.json` and
`tabs.json` files retain the raw evidence; `{trial}-focused.png` captures the
post-selection view before the arrow probe. The
[evidence verifier](integrated-browser-evidence/verify-evidence.mjs) checks the
terminal controls, page events/scroll deltas, selectors, actual input kind and
per-file immutability. Run:

```text
node docs/research/integrated-browser-evidence/verify-evidence.mjs
```

The retained [verification result](integrated-browser-evidence/verification.json)
passes all five trials. Earlier `terminal-control*`, `page-initial`,
`input-kind*` and `selected-events` captures are setup/exploratory evidence;
they are not additional accepted trials.

## Evidence boundaries

The [guest before](integrated-browser-evidence/subjects-before.json) and
[after](integrated-browser-evidence/subjects-after.json) inventories have
identical SHA-256 values for all 141 enumerated files: installed companion and
observer, fixture and diagnostic inputs, input/installed configuration,
Modaliser executable and bundled Scheme, and Code manifests and three compiled
runtime files. The [local before](integrated-browser-evidence/source-before.json)
and [after](integrated-browser-evidence/source-after.json) inventories match for
58 source/build/diagnostic inputs; a subsequent per-file check also passed.
All 33 companion manifest/compiled files
[match the installed guest bytes](integrated-browser-evidence/companion-match.json).
This does not freeze the entire Code app, mutable profiles/settings/storage or
Modaliser's runtime Scheme mirror. The app archive is a retained development
app, not a newly built final delivery app.

An early hash command used the wrong Scheme bundle path and failed. The valid
before inventory was regenerated using
`Contents/Resources/Modaliser_Modaliser.bundle/Scheme`, after adding the final
probes and before all five accepted trials. The
[after command](integrated-browser-evidence/hash-after-command.json) exited zero.
The ledger also preserves one timed-out recreated-after parts read; its retry
was read-only and involved no intervening GUI/key action. A tool timeout is not
counted as a successful observation. During setup, Reload Window left a stale
focused-peer pointer until ordinary app focus left and returned; acceptance
used the resulting current peer. No listing setting or production fix was added.

The companion build passed. No production source changed and no new full-suite
test pass is claimed. The executable observation verifier supplies evidence
checks, not a simulation of focus. A formal model would not establish this
external native key effect; the existing inert adapter seam remains responsible
for sequencing and cancellation. Graph discovery failed with the active
generation incompatibility; no graph project, generation or coverage was
established. Source conclusions use bounded direct reads.

## Reassessment and delivery scope

One fresh-context, read-only adversarial review audited earlier raw screenshots,
DOM evidence and future-task premises. Its findings are resolved as follows:

- **Keep the actual notebook-diff failure.** k30/k33 show new `;2C` terminal
  input after Shift-Right, including native controls; the workbench probe names
  the terminal textarea. A cell click restores a distinct cell selection.
  These are key effects, not a conclusion from a stale active flag. Notebook
  cell focus itself passed; an unfocused notebook renderer iframe is not its
  cell editor's focus state. Neither result predicts browser reading focus.
- **Withdraw notebook cell-focus remediation from this delivery.** The human
  does not use notebooks and requested pruning after this focus audit. The
  verified browser case needs no shared remedy. Prune notebook-focus-handoff-k39
  and provider-focus-remedy-k35; close provider-focus-remedy-k34 with its target
  discovery preserved. Do not claim a notebook remedy was delivered or that
  every possible native remedy was excluded. Retain all notebook row-selection
  coverage and explicitly record the notebook-diff cell-focus limitation.
- **Keep custom keyboard acceptance independent.** k30's image DOM was focused
  and the before/after viewport stayed at y=960 in the same green image area.
  Page Down did not discriminate working from broken focus. k36 needs a useful
  key-effect probe with fresh terminal controls, not a prerequisite notebook
  remedy or a presumed generic focus defect.
- **Keep the bounded loading measurement.** k32 measures command settlement
  versus API progress, separately from content readiness. Prior pacing did not
  measure latency or demonstrate a load failure. Remove the remedy dependency
  and the obsolete real-unknown-fixture gap; this browser now supplies one.
- **Reconcile stale premises.** k37 already established native AX discovery;
  only its action/handoff remain unproved. Earlier Release Notes statements
  excluding body clicks describe the earlier scope, superseded by the human's
  later pointer authorization. Its actual native failure and accepted later
  native-focus control remain valid and specific to Release Notes.

The [current spec](../specs/vscode-window-parts.md#scenario-integrated-browser-page-focus)
records the working browser contract and the bounded notebook limitation.
k24 retains split-group/window ownership, stale selectors and preview checks,
including this browser. k25 repeats all three browser overlay cases and native
controls on its fresh versioned final bytes before installation. These trials
cover one loaded ordinary page in one group/window, not arbitrary websites,
page key handlers, blank/error/loading pages, all VSCode versions, or the
unperformed delivery matrix. Reopen notebook cell-focus design only for a new
user requirement or evidence that an in-scope editor needs that mechanism.
