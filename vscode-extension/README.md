# Modaliser Companion

A small peer that runs inside each VSCode window and answers Modaliser's
questions about what is open in it, over a Unix-domain socket.

This is not a general-purpose extension and does nothing on its own. It exists
because VSCode's extension API carries what is open *inside* a window —
`window.terminals`, `window.tabGroups` — and nothing reachable from outside
VSCode does. Reading a *rendering* of that state through the accessibility
tree was designed, reviewed and rejected on what the rendering costs; the
reasoning is in Modaliser's own `docs/adr/0026-…` and
`docs/specs/vscode-window-parts.md`, and this README does not repeat it.

## Install

This extension ships **inside** `Modaliser.app`, and Modaliser copies it into
`~/.vscode/extensions` only when you ask it to and confirm — never on its own
initiative. Asking is a row on your VSCode screen, bound in your own
`config.scm`; Modaliser's `examples/vscode.scm` ships it as **Install VSCode
Companion**. Press it, confirm the dialog, then **restart VSCode** — it scans
`~/.vscode/extensions` at startup only, so the press that installs the
extension can never be the press that uses it.

The row hides itself once the version your Modaliser ships is installed, and
comes back when a Modaliser upgrade ships a newer one.

Two consequences worth stating plainly. This is **extension code**, which
VSCode then activates in every window it opens. And uninstalling Modaliser
does *not* remove it — `brew uninstall --zap modaliser`, or deleting the
directory by hand, is what takes it away.

Installing it this way means its upgrade cadence is Modaliser's: an
extension-only fix needs a Modaliser release. The `parts` reply still carries a
protocol version, and Modaliser answers a mismatch with an empty panel and a
log line rather than by interpreting fields whose meaning is not agreed — a
hand-installed or disabled copy is still an ordinary condition.

From a source checkout, `./scripts/install-vscode-extension.sh` builds this
directory and installs it directly, which is the loop to work in when you are
editing `src/`. It is the developer's path; it is not how a released Modaliser
reaches a user's machine.

## What it exposes, exactly

Five methods, and the set is the security surface — a
`commands.executeCommand` passthrough is one line and would turn this into a
remote control for the workbench, so it is not here and does not become here
without a recorded decision.

| method | shape | answer |
|---|---|---|
| `parts` | `{}` | the window's terminals and editor tabs, with a token each |
| `focus-terminal` | `{"token": N}` | **nothing** |
| `focus-editor` | `{"token": N}` | **nothing** |
| `close-editor-if-missing` | `{"token": N}` | **nothing** |
| `focus-visualjj` | `{}` | **nothing** |

Newline-delimited JSON, one `{"id","method","params"}` message per connection.
The four action methods are *notifications*: nothing comes back, and a refusal
therefore leaves no trace on the wire — the **Modaliser Companion** output
channel is where a refused press says why.

An action is refused, silently, when this window is not focused, when the
token names nothing, when its saved editor group/slot/name no longer matches, when its terminal
object has closed, or when it names the other kind of part.

`close-editor-if-missing` additionally requires a clean local `file` text or
custom tab. It checks the live backing URI with `workspace.fs.stat` and closes
only on `FileSystemError.FileNotFound`, preserving focus. Existing resources,
permission/provider errors, virtual resources, notebooks and diffs stay open.
Focus, membership, input identity and dirty state are checked again after the
lookup. Ordinary host dirty-close protection still applies; no save or discard
operation is exposed.

This operation requires companion **1.1.0**. Protocol 1's existing fields and
methods retain their meanings; an older companion simply cannot clean tabs.
After upgrading Modaliser, use **Install VSCode Companion** and restart VSCode.
To adopt Grove cleanup, copy the updated “Grove Leaf” composition and its imports
from the mirrored `examples/vscode.scm` into your own config. Shipping facilities
does not rewrite an existing user config. Cleanup is attempted before live-leaf
lookup, including when the grove is finished or its directory was removed;
reveal and its explorer follow-up remain independent of cleanup success.

## Where it lives on disk

```
~/.config/modaliser/vscode/            mode 0700
  vs-<time>-<pid>-<rand>.sock          one per extension instance
  focused                              the socket path of the focused window
```

A socket name is never reused, because Modaliser addresses an action as *a
socket path plus a token* and a path back in service under a new instance
would be an address that outlived what it addressed. Crashed hosts therefore
leave files behind, and each activation sweeps the ones whose connect is
refused.

## Development

```sh
npm install
npm test        # tsc, then node --test
npm run watch
```

Everything with behaviour in it is written against the `PeerEnv` interface in
`src/peerEnv.ts` and tested against fakes; `src/extension.ts` is the only
module that imports `vscode` at runtime. That is what makes the tests worth
having, so keep decisions out of `extension.ts`.

Editor rows include every input kind and editor-grid terminals. Their tokens
retain the originating group, strip index and exact label from listing time.
Activation refuses a missing or renamed slot and accepts a same-name replacement;
cleanup still requires the original Tab. Changed selectors get new tokens.

The tab-kind classifier takes the `vscode` namespace as an *argument* for the
same reason: the kinds are runtime classes, `instanceof` is the only way to
tell them apart. Classification supplies optional display paths and cleanup
eligibility; it does not gate activation.

The production editor adapter uses bounded native group and tab navigation. It
awaits each command, then allows up to 100 ms for API events to reflect progress.
Only the latest waiting request is kept; it takes over after an already-issued
command settles. Native traversal can focus intermediate tabs. It does not reopen
resources or deliberately move/pin tabs.

Inert tests cover selector checks, sequencing, failure and call routing. Real
keyboard focus, ordinary previews, group geometry and all editor providers need
an owned testanyware clone. See the acceptance matrix in
[the window-parts spec](../docs/specs/vscode-window-parts.md). Never run those
checks against the user's desktop. The all-editor delivery leaf owns the new
companion version, build, installation and user-controlled restart.

## VisualJJ sidebar action

The example's top-level `v` / `VisualJJ` row opens and focuses the fixed
`visualjj.isl` view. No VSCode shortcut setup is needed. The active peer advertises
`focus-visualjj` in the optional `parts.capabilities` array; protocol 1 and the
existing row identities are unchanged. Installed bytes alone do not advertise
support: restart VSCode when convenient after installing the updated companion.

The peer checks the registered view command and the effective, unscoped
`visualjj.showMainViewInPanel` preference in its own focused window. Missing or
disabled VisualJJ, panel mode, and failed reads/dispatch get informational
notifications. The action never changes settings, enables an extension, moves a
view, or performs a repository operation. User relocation is respected; normal
sidebar placement with panel mode off is the supported sidebar configuration.
A successful send does not acknowledge actual view focus.
