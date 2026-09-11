# VSCode tab activation boundary

All editor types must become selectable. The accepted design uses saved strip
position and name within the originating group, with best-effort handling of
changes between discovery and action. The indexed command below has both race
and stable-state routing limitations; group-local native navigation is the
chosen alternative. The companion inspected here supports text, notebook and
custom activation only and omits editor-grid terminals. This is source evidence
for the design, not a delivered all-type implementation.

## Source identity

Inspection used the installed macOS VSCode **1.137.0**, commit
`645f29cc3176500b4b5762ba887cf2a7f0ffdf2c`, under
`/Applications/Visual Studio Code.app/Contents/Resources/app/`.

| Bundle relative to that directory | SHA-256 |
|---|---|
| `out/vs/workbench/workbench.desktop.main.js` | `e04cb8ec68016ccf4557690a2c8c908c3534614af1abe4c5c557157548169d78` |
| `out/vs/workbench/api/node/extensionHostProcess.js` | `110404a6c132243d65b45cfd71bb426229291765828190c8d5bf28873ce2a90d` |

The companion manifest requires `^1.136.0` and pins `@types/vscode` to
`1.136.0`. The compatibility comparison below additionally checks the official
minimum-version source; it does **not** establish compatibility across every
future release in that range. Minified names apply only to the installed bytes.

Graph discovery could not start: the CLI reported an active pre-coordination or
unverified generation. No graph project, generation or coverage was obtained.
The evidence here is direct source inspection with an executable counterexample.

## The positional candidate

`workbench.action.openEditorAtIndex` resolves a zero-based number through the
active editor pane's group, then calls the editor service with the resulting
input. It takes neither a target Tab nor a target group and does not return the
opening promise. The base command accepts numeric indices beyond the nine
numbered keyboard bindings. The second-through-eighth group focus registrations
use grid order and can create a group at the boundary. A list of eight commands
therefore neither supports arbitrary groups nor guarantees no group creation.
See the installed `A7n`/`N7n` functions and the official
[editor command registrations](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/browser/parts/editor/editorCommands.ts).

Those facts make this interleaving possible: the extension checks target A at
index 0; a workbench edit puts B there before the command executes; the handler
opens B. Serializing companion requests does not serialize workbench edits.
Checking the result afterward cannot prevent that activation. Awaiting this
command also cannot serve as the end of an editor-loading critical section.

## Public identity boundary

The inspected extension-host `tabGroups` API exposes events, `all`,
`activeTabGroup`, and `close`. Its API object is frozen. Closing translates API
objects to internal IDs; the exposed object has no activation operation to do
the corresponding reveal. These are positive observations about this API
object, not an exhaustive search of all extension commands. See
[ExtHostEditorTabs](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/api/common/extHostEditorTabs.ts).

The installed workbench's `MainThreadEditorTabs` maintains a lookup from tab IDs
to group and editor input. Its close path uses that lookup. Its move path also
has an internal identity lookup, but moving changes layout and is not evidence
of a supported public reveal operation. A design that requires a workbench-side
identity operation must establish how it can be supported and deployed; the
companion's ordinary `vscode` API has not supplied it here.

The installed editor service obtains `activeEditorPane` from the active group,
not from the currently focused DOM element. Terminal-panel keyboard focus alone
therefore does not prove the pane absent. Conversely, a group without a pane
makes this handler do nothing. Actual keyboard focus from panel terminals,
editor-grid terminals, webviews and pending loads remains a GUI acceptance case.

Preview preservation is **not established** by the command call: the handler
passes no explicit preview/pinned options, and the subsequent service/group/model
path has its own existing-input and configuration behavior. A type-independent
lookup is not proof of type-independent focus or preview preservation.

## Reproduce without driving VSCode

Run from the repository root:

```sh
node docs/research/evidence/tab-activation-source/replay.mjs
```

The replay reads the local manifests and bundle, requires the exact inspected
version, commit and bundle digest, and extracts only the registered handler
expression. It evaluates that expression with inert editor services. It never
loads the application bundle or connects to an editor. A source update fails
the digest check and requires fresh inspection, not a blind hash update.

| Case | Observed service call / state |
|---|---|
| Stable group and tab order | Opens target A |
| Reorder before command handling | Opens substitute B |
| Close/replace before command handling | Opens substitute B |
| Active group changes before handling | Opens substitute B |
| No active pane | Opens nothing |
| Opening promise held pending | Command await completes before loading |

The assertions verify these counterexamples, rather than pretending to fix
them. Stable selection is the positive control. The pending promise is released
and its completion is checked afterward. Every file the replay reads, including
the replay itself, is hashed before and after the run. Its checked output is
stored in [result.json](evidence/tab-activation-source/result.json).

Two temporary mutations checked the instrument: making the stable case expect
B failed with actual A; making every populated case require A passed the stable
case and failed on reorder with actual B. The temporary copies were removed.
This distinguishes a working control from an assertion that always passes.

This is an actual-handler replay against inert services. It demonstrates the
handler's decision boundary; it does not measure RPC timing probabilities,
execute real editor loading, or establish real UI behavior. The missing pane
case is not a simulation of terminal focus.

## Group-local navigation and minimum-version comparison

The public `TabGroups` object at both 1.136.0 and the installed commit exposes
events, getters and close; its move implementation is commented out. The
workbench's internal move operation is not a public reveal operation. A public
tab input wrapper is also not stable identity: ordinary active-tab updates
rebuild it. The saved position/name check does not compare those wrappers.
See [minimum-version tab API](https://github.com/microsoft/vscode/blob/1.136.0/src/vs/workbench/api/common/extHostEditorTabs.ts)
and [installed-version tab API](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/api/common/extHostEditorTabs.ts).

`openEditorAtIndex` has a limitation even when no tab changes: its unqualified
editor-service call uses `findGroup`. With `workbench.editor.revealIfOpen`
enabled, that function prefers a group where the input is already active over
one where it is merely open. Consequently, a duplicate in another group can
win. Modal editor policy can also redirect this service path. This is a source
inference from the [group finder](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/services/editor/common/editorGroupFinder.ts),
not a timing claim or a GUI measurement.

`nextEditorInGroup` and `previousEditorInGroup` instead choose an input in the
active group's sequential tab order. Their shared action resolves that group's
ID and awaits its `openEditor` directly, without the editor-service group finder.
The corresponding group-focus actions wrap across existing groups rather than
using the second-through-eighth registrations. An already-selected tab needs
`focusActiveEditorGroup` to receive keyboard focus. See
[native navigation actions](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/browser/parts/editor/editorActions.ts).

The API group array uses creation order; group navigation uses grid appearance
order and can traverse registered auxiliary/modal parts. Observing group
identities while traversing avoids an incorrect adjacency assumption and has no
eight-group cap. See [editor parts](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/browser/parts/editor/editorParts.ts)
and [tab model construction](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/api/browser/mainThreadEditorTabs.ts).

For ordinary preview-enabled operation, opening an existing input with these
commands does not request pinning or a new position. Native focus still has
effects: it can restore group geometry, clear transient state, and pin a
transient preview when preview mode is disabled. Those effects cannot be
honestly described as universal preview/layout preservation. See
[group opening and transient handling](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/browser/parts/editor/editorGroupView.ts)
and the [existing-input model path](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/common/editor/editorGroupModel.ts).

Group opening awaits the editor-pane operation. That operation waits for a
pending matching input, rechecks it afterward, and marks an older operation
cancelled when a newer operation supersedes it. Active-tab events alone do not
represent completed loading. See [editor-pane loading](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/browser/parts/editor/editorPanes.ts).

The following official-source declarations were extracted with the TypeScript
parser and compared between tag `1.136.0` and the installed commit. Each matched
after whitespace normalization; source-file digests were unchanged across the
comparison. This checks the named declarations, not every dependency or a running
minimum-version editor.

| source area | compared declarations |
|---|---|
| tab API | `ExtHostEditorTabs.tabGroups` |
| navigation | `AbstractNavigateEditorAction.run`, both group-local editor `navigate` methods, `AbstractFocusGroupAction.run`, `FocusNextGroup`, `FocusActiveGroupAction.run` |
| opening | `EditorGroupView.doOpenEditor`, `doShowEditor`, `EditorPanes.doSetInput`, `EditorGroupModel.openEditor` |
| indexed alternative | `doFindGroup`, `registerOpenEditorAtIndexCommands` |

## Adopted contract and remaining acceptance

The [companion-source decision](../adr/0026-vscode-parts-come-from-a-companion-extension.md)
adopts all-type native navigation under the human's position/name rule. The
[peer-addressing decision](../adr/0027-vscode-window-addressed-by-pointer-acted-on-by-peer.md)
retains the token-only wire, and the
[window-parts spec](../specs/vscode-window-parts.md) defines immutable selectors,
basic mismatch refusal, native focus effects and bounded command sequencing.
The original atomic no-substitute requirement is no longer the design target;
no workbench injection is needed or authorized.

The design still needs implementation and an owned testanyware acceptance run.
Cover ordinary previews, group changes, duplicate resources with reveal-if-open
enabled, empty and more-than-eight groups, terminal-panel starting focus,
webview/diff/custom/notebook/unknown inputs where available, editor-grid
terminals, and a saved slot whose name changes or disappears. Native traversal
can visit intermediate tabs and its latency must be observed in that run.
Delivery needs a fresh companion version and the retained copy-and-user-restart
workflow. No GUI was driven by this source investigation.
