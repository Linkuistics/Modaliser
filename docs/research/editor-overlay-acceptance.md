# Core editor overlay acceptance

`editor-overlay-acceptance-k22`, 2026-09-11, establishes real overlay selection
and keyboard focus for text, text diff and editor-grid terminal tabs. Release
notes selection reaches the correct tab, but this run did not establish initial
keyboard focus. **This is partial acceptance, not completed all-editor delivery.**
`webview-initial-focus-k26` resolved that finding through diagnosis and explicit
human acceptance. Its
[follow-up diagnosis](webview-initial-focus.md) reproduces the failure with
native navigation and fresh native tab clicks. The
[recovery investigation](webview-focus-recovery.md) established later native
refocus without a supported automatic remedy; the human accepted the bounded
[Release Notes limitation](webview-focus-recovery.md#accepted-treatment) in k29.
Provider, group/preview and final-byte installation checks remain open.

## Subjects and isolation

All GUI input used the owned, explicitly pinned testanyware clone
`all-editor-k18`, created from `testanyware-golden-macos-tahoe`. Its macOS is
26.5 (25F71); VSCode is 1.137.0, commit
`645f29cc3176500b4b5762ba887cf2a7f0ffdf2c`. The clone was
[stopped successfully](editor-overlay-evidence/clone-stop.json).
No host app, editor, terminal or Grove was driven or restarted, and no changed
payload was installed on the host.

The guest overlay host is a copy of the app delivered by k15, metadata 4.0.0.
It retains the released VisualJJ companion in its bundle, but Code was launched
with a separate guest-only extensions directory containing the current compiled
all-type companion. Its manifest still says 1.3.0: **these development bytes
are identified by digest and are not the released VisualJJ 1.3.0 payload**.
The final installation leaf must assign a fresh identity and test its final
versioned build. The only difference between the host app's bundled Scheme tree
and this session's source Scheme tree was a comment in `apps/vscode.sld` about
legacy inert rows; no runtime Scheme change was substituted in the guest.

Evidence records the [transferred archive/configuration digests](editor-overlay-evidence/transfer-hashes.txt),
[host app files](editor-overlay-evidence/host-app-hashes.txt) and corresponding
[guest versions and app files](editor-overlay-evidence/guest-versions.json).
The compiled JavaScript file hashes in
[the local build](editor-overlay-evidence/compiled-hashes.txt) match each
corresponding guest file in the subject record after normalizing directory roots.

`npm --prefix vscode-extension test` passed **134 tests in 12 suites** with
zero failures: [full log](editor-overlay-evidence/npm.log).
The [33 source/manifest/test input digests](editor-overlay-evidence/source-hashes.txt)
were recorded before this retained run and
[checked afterward](editor-overlay-evidence/source-hash-check.log).
The [guest before](editor-overlay-evidence/guest-subjects-before.json) and
[after](editor-overlay-evidence/guest-subjects-after.json) records contain
identical per-path hashes for 24 subjects: the archives, guest configuration
input, read-only probe, three project files, manifest and compiled JavaScript.
Both hash commands exited successfully. This does not measure the whole VSCode
profile or settings tree; those are outside this hash claim.

## Reproducing the guest

The golden image contains neither tested app. From this task's source revision:

1. Run `testanyware doctor --json` and `testanyware vm list --json`, then
   `testanyware vm start --platform macos --id <owned-id> --json`. Pass
   `--vm <owned-id>` on every subsequent GUI/file command. Do not reuse another
   session's clone. The installed CLI's help incorrectly suggested macOS was
   unsupported; its actual start succeeded.
2. Archive the k15 `Modaliser.app` and VSCode from `/Applications`, upload the
   archive using `testanyware file upload`, and extract into the guest's
   `/Applications`. For later final acceptance, use the newly built app instead.
3. Compile the source companion with `npm --prefix vscode-extension test`.
   Archive `package.json` and `out/src`, upload, and extract into the guest's
   `/tmp/k22-extensions/antony.modaliser-companion-dev`.
4. Copy `Sources/Modaliser/Scheme/examples/vscode.scm` as guest
   `/Users/admin/.config/modaliser/config.scm`, changing only
   `(leader 'local  F17)` to `(leader 'local  97)` for VNC F6 delivery. This uses
   the actual three-provider example and its real editor action. It is not
   evidence for VNC F17 delivery. The host configuration stays untouched.
5. In `/tmp/k22-project`, create `alpha.txt` containing `alpha` and a newline,
   `beta.txt` containing `beta` and a newline, and `probe.md` containing:

   ```markdown
   # Probe

   [Focus probe](#destination)

   ## Destination

   Keyboard focus target.
   ```

6. Launch Modaliser in the guest. Grant its Accessibility and Screen Recording
   permissions through guest System Settings, including the guest-only
   Quit & Reopen requested by macOS. Launch guest Code with
   `--user-data-dir /tmp/k22-profile --extensions-dir /tmp/k22-extensions
   --disable-workspace-trust --skip-welcome /tmp/k22-project`.
7. Upload [read-parts.sh](editor-overlay-evidence/read-parts.sh) to
   `/tmp/k22-read-parts.sh` and invoke it through `testanyware file exec` for
   before/after readings. It only requests `parts`; it sends no focus action.
   Run it only inside the owned guest. Its Bash syntax and ShellCheck checks
   passed; `shfmt` was not installed on the host.

The semantic `agent press` request for Modaliser's Open Settings button returned
HTTP 400. Screenshot-guided VNC clicks were used after that failure. Code's
accessibility snapshot did not expose focused descendants in this run, so focus
claims below use keyboard effects visible in screenshots, not that empty tree.
Wait for the rendered overlay before pressing its row: 1 second was insufficient
for some initial captures. Later captures used approximately 2.5 seconds before
row selection and 1.5–2.5 seconds before observing keyboard effects. These are
test pacing intervals, **not adapter latency measurements** or evidence for the
100 ms observation bound; k24 retains that measurement requirement.

## Observed cases

The saved slots below are zero-based within group 1, inferred directly from the
ordered `parts.editors` array. Before/after readings retain the same peer, tokens,
row order and names for each case. Final active flags identify the target; the
separate keyboard probes establish focus where marked passed.

| Case | Actual overlay action and result | Evidence |
| --- | --- | --- |
| Already-selected text, terminal-panel focus | Open `alpha.txt` with Cmd-P, create a panel terminal using the command palette, type `K22_PANEL` without Enter. F6 → `h` selects slot 0, token 2. Shift-Right selects one character in `alpha.txt`; status shows column 2 and one selected character. The terminal marker stays unchanged. Passed. | [Before](editor-overlay-evidence/text-before.json), [terminal](editor-overlay-evidence/text-terminal-before.png), [overlay](editor-overlay-evidence/text-overlay.png), [focus](editor-overlay-evidence/text-after-focus.png), [after](editor-overlay-evidence/text-after.json) |
| Release notes, initially never body-clicked | Open `probe.md` then Cmd-Shift-V for markdown preview; use Help: Show Release Notes. Select `alpha.txt`, focus the panel terminal, then F6 → `k`. Slot 2, token 4 becomes active. Tab outlines Chat rather than an internal link. An already-selected repeat followed by Page Down does not visibly scroll. Selection passed; initial keyboard focus remains unproved. | [Before](editor-overlay-evidence/webview-before.json), [overlay](editor-overlay-evidence/webview-overlay.png), [Tab outcome](editor-overlay-evidence/webview-after-focus.png), [after](editor-overlay-evidence/webview-after.json), [repeat](editor-overlay-evidence/webview-repeat-pagedown.png) |
| Release-notes native controls and previously focused body | Clicking the native tab then Page Down also does not visibly scroll. After clicking body text, Tab outlines the internal “The Story of VS Code” link, and Space scrolls. Return focus to the panel terminal, F6 → `k`, then Tab: the internal “Automations (Preview)” link is outlined. Previously focused-body case passed; it does not rescue the initial case. | [Native tab control](editor-overlay-evidence/webview-tab-click-control.png), [body/Page Down control](editor-overlay-evidence/webview-body-click-control.png), [body/Tab control](editor-overlay-evidence/webview-body-tab.png), [Space control](editor-overlay-evidence/webview-space.png), [overlay focus after priming](editor-overlay-evidence/webview-primed-focus.png) |
| Text diff, terminal-panel focus | Open the diff with guest Code CLI `--reuse-window --diff /tmp/k22-project/alpha.txt /tmp/k22-project/beta.txt` and the same profile/extensions flags. Return to alpha and panel focus. F6 → `l` selects slot 3, token 5, `alpha.txt ↔ beta.txt`. Shift-Right selects one character in the modified side; status shows column 2 and one selected character. Passed. | [Before](editor-overlay-evidence/diff-before.json), [overlay](editor-overlay-evidence/diff-overlay.png), [focus](editor-overlay-evidence/diff-after-focus.png), [after](editor-overlay-evidence/diff-after.json) |
| Editor-grid terminal, terminal-panel focus | Use Terminal: Create New Terminal in Editor Area. Return to alpha and panel focus. F6 → `;` selects slot 4, editor token 7, `zsh`. Type `K22_GRID` without Enter: it appears only in the upper grid terminal; lower panel still contains `K22_PANEL`. The same grid terminal also appears independently in the terminal listing with token 6, alongside panel token 1. Passed. | [Before](editor-overlay-evidence/grid-before.json), [both listings](editor-overlay-evidence/grid-overlay.png), [focus](editor-overlay-evidence/grid-after-focus.png), [after](editor-overlay-evidence/grid-after.json) |

The Code diff-launch call timed out at the guest command boundary after the diff
had opened. The `diff-before.json` read also reports timeout/exit -1 after
capturing a complete valid reply. They are not represented as successful process
exits; the before reply, rendered overlay, after reply and keyboard effect are
the evidence. Other retained before/after `parts` records exited successfully.

The protocol does not expose `TabInput` kind. Release notes use the workbench's
webview service: the installed workbench source names `_webviewWorkbenchService`
and opens the `releaseNotes` view. Markdown preview in this VSCode version has
a single resource path and custom-editor presentation; it was setup only and
is not counted as the webview case. k23/k26 must record actual input classes when
preparing their provider/focus fixtures rather than treating a null path as a
type discriminator.

## Remaining acceptance

`webview-initial-focus-k26` traced the native recreation focus failure, and the
human accepted the observed Release Notes limitation in k29. Preserve the
initial-failure and later-native-focus controls under the
[current-state scenario](../specs/vscode-window-parts.md#scenario-release-notes-recreates-its-webview);
that bounded exception does not turn these initial probes into passes or
complete the remaining matrix. `provider-editor-acceptance-k23`
owns custom/notebook/notebook-diff and available unknown kinds;
`editor-group-acceptance-k24` owns duplicate resources, group/slot changes,
empty/many groups, multiple windows, preview controls and latency;
`companion-editor-installation-k25` owns reconciliation, fresh identity and host
delivery with user-controlled restart. Nothing in this result closes those
criteria or proves preservation across every editor/provider.

Graph discovery could not start because an incompatible active generation was
running. No graph project, generation or coverage is claimed; bounded source
reads were used without stopping other sessions.
