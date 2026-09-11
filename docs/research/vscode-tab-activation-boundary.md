# VSCode tab activation boundary

All editor types must become selectable, but the inspected positional command
does not establish the existing exact-tab-or-nothing requirement. The current
companion still supports text, notebook and custom activation only; it omits
editor-grid terminals. This evidence establishes a constraint on the next
design, not a delivered all-type implementation or proof that no other
mechanism exists.

## Source identity

Inspection used the installed macOS VSCode **1.137.0**, commit
`645f29cc3176500b4b5762ba887cf2a7f0ffdf2c`, under
`/Applications/Visual Studio Code.app/Contents/Resources/app/`.

| Bundle relative to that directory | SHA-256 |
|---|---|
| `out/vs/workbench/workbench.desktop.main.js` | `e04cb8ec68016ccf4557690a2c8c908c3534614af1abe4c5c557157548169d78` |
| `out/vs/workbench/api/node/extensionHostProcess.js` | `110404a6c132243d65b45cfd71bb426229291765828190c8d5bf28873ce2a90d` |

The companion manifest requires `^1.136.0` and pins `@types/vscode` to
`1.136.0`. This inspection does **not** establish compatibility across that
entire range. The official source at the installed commit corroborates the
command and tab API paths below; minified names apply only to these bytes.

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

## Required next decision

The implementation needs either a supported mechanism that retains identity
through the workbench mutation, or an explicit human agreement to a weaker
best-effort contract. The evidence does not authorize that weaker contract or
workbench injection. Preserve the token-based wire protocol in either case.
Do not mint all-type tokens while activation is still unsupported.

The eventual implementation must cover observed changes during local awaits,
overlapping requests and the remaining workbench boundary separately. The
existing notebook-loading regressions remain relevant if that path survives.
Real-editor acceptance must use an owned testanyware clone and include preview
state, group changes, duplicate resources, more than eight groups, terminal
focus, webview/diff/custom/notebook/unknown inputs, editor-grid terminals and
closed targets. Delivery still needs a fresh companion version and the retained
copy-and-user-restart workflow.
