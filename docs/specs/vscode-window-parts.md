# vscode-window-parts

## Problem

The F17 VSCode screen carries a **Project listing** — every open VSCode window
as a labelled row — and the human wants the same affordance one level in: the
**editors** open in the frontmost window, and the **terminals** running in it,
each reachable by a jump label from its own alphabet.

The Project listing had its row source to hand: the window enumeration lists
windows, and a **Project** falls out of a window title. Nothing Modaliser can
reach from outside lists what is open *inside* a window. VSCode ships no
scripting dictionary, and the IPC socket its own CLI uses is private and
unversioned, so the source had to be found before either panel could be built.

Separately, a state has **one** `'provider` slot, and the screen is about to
want more than one labelled panel on it. Two providers appending their edge
sets is mechanically fine and silently wrong when it is not, because nothing in
the engine checks.

## Solution

**Both listings come from a companion VSCode extension that Modaliser talks to
over a Unix-domain socket.**

Everything Modaliser wants to know is in VSCode's extension API and nowhere
else it can reach: `window.terminals` gives every terminal with its name whether
or not the panel is shown, and `window.tabGroups` gives every editor tab with
its label and group, plus a URI when its input provides one. A small peer inside
VSCode answers these bounded questions over the transport ADR-0020 established
for herdr.

The **Editor listing** is the editor tabs of the frontmost VSCode window as
overlay rows, in on-screen order. The **Terminal listing** is that window's
terminals, in VSCode's own order. Each row carries a **Jump label**; pressing
one hands **back to the peer that drew the row** a **token** that peer minted,
so the row and its activation selector come from one snapshot. Editor activation
uses the position-and-name check below; it is best effort when VSCode changes
between discovery and action. The token says *which target*, and the peer says
*which window*; a target carrying only the token would be an integer several
windows answer to.

ADR-0026 records why this source and not the accessibility tree, the stored
editor state, or numbered slots — and what would reopen each.

A screen carrying more than one labelled panel composes its providers through a
new merge in `(modaliser jump-list)` that **raises** on a collision the engine
would otherwise resolve first-wins.

The same peer supplies the bounded **VisualJJ sidebar action**: open and focus
its sidebar view, or explain why it is unavailable in this window. This is an
explicit action, so a missing companion produces feedback even though a missing
listing still produces no rows. The [companion-source decision](../adr/0026-vscode-parts-come-from-a-companion-extension.md)
records the scope; decision 10 specifies the behavior.

## Decisions

### 1. The row source is a companion extension, and it reads the model

The extension is the source for **both** listings. It is not a fallback, a
supplement, or a second opinion: the accessibility tree is not read for either
panel, and neither of the two accessibility procedures an earlier draft of this
spec specified is built.

What that buys is one property with many consequences: **the extension reads
VSCode's model, where the earlier design read a rendering of it.** Concretely,
none of the following is part of this design, and every one of them was part of
the accessibility design:

- pinning `workbench.editor.showTabs`, `editor.accessibilitySupport`, or
  `terminal.integrated.tabs.hideCondition`, purely so that the thing to be read
  gets drawn;
- showing the terminal panel before the terminals can be listed — and therefore
  the whole two-step-op-versus-engine-ordering question, which does not arise
  when nothing has to be drawn;
- anchoring on the *absence* of an aria-label, and the empty listing that
  follows a future VSCode labelling the strip;
- choosing between two accessibility attributes whose contents swap at runtime;
- answering nothing while a modal is up;
- treating editor *group* identity as out of reach.

**What the reply carries, and where each field comes from.** All from the
shipped `vscode.d.ts` (VSCode 1.136.2), not from documentation:

| field | source |
|---|---|
| a terminal's name | `Terminal.name` |
| a terminal's cwd | `Terminal.shellIntegration?.cwd?.fsPath` — `null` when shell integration is absent *or* has reported no cwd, which are two distinct optionals and one `null` |
| a terminal's active flag | identity against `window.activeTerminal`. Read its declaration before trusting the name: it is the terminal that has focus **or most recently had focus**, so it is non-`undefined` even with the panel hidden, and it is *not* the same predicate as `Tab.isActive`. A renderer may show it; nothing in the design depends on it |
| an editor's label | `Tab.label` |
| an editor's path | `Tab.input.uri.fsPath` for the input kinds that carry a single `uri`, else `null` — the diff kinds carry `original` and `modified` and **no** `uri` at all (decision 1's table) |
| an editor's active flag | `Tab.isActive` |
| an editor's dirty flag | `Tab.isDirty` |
| an editor's group | `Tab.group.viewColumn` |
| the window's focus | `window.state.focused` |
| the window's workspace | `workspace.workspaceFolders[0].uri.fsPath`, `null` in a window with no folder open |
| the peer's own identity | the socket path this extension instance is listening on |

**Every editor tab receives an action token, regardless of input kind.** The
Editor listing includes text, notebook, custom, webview, text-diff,
notebook-diff, terminal and unrecognised inputs. Input classification determines
the optional path display, never whether the row can be selected.

| input | path display | activation |
|---|---|---|
| text, notebook, custom with a single URI | the URI's filesystem path when available | saved position and name |
| webview, text-diff, notebook-diff, unrecognised input | `null` | saved position and name |
| terminal in the editor grid | `null` | saved position and name |

An editor-grid terminal also remains in the Terminal listing. These are two
ways to reach it, through the tab strip or through the terminal object. Do not
guess a tab-to-terminal correspondence from names, which need not be unique.

**The activation selector is the originating group, the zero-based index within
that group's strip, and the exact displayed tab name.** Capture it when drawing
the row and keep it immutable behind the token. At activation, find the same
group in the peer's current groups and read its current tabs. If the saved slot
does not exist or its label differs from the saved name, stop. Do not search for
the name elsewhere or silently refresh the saved index. The group is a peer-local
reference; the displayed column is not its identity, so a group reorder need
not redirect the selector.

This is the accepted best-effort identification rule. Equal names at the same
position are considered a match, including a replacement with the same name.
There is no atomic check across the extension-host/workbench boundary and no
requirement to prevent every concurrent change. Basic focus, wrong-kind,
missing-group and position/name checks remain useful. Public input-wrapper
object identity is not checked: VSCode can recreate that wrapper during the
very activation being requested.

**Activation uses fixed native navigation commands, independent of tab type.**
First focus the selector's group by bounded group navigation. Then navigate
within that group to the saved index, checking its name before further steps.
Group-local navigation opens the selected existing input directly in its group
and awaits that operation. It avoids the resource-resolution and duplicate-group
redirection of the indexed editor-service command. If the tab is already
selected, explicitly focus the active editor group to request keyboard focus
for its selected pane. Native focus behavior is verified separately below.

The adapter uses only the fixed commands for next/previous group,
next/previous editor in group, and focus active editor group. Traverse group
identities without assuming that the API's group-array order equals native
navigation order. Bound each traversal by the group or tab count when it starts;
use the shorter tab direction when the current selection is known. Refresh the
live reading after each command; stop on a missing target, name mismatch,
observed focus loss, failure or lack of progress. When a command has settled
before the API update arrives, wait briefly for the relevant tab/group event
and re-read, rather than issuing an unchecked next step.

Native navigation may briefly focus intermediate groups and tabs and costs up
to one traversal of each. It does not explicitly create, move, close or reopen
tabs by resource. Ordinary previews retain their preview state and pinned tabs
stay pinned under normal preview-enabled behavior. VSCode still owns focus
effects: it can expand or restore a group, and can pin a transient editor when
previews are disabled. Do not try to reverse those native effects by changing
settings or unpinning tabs.

Only one editor-navigation command is pending per peer. Keep at most the latest
waiting editor selection, and stop an older traversal after its current command
settles when a newer selection is waiting. A timeout or a tab's active flag is
not proof that a pending load completed; never release the command worker on
that basis. Already-issued work cannot be cancelled by this adapter, and no
delayed corrective focus is issued for an obsolete request.

The existing injected peer interface exposes one bounded editor-activation
operation taking the saved selector. Its adapter owns native navigation and
command sequencing; the wire continues to accept only a token. The
[activation source evidence](../research/vscode-tab-activation-boundary.md)
records the checked minimum version, installed source, command behavior and
limits. Real keyboard focus remains a real-editor acceptance test.

**The built-in Release Notes webview has one accepted native-focus limitation.**
When VSCode creates or recreates its content, the saved tab can be selected
while its inner document does not receive keys. Delivery accepts this observed
failure of immediate inner focus: the user may need a later explicit native
Focus Active Editor Group action once the webview is visible. Correct
group/slot/name selection remains required. This exception is confined to
Release Notes and supplies no evidence about another editor's focus. It is
separate from the accepted read-to-act races and adds no automatic retry, delay, DOM manipulation or
VSCode patch. The [native focus investigation](../research/webview-focus-recovery.md)
records the controls on VSCode 1.137.0/macOS 26.5, their limits and the human's
acceptance; it does not establish a focus result for every version or provider.

**Integrated Browser uses the unchanged native activation path.** Its public
tab input is `undefined` on the tested Code 1.137.0, so it supplies a real
unrecognised-input case. Native group focus reaches its WebContentsView through
the browser renderer's guarded focus handoff. Actual-overlay trials from freshly
verified terminal input demonstrate page arrow-key scrolling for already-selected,
hidden/shown and closed/recreated browser content. No browser-specific remedy,
page click or new focus protocol is required. The
[browser evidence](../research/integrated-browser-focus.md) pins installed and
minimum-version source and records the final-byte/group/window checks still due.

**Notebook-diff cell-focus remediation is outside this delivery.** The human
does not use notebooks and requested pruning after the focus audit. Its row
must still select the saved group/slot/name; the observed native cell-focus
failure remains a documented limitation, not a passing keyboard probe or a
delivered fix. Ordinary notebook cell focus passed separately. Target-discovery
research is retained, but no notebook AX/pointer handoff is scheduled. This scope
decision does not waive Integrated Browser, custom-editor, other webview or
VisualJJ keyboard-focus acceptance. Reopen cell-focus design for a new user
requirement or a demonstrated need in an in-scope editor.

**Custom image focus needs a boundary beyond command settlement.** Exact native
next-in-group and actual-overlay controls can select the saved image while
Space produces no scroll. An immediate extra group-focus call after navigation
and a group-focus call before navigation both fail repeated hidden-image
controls. Neither is an adopted handoff. Later explicit focus of the visible
image can restore scrolling; that control is not automatic delivery. The
[command-boundary evidence](../research/custom-editor-command-boundary.md)
records runtime provider identity, command IDs, rejected experiments and limits.

The [input-targeting controls](../research/custom-editor-input-targeting.md)
distinguish this observed failure from loading: a complete image with scroll
room remains unfocused while trusted Space reaches the workbench body. Visible
image focus controls deliver the trusted event to the inner image document and
scroll it. The failure also occurs after both tabs are recreated; it is not
universal, and the internal native focus branch is not established. Readiness
alone must not be treated as input delivery. Diagnostic document access is not
an adopted production observation of provider content.

**Native image focus has an effective isolated control, with binding still
unresolved.** Setting `AXFocused` on the content's native image web area restores
trusted Space scrolling in observed hidden and recreated failures without
changing zoom or the pre-key scroll position. The immediate native read can
remain false after the setter returns success; a later native focus reading
and actual key delivery are separate evidence. Other repeat controls were
already focused before the native action and establish preserved behavior only.
The [native target evidence](../research/custom-image-native-target.md) records
both classes and the launcher timeouts, which are not command-completion proof.

The exposed webview sits outside the native tab-group subtree. A known Code
PID, focused-window title and generic image title do not bind a companion
peer's saved group selector to that target. The
[native association controls](../research/custom-image-native-association.md)
establish an explicit `AXLinkedUIElements` relationship from the editor's native
placeholder to its detached image content. The relationship distinguishes
duplicate resources in split groups, changes target after replacement and
retains native window ownership with another window open. It establishes the
placeholder-to-content association; by itself it supplies no public-group or
peer join. Missing, ambiguous or stale native
observations supply no target. Displayed group labels and generated native IDs
are not adopted public-group identities.

The [companion marker controls](../research/custom-peer-native-window.md)
establish a candidate peer-to-native-window observation: an item created by the
actual companion through the public status-bar API exposes its peer-specific
identifier in the tested native tree. It distinguishes identically titled
windows; hide/show and item replacement change the corresponding native marker.
A modal foreground tree can hide its marker while a background marker remains.
The identifier's native rendering is checked framework behavior, not a public
VSCode guarantee of a stable native integration API. This experiment adopts no
status UI or wire protocol. Its diagnostic files and sequential peer/native
readings do not supply request ownership, a public-group join or permission for
a later focus effect. Missing or ambiguous markers provide no candidate.

The [group-layout controls](../research/custom-image-group-association.md)
establish a conditional current public-group/native-grid correspondence in the
tested main window. Duplicate resources retain separate linked content through
group reorder and nested splits. The public group reference remains the identity;
its freshly read column locates a leaf only when the current public layout and
native grid structure agree, including the selected slot and exact tab name.
Native group-label descriptions are not identities. The native rendering and
tree shape remain framework compatibility conditions, and the diagnostic
interpreter is not an activation-owned resolver.

Auxiliary windows expose a limit of that observation: public columns span editor
parts, while the public layout describes the active part. In the tested auxiliary
window the marker remains in the background main window, with four public groups
but one active-layout leaf. Neither a background marker nor an assumed column
offset supplies the missing join. Unresolved window, layout or selected-content
correspondence supplies no native target; other visible image content cannot
substitute for a hidden selected target.

The listing continues to come from the companion model. No native focus action
is wired into the overlay yet. Automatic delivery still needs an activation-owned
composition of the window, current public-group and native-content observations,
with repeated actual-overlay keyboard-delivery controls.

**Native execution uses Modaliser's authorized context.** The
[execution-context controls](../research/custom-native-execution.md) run the same
helper through the actual overlay and through the companion. Modaliser's child
can read Code's native application element; the extension-host child reports
untrusted and an API-disabled read in the tested guest. Its read also prompts
for Code accessibility permission. The earlier agent-launched native controls
therefore cannot justify simply spawning their helper from the companion.
Keep native observation and action in Modaliser's permission context, while the
companion retains the saved selector and activation ownership. A separately
authorized Code installation could behave differently; this design does not add
that permission requirement. The demonstrated overlay hook runs before sending
the selection notification and performs no focus action. It is not a completion
handoff, and neither that hook nor its diagnostic files become the transport.
The [native transaction design](vscode-native-editor-transaction.md) specifies
an asynchronous dialog, in-process native executor and terminal-only settlement
replay for an isolated experiment. Native admission releases after durable local
retirement, independently of the companion's acknowledgement; command draining
and bounded replay remain per-peer. Its
[review prerequisites](vscode-native-editor-transaction.md#review-prerequisites)
require reviewed completion dispositions for live writes (including success,
late confirmation and cancellation after arming), recovery after death/errors,
and physical command effects across peer replacement. Neither native write may
be used in the automatic-overlay experiment before that evidence lands. The
candidate now defines a socket-bound peer-process witness and a bounded local
terminal sweep before capacity refusal, with separate
[headless controls](../research/custom-native-peer-retirement.md).
Its [identity opening](vscode-native-editor-transaction.md#dialog-and-recovery-surface)
has explicit phase/refusal rules and independent deadlines on both sides,
within the active/waiting two-stream limit. The candidate still requires
actual-runtime binding and surviving-window extension-host reload checks,
owned by custom-native-transaction-overlay-k57.
The [opening retirement contract](vscode-native-editor-transaction.md#opening-retirement)
defines local durable retirement without a wire receipt when attachment cannot
escape, including reservation completion after expiry and uncertain begin.
A live no-send witness is distinct from a successor's valid partial-record
evidence within established boot/durability scope; an earlier-boot Partial
requires power-loss ordering proof. The candidate now persists Active/Waiter
admission and atomic promotion: Full Waiter recovers locally, while Full Active
uses receipt recovery after a crash. Its bounded receiver retains exact
unattached-retired descriptors and accepts their first matching executor-lost
receipt. Later openings carry retained-tuple snapshots and ordered tickets so
they cannot evict an unresolved receipt. A separate composed admission/receiver
abstraction contests these cases; the original opening slice remains narrower.
Concrete storage/runtime checks remain required. First-use/corrupt-storage
recovery remains unresolved.
The [intact-store persistence candidate](vscode-native-editor-storage.md) now
defines bounded SQLite image commits and same-boot interruption handling.
Its live resolver preserves the original operation's outcome across repeated
seal failures and holds unresolved deletion capacity until publication.
Resolution never supplies native completion: a committed-but-unreported Arm
stays cancelled and Armed, blocking participating sends until a justified
disposition exists. The storage/native recovery work must resolve that cost.
Its [temporary-storage controls](../research/custom-native-storage-commits.md)
do not establish cross-boot release, runtime exclusion or recovery of lost data.
Separate [native join controls](../research/custom-native-storage-join.md)
distinguish SQLite destruction from close-v2 success and show that a seal cannot
exclude future old-worker writes. Actual runtime/callback exclusion and enrolled
storage publication remain prerequisites.
The [fixed storage format](vscode-native-editor-storage.md#fixed-format) now has
separate codec and temporary-file validation controls. Its evidence tags grant
no native completion or enrollment authority, and peak journal/allocation
bounds remain unresolved before the format can be published.
Receipt decoding now yields a typed value independently of host phase; a separate
two-descriptor/one-history companion fixture exercises admission and command
ownership. First receipts and late command drains preserve newer ticketed
history. The completed application/cache/receipt semantics still require review;
these bounded controls do not establish the actual companion or native handoff.
Routine boot rollover remains an explicit startup prerequisite, distinct from
damaged-store repair; even an empty earlier-boot store is refused by the current
experiment. Previous-boot receipts still need justified discharge.
The sweep assumes valid durable records and cannot repair missing obligations.
The candidate specifies unarmed/terminal-record recovery,
owned accessibility preparation and concrete inert runtime contracts; it does
not claim those remaining evidence questions are solved. Its companion activation retains
the worker across outstanding
native work, including uncertain delivery. Cancellation cannot retract an
already-issued setter or synchronously revoke a permit in another process.
That candidate and its ownership model do not establish automatic keyboard
delivery or adopt a shipping wire method. The exchange and native effect remain
to be established together through the actual overlay.

Any subsequent handoff stays inside the existing bounded editor-activation
operation. It must carry the original peer/group/slot/name through every await,
revalidate the selected target before another effect, and stop on focus loss,
supersession, mismatch or error. Pending commands retain the worker until they
settle. Selection events and the 100 ms API-progress window do not establish
inner content readiness. A new readiness or native target observation must be
paired with a demonstrated keyboard effect through the actual overlay before
its focus action is adopted; no fixed content-load delay or unbounded retry is
specified. This adds no wire method or custom-editor acceptance exception.

### 2. The wire protocol: one query, bounded notifications, and no command passthrough

Newline-delimited JSON over a Unix-domain stream socket, one message per
connection — the peer closing after it responds, or after it reads a message that
expects no response — the model ADR-0020 established and `unix-socket-request` /
`unix-socket-send` already implement, framing included.

The envelope is herdr's, because Modaliser's JSON handling is already shaped for
it: a request is `{"id": N, "method": STRING, "params": OBJECT}` and a reply is
`{"id": N, "result": …}` or `{"id": N, "error": {"message": STRING}}`.

**`parts`** — params `{}` — returns the whole window in one reply, whose `result`
is:

```json
{ "protocol": 1,
  "focused": true,
  "peer": "/Users/…/…/vscode-3f9c.sock",
  "capabilities": ["focus-visualjj"],
  "workspace": "/Users/…/Modaliser",
  "terminals": [ {"token": 12, "name": "zsh", "cwd": "/Users/…", "active": true} ],
  "editors":   [ {"token": 13, "label": "fsm.sld", "path": "/Users/…/fsm.sld",
                  "active": true, "dirty": false, "group": 1} ] }
```

`peer` is the socket path this extension instance is listening on, and it is what
binds every row of this reply to the window that minted it (decision 4).
`workspace` is `null` in a window with no folder open. `capabilities` is an
optional array of strings; its absence means no advertised optional operation.
The other fields are present in every reply. An exact `focus-visualjj` entry
means this active peer implements that notification and its feedback contract,
not that VisualJJ is installed, enabled, or in sidebar mode. Unknown entries
are ignored. A non-array or an array containing non-string values is unusable
for capability detection, without invalidating otherwise valid listing rows.

`terminals` is in `window.terminals` order. `editors` is `window.tabGroups.all`'s
order, and within each group its own `tabs` order.

**That is a stable order, and it is only *approximately* the on-screen one — say
so rather than promising more.** Within a group, `tabs` is the strip the human is
looking at, and that is the half that matters for learnability. Across groups,
`tabGroups.all` carries no documented ordering guarantee at all, and for a grid
layout there is no left-to-right sequence for it to have: a 2×2 arrangement has no
honest linearisation. So the requirement's "on-screen order" is exact within a
group and is the API's own group order between them; a reader who needs to know
which group a row is in has `group` on the row (see **Out of scope**). **Reopen if**
the human ever works in a grid and the ordering reads as arbitrary — the fix is a
renderer that groups visibly, not a re-sort of a sequence the API does not
describe.

**`focus-terminal`** and **`focus-editor`** — params `{"token": N}` — are
**notifications: they are sent, not asked, and the peer answers nothing.**
Modaliser puts the line on the socket with `unix-socket-send` and returns
immediately. That is ADR-0014's rule rather than a preference: no caller consumes
an acknowledgement — the FSM tears the modal down *before* it invokes a Terminal
state's action — so waiting for one would spend the eval thread's time, and the
tap's, on a value that is discarded.

Each notification is delivered to the peer named by the target's own `peer` path,
never to whatever the pointer file currently says (decision 4). The peer decides,
and it refuses three ways, all silently:

- **its window is not the focused one** — `window.state.focused` is false when the
  notification is handled, so a peer switch between the read and the press focuses
  nothing rather than acting in a window the human has left. This narrows the
  window in which acting is wrong; it does not close it (decision 4);
- **the token is not in its map**, the saved editor group/slot/name no longer
  matches, or the terminal object is no longer live;
- **the token names the other kind** — the map's entries carry their kind, and the
  method checks it, so this is one lookup and the same code path as a stale token
  (decision 4).

`focus-editor` resolves the saved selector and applies decision 1's current
position/name check and navigation. `focus-terminal` resolves a terminal object,
checks current membership in `window.terminals`, and calls `Terminal.show(false)`.
The map is pruned only when `parts` is read, so a successful token lookup alone
is not evidence that its target is still usable.

**Refusal is silent by construction, and that is the cost of the shape.** Nothing
comes back, so a refused press is indistinguishable to Modaliser from a delivered
one; the extension logs its reason on its own side. The peer checks the saved selector before dispatch, but the notification is
not an acknowledgement of keyboard focus or an atomic identity guarantee.

**`close-editor-if-missing`** — params `{"token": N}` — is also a notification.
It resolves an editor token in this peer, requires a live clean text/custom tab
whose actual URI has scheme `file`, and calls `workspace.fs.stat` on that URI.
Only a `FileSystemError` with code `FileNotFound` permits closing. Success from
stat, permission errors, missing providers and every other uncertain failure
retain the tab. Labels such as “Deleted” and terminal filename markers are not
evidence of absence. Notebooks, diffs, untitled and virtual resources are refused.

After stat completes, the peer rechecks focus, membership by tab identity, input
identity and dirty state, then calls `tabGroups.close(liveTab, true)` with no
intervening await. Clean pinned tabs are eligible, and duplicate tabs in separate
groups are addressed individually. Close failures/refusals log locally and send
no reply. No saving, discarding, file mutation or path-addressed close is exposed.
The host's ordinary dirty-close protection remains; the extension cannot promise
an atomic no-prompt close across the extension-host boundary. API source, matching
the minimum supported version: [VSCode 1.136.0 declarations](https://github.com/microsoft/vscode/blob/1.136.0/src/vscode-dts/vscode.d.ts).

**`focus-visualjj`** is a notification with no arguments selecting a target,
command, setting, or message. It ignores `params`; the ordinary empty-params
request uses the existing encoder. It answers nothing on the wire. Its destination
comes from a fresh `parts` reply advertising the capability, and its window
checks and local explanations are specified in decision 10.

**There is deliberately no caller-selected workbench command.** The complete
method set is `parts`, `focus-terminal`, `focus-editor`, `close-editor-if-missing`,
and `focus-visualjj`;
its exposure is enumerated in the companion-source decision. The directory
holding the sockets and the pointer file is created mode `0700`.

**The reply carries a protocol version and Modaliser checks it.** Modaliser and
the extension are installed separately and can skew. A `protocol` that is not
the version this Modaliser understands is treated as an unreachable peer: empty
listing, log line, no attempt to interpret fields whose meaning is not agreed.
The optional capability adds no new meaning to an existing field, so this
addition retains protocol 1. Older Modaliser versions ignore it and retain
their listings. New Modaliser versions retain listings from old protocol-1
peers but do not send an unadvertised notification. The new companion payload
needs a new extension version so the existing installation offer can detect it;
installed bytes alone never establish that a window serves the new capability.

Conditional closure ships in companion 1.1.0 without changing protocol 1's
existing meanings. An older peer can still list and focus; cleanup failure does
not gate file reveal. Install the updated companion through the existing
confirm-and-provision flow, then restart VSCode. Adopt the updated Grove Leaf
example and imports in the user-owned config; the mirrored example is a reference,
not an automatic config migration.

**The read has a per-request timeout of 200 ms, and the budget that matters is the
whole come-to-rest.** Only `parts` waits, so a screen's exposure is
`panels × 200 ms` — 400 ms for the two panels here — and that total, not the
per-request number, is what has to stay inside the keyboard tap's tolerance
(ADR-0014's stalled-tap failure mode, and the reason the herdr transport chose a
number at all). herdr's own 1000 ms is the right ceiling for a peer Modaliser
launched and can be sure of; it is the wrong one here, because two of them in a
row is two seconds of a blocked eval thread and because this peer's event loop is
shared with every other extension in the window (decision 9). 200 ms is ~300×
herdr's measured wire time, so a healthy peer never notices it, and a wedged one
costs a bounded fraction of a press.

**A screen that grows a third panel re-opens the total, not the per-request
number.** The `parts` reply already carries both listings, so the answer at that
point is one shared read rather than a shorter timeout — see decision 5 for why
that memo is not built yet and what it would take.

### 3. Reaching the right window: a last-focused pointer file

The extension host is **per-window**, and `window.terminals` is that window's
terminals — so Modaliser has several peers and must pick one.

**Each window's extension writes its own socket path into one well-known file
when its window takes focus.** The extension subscribes to
`window.onDidChangeWindowState` and, on becoming focused, atomically replaces
the contents of `<socket-dir>/focused` with its own socket path. Modaliser reads
that one file with the `read-file-text` it already has (`util.sld:95`), and
dials what it names.

**And it writes the pointer at activation if its window is already focused,
because the event fires on *change*.** `onDidChangeWindowState` is declared to fire
when the state changes; a window that is focused when `onStartupFinished` runs has
nothing to change, so a design that only subscribes never writes a pointer for it.
That is not an edge case — it is the ordinary case for a single window, for every
window after an extension-host restart, and for the first run after installing the
extension, and its symptom is both panels empty until the human clicks away and
back, with no error anywhere. So: write on activation when `window.state.focused`
is true, and write from the handler **only on a focus gain**. The guard matters
because the same event also fires for `active` — the recent-interaction flag — and
an unguarded handler would let an unfocused window claim the pointer.

The socket path itself is the peer's own business — a name unique per extension
instance, short enough for macOS's 104-byte `sun_path` limit — because nothing on
Modaliser's side ever has to *derive* it. ADR-0027 records why the two
better-sounding schemes (a path computed from the workspace folder, a scan of the
socket directory) were both rejected, and on what constraint.

**Per-*instance*, not per-window, and that is load-bearing rather than
incidental.** A target carries a socket path (decision 4), so a path that came back
into service under a *new* instance would be an address that outlived the thing it
addressed: a row drawn before a window reloaded would reach the reloaded window,
whose own counter starts again from the same place, and the token would resolve —
to a different tab. An extension host restart is an ordinary event — an extension
update, *Restart Extension Host*, a crash and auto-restart — and the window keeps
focus throughout, so every other guard in this design passes while the wrong tab is
activated. A name no instance ever reuses makes a stale target's notification
arrive nowhere instead, which is the outcome the requirements ask for.

**"Unique" here means cannot-recur, not unlikely-to-recur.** A short random suffix
is a birthday problem, not a guarantee, and this is a property the whole read→act
contract rests on: include something monotonic that a restart cannot repeat, and do
not bind a name that already exists. Note what this rules out — the tidy
unlink-a-stale-path-then-bind idiom, which under recurring names is either dead
code or a *hijack*: a second instance unlinks a live peer's socket, the first keeps
listening on an unlinked inode where nothing can reach it, and the path now resolves
to a different token space.

**Every window listens, whether or not it has a folder open.** The pointer file
carries a socket path and nothing workspace-derived, so a folderless window is an
ordinary peer: it writes the pointer when it takes focus, answers `parts` with
`workspace: null`, and lists its editors and terminals like any other. Only path
*rendering* degrades (decision 6). The requirements say every editor tab and every
terminal of the frontmost window, unqualified, and this is what makes that
true rather than nearly true.

**The pointer file is consulted to start a read and is never consulted again.**
Modaliser dials it for `parts`; every action goes to the `peer` path the reply
itself carried (decision 4). A pointer that moves between the read and the press
therefore cannot redirect an action — the failure it *could* cause is the one thing
this whole area exists to exclude.

**Modaliser discards a reply whose `focused` is false.** That is the "row and
action come from one snapshot and cannot disagree" contract applied to *window*
identity: a stale pointer — a window that closed, a race — yields an empty
listing rather than a neighbouring project's terminals.

**What the gate therefore requires is that VSCode is the frontmost application,
and that is a property the screen already has rather than a restriction this
adds.** `window.state.focused` is false in *every* VSCode window while another
application is frontmost, so neither listing answers and no action is accepted from
outside VSCode. The F17 screen these panels live on dispatches on the frontmost
app, so it is only reachable while VSCode is frontmost in the first place; the
overlay preserves that focus (below) but could never manufacture focus VSCode did
not have. The consequence worth naming is the one already on the grove's horizon
list: reaching a VSCode terminal from *another* app is two steps, and closing that
would need a row on the global screen rather than anything here.

**The gate rests on a structural fact, and the fact is named here so it is not
rediscovered.** The overlay panel is created **non-activating**
(`ui/overlay.scm:1053`, `'activating #f`), so VSCode keeps window focus for the
whole modal and `state.focused` stays true at every come-to-rest. The chooser
panel *does* activate (`ui/chooser.scm:321`). A screen that rendered these rows
through the chooser instead of the overlay would take focus from VSCode and the
gate would reject every reply — an empty panel, with nothing in the protocol to
explain it.

**The extension must run on the UI side.** It declares `extensionKind: ["ui"]`,
so a window connected to an SSH host, a container or WSL runs it locally rather
than on the remote, where its socket would be on the wrong machine. It activates
on `onStartupFinished`, so the socket exists from window start rather than
waiting for a first request that has nothing to arrive on.

**Lifecycle.** The extension unlinks its own socket on `deactivate`. A host that
crashed leaves a socket file behind that refuses connections, which
`unix-socket-request` reports as `#f` — the same empty listing as every other
miss — and because names are never reused, the tidy-up is a **sweep** rather than
an unlink-before-bind: on activation the extension removes each socket in its
directory whose **connect is refused**, which is the kernel's own answer for a
bound path with no listener behind it. Refused, specifically — not "did not reply",
because a wedged extension host still has a listening socket and its own window's
rows are still valid; a liveness probe that waited for an answer would delete a
peer that is merely busy. The sweep is the extension's because it needs a directory
listing, which Node has and the portable tree does not.

### 4. Identity across the read→act gap is a peer plus a never-recycled token

**A target's identity is the pair `(peer, token)`, never the token alone.** The
counter is per-window and every window has its own, so the integer `3` is live in
as many windows as are open; a target carrying only the integer is not an address.
So the `parts` reply carries the peer's socket path, every **Terminal target** and
**Editor target** built from that reply carries it, and the notification a label
sends goes to *that* socket. A row can therefore only ever reach the window that
drew it, whatever the pointer file has done in between — the read and the act name
the same peer because the act's address came out of the read.

The remaining gap is not addressing but time: the human may have moved to another
VSCode window between the read and the press, and focusing a tab in the window
they left is wrong even though it is the window the row came from. That check is
the **peer's**, because the peer is the only party that can read the window's own
focus state at all — the notification is refused when `window.state.focused` is
false (decision 2).

**The focus check is best effort.** Window state and tab state are extension-host
replicas; the workbench can change before a native command acts. That remaining
race is accepted. The peer never redirects a notification to another peer.

Within one peer, terminals and editors share one never-reset token counter and
a kind tag. A token is never recycled or rebound to a different saved selector.
Terminal entries retain their terminal object. An editor entry retains the
immutable activation selector from decision 1 and the original listed tab for
conditional cleanup.

A repeated `parts` read may reuse an editor token only when the listed tab,
group, index and name are unchanged. A changed selector gets a new token.
Prune obsolete entries without replacing the whole map: two panels reading
unchanged state must not invalidate each other's tokens. Keeping only the
current selector per live tab is sufficient; obsolete selectors may be refused.

Editor activation applies the saved slot/name rule, not an exact-input identity
test. Conditional cleanup still requires the original listed tab to remain live
and still performs its metadata, input and dirty-state checks. A same-named
replacement that can satisfy the activation rule must not become the object
closed by an old cleanup token. Terminal activation likewise retains its
object-membership check.

Peer addressing, immutable selectors, wrong-kind refusal and observed mismatch
refusal are separate guarantees. They do not imply that a native navigation
command cannot act on changed workbench state. Tests must exercise those checks
without asserting atomicity or introducing a second identity protocol.

### 5. The Scheme surface in `(modaliser apps vscode)`

Following the shape `project-provider` / `project-listing` established, and the
seam shape `(modaliser muxes herdr-socket)` established for a socket peer.

- **`(current-vscode-socket-pointer-path)`** — a parameter whose default is
  `#f`, "no VSCode extension configured". **The host installs the real path at
  boot** (`root.scm`), exactly as it installs the herdr socket path. This is
  what keeps `swift test` structurally inert (ADR-0023): under test the
  parameter is `#f`, so there is no path by which a suite could dial a live
  editor.
- **`(current-vscode-query-runner)`** — the one seam every reader goes through,
  taking `(socket-path method params)` and returning a parsed reply or `#f`. The
  path is an argument rather than something the runner resolves, because the
  reader resolves the pointer once and every *action* addresses a peer the reply
  named (decision 4). A test installs a canned runner here and the whole surface
  above it is exercised offline.
- **`(current-vscode-notify-runner)`** — the seam the actions go through, taking
  `(socket-path method params)`: the fire-and-forget half, `unix-socket-send` under
  the app and a recorder under test. Two seams rather than one for the reason
  `(modaliser unix-socket)` has two primitives — a deliberately abandoned reply must
  not be indistinguishable from a timeout — and it is what lets a test assert the
  bytes an action puts on the wire without a peer. **Nothing acts on its result and
  the failure is still logged.** `unix-socket-send` returns `#f` when the bytes
  never reached a socket at all, which is precisely the dangling-path case a stale
  target produces; discarding that would leave "the peer refused this" and "there
  was no peer" indistinguishable even in Modaliser's own log, for nothing. One log
  line, no behaviour.
- **`(vscode-parts)`** — impure: resolves the pointer path, one `parts`
  round-trip, returning the parsed reply, or `#f` on an unreachable peer, a
  protocol mismatch, or a reply whose `focused` is false.
- **`(terminal-rows PARTS)`** and **`(editor-rows PARTS)`** — *pure*. Parsed
  reply → **Terminal target**s / **Editor target**s, **each carrying the reply's
  `peer` path alongside its token**. This is where every behavioural test of
  either listing lands, and where the presentation rules go: which fields become
  `text` and which `detail`, and path shortening. All tab types, including
  editor-grid terminals, remain rows with action tokens (decision 1).
  Editor targets also retain the full backing `path`, separate from `detail`.
- **`(terminal-source)`** / **`(editor-source)`** — impure, each
  `(… -rows (vscode-parts))`.
- **`(focus-terminal! target)`** / **`(focus-editor-tab! target)`** — impure:
  one `focus-terminal` / `focus-editor` **notification** to the target's own peer,
  carrying the target's token. Nothing is waited for and nothing is returned; a
  legacy target whose token is `null` has no action; the current companion
  supplies tokens for every editor input kind.
- **`(close-editor-if-missing! target)`** — one token-only notification to the
  target's own peer. Inert and snapshot-dirty targets are skipped; the peer owns
  the authoritative live checks. Each send is best effort and waits for no
  resource check or close acknowledgement.

The shipped **Grove Leaf** composition captures `vscode-parts` once, obtains
its workspace (falling back to the existing focused-workspace lookup if the peer
is unavailable), and selects targets with `(grove:task-path? path worktree)`.
This pure Grove facility recognises current task filenames under that workspace's
own `.grove/`: `NN-[DONE-|ABANDONED-]<session-kind>--<slug>-k<key>.md`,
including nested directories and DONE/ABANDONED names. It rejects
ordinary markdown, sibling workspace prefixes and paths with traversal segments,
and requires no existing directory. Neither library imports the other.
The composition sends selected targets before asking for the live leaf, so cleanup
also runs when no live task remains or `.grove/` was removed. It then preserves
the existing async reveal/explorer follow-up or no-live-leaf message. A `parts`
read has the existing bounded budget; no Scheme wait covers stat or close.

- **`(terminal-provider …)`** / **`(editor-provider …)`** — the **Edge
  provider**s a screen binds, each taking `'single-alphabet`, `'leader-alphabet`
  and `'second-alphabet` from the user with **none defaulted** (ADR-0021), an
  optional `'panel-label`, and `'enumerate` — the test seam, defaulting to
  `vscode-parts`.
- **`(terminal-listing)`** / **`(editor-listing)`** — the block specs, each
  closed over the per-**Visit** snapshot its provider took.

**State ids are namespaced `vscode-editor-target/…` and
`vscode-terminal-target/…`**, followed by the token, which is unique across live
rows by construction. Three namespaces were already taken —
`vscode-project-target/`, `paneru-strip-target/` and `herdr-jump-target/`,
enumerated out of the library tree rather than recalled, which is how the third
was found. Enumerate them again before adding a fifth; a collision here is
silently last-wins (decision 6).

**Two panels means two `parts` round-trips per come-to-rest, and that is the
accepted shape — bounded rather than memoised.** Each provider calls `'enumerate`
for itself; nothing memoises the reply across them. A shared per-visit cache would
need either a visit generation the engine does not expose or a cell whose
invalidation nothing naturally drives, so what makes the un-memoised shape safe is
not the healthy-path number — 0.1–0.6 ms of herdr-comparable wire time, against
the 8–29 ms warm accessibility sweep the Projects panel already runs on the same
screen — but the **200 ms per-request timeout** of decision 2, which puts the
worst case at 400 ms of blocked eval thread rather than at whatever a wedged
extension host feels like. A healthy-path measurement could never have
established that bound, which is why the timeout is the decision and the
measurement is a separate question (decision 9). **Reopen if** a measured
come-to-rest says otherwise, or a third panel lands on this screen; the `parts`
reply already carries both listings, so the memo can be added later without a
protocol change.

### 6. The row renderers are judgement calls, not foregone ones

The **Editor listing**'s content is a filename plus a long path — two columns
with very different lengths — where the **Project listing**'s is one long name
in the full width. That is closer to the **Strip listing**'s multi-column grid
than to `blocks/project-list`. The **Terminal listing**'s is a short name plus a
cwd, which is the same shape again. Decide by looking at them, and apply the
rule k4 recorded: **share machinery, duplicate presentation** — duplicated
machinery drifts silently, duplicated presentation drifts visibly. Whichever way
each goes, the lowering stays shared.

If a path is shown at all, it should be shown **shortened relative to the
window's Workspace**, since every row in a one-window listing shares that prefix
and the prefix is the least informative part of a forty-character path. The
`parts` reply carries `workspace` precisely so the shortening needs no second
source — and it is `null` in a folderless window, where the fallback is the
absolute path unshortened. A path that does not lie under the workspace at all —
an editor opened from elsewhere — takes the same fallback, so the rule is *shorten
where the prefix matches* rather than *assume it matches*.

Note the paths are now real `fsPath` strings rather than the
accessibility tree's rendered labels, so they carry no ` • Deleted` decoration
and a renderer that wants a dirty marker takes it from `dirty`.

### 7. Several panels, one `'provider` slot: merge, and the merge must check

The engine will not catch a collision, and this was verified rather than
assumed:

- a provider's edges are folded in with the state's own by plain append, with
  no duplicate check over the result;
- a key is resolved by finding the **first** matching live edge, so a duplicate
  trigger silently dispatches to whichever contributor came first;
- provided states are installed into a table keyed by id, so a duplicate state
  id is silently last-wins;
- the duplicate-edge check *does* run inside `provided-state`, so a single
  narrowing prefix state's own second-key edges are checked — but nothing checks
  across two provider results.

So `(modaliser jump-list)` gains:

**`(jump-list-compose-providers NAME PROVIDER …)`** → one provider. It calls each
provider with the owner id it was given, appends their `'edges` and `'states` in
argument order, and **raises** if two edges share a key trigger or two states
share an id.

**The public operation takes no switch that can weaken its own invariant.** It
queries the owner's static edges and the registered state ids itself, from
`(modaliser fsm)`, with nothing a caller can pass to replace them. An earlier
draft exposed those two readers as optional arguments so a test could supply
them, which meant a user's config — Scheme code, calling the same exported
procedure — could hand in two empty readers and turn the collision check off
while still appearing to compose safely. That is the *asserted rather than
structural* shape this whole decision exists to remove; a check with a documented
off-switch is discipline wearing a check's clothes.

So the surface splits at the purity line instead:

**`(jump-list-validate-composition MERGED CONTRIBUTOR-NAMES OWNER-EDGES
REGISTERED-STATE-IDS)`** — *pure*, and raising, taking every fact as data. This is
where all four collision cases are tested, from synthetic input, with no graph
installed.

`jump-list-compose-providers` is then the thin impure wrapper: call the
providers, append, ask the FSM the two questions, hand the lot to the validator.
Nothing in the wrapper is worth a seam of its own, which is the point — the part
worth testing is pure and the part that cannot be is trivial.

**Contributors are named, because an ordinal cannot repair a configuration.**
The merge receives opaque procedures; nothing recoverable from a closure tells a
user which of their panels owns the colliding key. So each provider is paired
with a name at the call site — the panel's own, from the user's config — and the
raise quotes both. "Editor and Terminal both claim `j`" is a repair;
"provider 1 and provider 2" is a puzzle. The names are the caller's, so the
library still authors no label (ADR-0021).

**The validation surface is wider than the provider results, and this is where
the first design fell short.** Checking only what the providers returned leaves
two collision sources the engine has, uncovered:

- **the owner state's own static edges.** `classify-and-snapshot` appends
  provider edges to the state's declared edges with no duplicate check
  (`fsm.sld:751`), and a key is resolved by finding the *first* live match. So a
  promoted leader that happens to equal a screen key — `e`, `p`, `/` on the
  VSCode screen — dispatches to the static edge and the row's label silently
  does the wrong thing. This is exactly the failure the merge exists to catch,
  and it is *more* likely than a panel-panel collision, because the screen's own
  keys are already spoken for.
- **permanently registered states.** A provided state shadows a permanent state
  of the same id, first-lookup-wins (`fsm.sld:640`), with nothing checked.

So the merge validates the merged edge list against **the owner's static edges
as well**, and the merged state ids against **the registered state ids as
well**. Both come from `(modaliser fsm)`'s existing query surface —
`fsm-state-edges` on the owner id, `fsm-state-ids` — called by the wrapper
itself. An owner id that names no registered state contributes no static edges, so
a screen built entirely from provided states is not a special case.

Edges are plain alists (`fsm.sld:358`), so reading a trigger needs no new export
from `(modaliser fsm)`; the merge stays inside the portable surface.

Raising rather than dropping, because a dropped edge is a dead key with no
diagnostic: the key still works, bound to whichever panel contributed first, so
the user presses a terminal's label and focuses a project. That is a silent
wrong dispatch, which is the failure this whole leaf exists to avoid.

**A raise at come-to-rest releases the keyboard on both dispatch paths, and
tears the modal down on both.** The provider runs inside the leader handler on
the press that opens the screen, and inside the catch-all handler on every press
after that. The host wraps both:

- **The leader path is clean.** `modal-activate!` runs `fsm-activate!` — and so
  the provider, and so the raise — *before* it registers the catch-all or shows
  the overlay (`fsm.sld:1930`), and the Swift wrapper logs the error and
  finalises the capture regardless (`KeyboardLibrary.swift:185`), re-injecting
  the buffered keys and releasing the tap. Nothing was registered, nothing was
  shown: the screen simply fails to open.
- **The catch-all path releases the keys and then tears down.** On error the
  host assigns `catchAllHandler = nil` — so ordinary keys pass through again,
  capture is not wedged — and then applies `modal-abort!`, the teardown thunk
  `modal-activate!` registered alongside the handler. The FSM is halted and
  reset and the overlay is hidden, so the screen simply closes.

That second path is reachable here, and is the one that matters: a collision
between two panels' *promoted leaders* is data-dependent (below), so the first
press that raises may well be a later come-to-rest inside the modal rather than
the one that opened it.

**This was a residue when this design was reviewed, and is not one now.** The
review (`vscode-part-enumeration-k8`) found that the catch-all path released
the keys and stopped there, leaving the overlay standing over live Scheme modal
state until the next activation reset it. That was accepted rather than solved
here — a host change with its own blast radius across every modal screen — and
repaired in its own leaf, `catch-all-error-teardown-k11`; the behaviour above is
what ships. See
[state-machine.md, "When a keypress raises"](../reference/state-machine.md#when-a-keypress-raises).

What has not changed is that `/usr/bin/log` is not user-visible feedback: on
either path the signal the user gets is the screen failing to open, or closing.

Note what this is **not**: ADR-0022 is about a config that fails to *load*, and
is sequenced by the host across two top-level evaluations. A provider raising on
a keypress is a different path with a different guard, and the guard above is
what makes raising the affordable policy. The condition itself is still a config
error — two of the user's alphabets overlapping — and it fails on every press of
that screen until it is fixed, which is the correct blast radius for a broken
screen.

The check is not free but it is small: it is over the merged edge list, which is
one entry per labelled row, not per key press.

**The disjointness a screen has to keep is wider than it looks, and it cannot be
checked statically.** A panel's edges on the owner state are one per surviving
single-key label *plus one per promoted leader*, so the pool two panels must
keep disjoint is `single-alphabet ∪ leader-alphabet`, not the single alphabets
alone. And leader promotion is **data-dependent**: label assignment escalates
into leaders only when a panel has more rows than its single alphabet covers.
So two panels can share a leader key, coexist happily for months, and collide
the first time one of them grows past its singles. That is exactly why the check
belongs at the merge, at come-to-rest, rather than as a config-load validation —
at load there is no row count to check against.

### 8. Degradation: an empty listing is the honest answer

Every miss produces **no rows**, never wrong rows. The source change moves the
cases without changing the contract, and there are more of them now, because the
peer is a separate installed artifact:

- **The extension is not installed, or is disabled for this profile.** No socket,
  so the pointer file names nothing or names a path that refuses connections.
- **VSCode is not running, or the pointer file has never been written.**
  `read-file-text` returns `#f` on a file that is not there.
- **The pointer is stale.** The reply's `focused` is false and Modaliser
  discards it (decision 3).
- **The protocol versions disagree.** Treated as unreachable (decision 2).
- **The extension host is wedged or slow.** The read is timeout-bounded at 200 ms
  and returns `#f` (decision 2).
- **The window is connected to a remote host** and the extension somehow ran
  there rather than locally — `extensionKind: ["ui"]` is what prevents this, and
  if it is wrong the socket is on the wrong machine and unreachable, which is
  again empty rather than wrong.

Two cases the accessibility design had are simply gone: a modal being up, and a
setting having been changed away from the value the reading required. And one
case that reads like a miss is **not** one: a window with no folder open lists
normally, with `workspace: null` and unshortened paths (decision 3). An empty
listing there would have been a silent narrowing of the requirements rather than
a degradation.

The two token-based part actions have no client-visible failure reply: a stale
token, wrong kind, or lost focus makes the peer decline and log (decision 2).
The explicit VisualJJ action has a stronger feedback contract (decision 10);
its notifications remain silent on the wire, but its peer explains an
unavailable view locally.

What the screen does about an empty listing is the screen's call, and the screen
is the user's. A panel that renders no rows is the default; a configuration that
would rather say so can put a notice in the row source it composes.

### 9. Cost, and the `'next 'self` ruling stands

**The wire is now measured — see the table below — and the previous
accessibility measurement is withdrawn and now irrelevant.** The 3.1 ms figure this spec once carried came from a standalone
`swiftc -O` accessibility walker that was never committed and cannot be re-run;
it described neither the shipping path nor, now, the source. It is gone rather
than adjusted.

What can be said in advance, and no more: the comparable transport in this
codebase — herdr's socket, same primitive, same envelope — was measured at
**0.1–0.6 ms of wire time per read**, and this design puts two round-trips on a
come-to-rest where the Projects panel already runs an 8–29 ms warm (200 ms cold)
accessibility sweep. So the expectation is that the two new panels are cheaper
than the panel already on the screen. **That is an expectation, not a result.**

**The risk that is genuinely new is not the wire, it is the peer.** An
accessibility read contends with the target application's main thread; a socket
round-trip contends with the extension host's **event loop, which every other
extension in that window shares**. A language server indexing, a large
`onDidChangeTextDocument` fan-out, or a badly-behaved third-party extension can
delay the reply in a way nothing on Modaliser's side can bound. **Nothing about
that risk is a measurement question** — a healthy peer's average says nothing
about a wedged one — so it is answered by the 200 ms budget of decision 2 rather
than by the measurement below, and a timeout that fires shows an empty panel.

**A build session measures the composed screen's own come-to-rest on the
shipping path before treating the cost as settled**, and instruments it with
something committed — `(modaliser instrument)`'s spans are what the herdr
transport already uses, and splitting wire time from parse time is what makes a
bad number diagnosable rather than merely bad. A bad number is a finding worth
its own leaf rather than something to absorb.

**Measured, against four live windows** (`vscode-companion-extension-k12`,
VSCode 1.136.2, `vscode-extension/scripts/measure-parts.js`, 200 iterations
per peer). This is the *peer's whole service time seen from outside* —
connect, request, the extension host scheduling the callback, building the
reply, and the write back:

| | min | p50 | p95 | max | reply |
|---|---|---|---|---|---|
| four peers, 200 reads each | 0.034 ms | 0.041–0.047 ms | 0.097–0.118 ms | 1.20 ms | 298–1225 B |

So a healthy peer answers in **a twenty-fifth of a millisecond**, comfortably
inside the 0.1–0.6 ms herdr order this expected, and two panels' worth of it is
noise beside the accessibility sweep already on the screen. The 200 ms budget
is ~5000× the median.

Three things that number does **not** settle, stated so it is not
over-read. It is measured **from outside Modaliser**, so it excludes
`json-parse` and the eval thread — that is what the committed `vscode-wire` /
`vscode-parse` spans are for, and they cannot report until a screen binds a
panel to `vscode-parts`, which is the next leaf's work. It is a **healthy
peer**, which by the paragraph above is the case that was never in question.
And it is **not the come-to-rest**, which is a composed screen's number and
still owed.


That does not reopen `'next 'self`, which is independent of all of the above.
The ban is not about the size of one gather; it is that keyboard capture filters
no auto-repeat, so a held key queues gathers faster than they drain. Compose the
ops on this screen **without** `'next 'self`, exactly as the paneru reference
composition does.

**One thing the ban does not reach, and it is worth knowing rather than
solving: a held *leader*.** Auto-repeat on the key that opens the screen re-enters
it, and each entry runs the providers — so a wedged peer's 400 ms lands once per
repeat, by the same queue-faster-than-they-drain mechanism the ban exists for, on
the one key the ban cannot cover. This is not new with the socket: the Projects
panel's cold accessibility sweep is the same order and predates it. It is listed
because a reader who finds the screen unresponsive under a held leader should
recognise the mechanism rather than suspect the transport.

### 10. The VisualJJ sidebar action checks and explains inside its own window

`focus-visualjj` is a zero-argument Scheme operation. The user's composition
selects its key, label, and placement; the shipped VSCode screen uses top-level
`v` / `VisualJJ`. It is a terminal action: capture is released before it runs.
There is no additional VSCode shortcut prerequisite and no synthetic keystroke
or command-palette fallback.

**Find one peer, then keep it.** The operation takes one fresh `parts` reading
at the action press, using the existing pointer and query seam. It does not
borrow either listing's per-Visit snapshot. The initiating window is the
focused VSCode window for this action's reading. In addition to the protocol
and `focused` checks, the accepted reply must carry a nonempty `peer` equal to
the socket path dialed. Preserve that relation in the shared `parts` reader;
never validate it by rereading the pointer. A malformed or mismatched peer is
an unusable reply, not an address to follow.

If the reply advertises the exact capability, send `focus-visualjj` once to
that peer. It needs no token because its target is a fixed view. The read
retains the 200 ms ceiling, the send retains its bounded connect/write, and
neither waits for a workbench command or for the user to dismiss a message.
There is no new probe on overlay entry. A pointer change, failed send, or peer
restart never causes a retry against another window.

**Pre-delivery explanations belong to Modaliser.** Use its existing asynchronous
information dialog after capture has been released, and log the reason:

| Observation | Explanation and action |
|---|---|
| Missing pointer, no reply, rejected focus/protocol/peer, malformed result | “VisualJJ is unavailable because Modaliser could not reach a compatible companion in the focused VSCode window. Check that the companion is enabled; after installing or updating it, restart VSCode when convenient.” No notification is sent. |
| Valid protocol-1 reply without a usable `focus-visualjj` capability | “This VSCode window's companion does not support the VisualJJ action. Install or update Modaliser Companion if needed, then restart VSCode when convenient.” No notification is sent. |
| Notify runner reports failure | “The VisualJJ request could not be delivered to that VSCode window. Try again with the window focused.” No retry is made. |

These are reachability or active-capability statements, never claims that
VisualJJ or the companion is absent from disk. They offer no automatic install,
enable, restart, or settings change. A successful send says only that the
transport accepted the request; it produces no success message.

**The peer reads the live window, not installed extension directories.** On a
`focus-visualjj` notification it performs the following bounded sequence:

1. Refuse and log if its window is not focused. Do not raise a notification in
   a window the user has left or focus another window to explain the refusal.
2. Ask the workbench's registered command list whether `visualjj.isl.focus`
   exists. This is a narrow boolean accessor over `commands.getCommands(true)`,
   not a list exposed to the socket caller. After that await, check focus again.
3. If the command is absent, show a VSCode information notification: “VisualJJ
   sidebar is unavailable in this window. Check that VisualJJ is installed and
   enabled for this profile or workspace.” Absence and disablement share this
   outcome; neither is diagnosed individually. A failed availability read
   instead says that availability could not be checked.
4. Read `visualjj.showMainViewInPanel` through the window's effective workspace
   configuration with **no resource or language scope**. This matches the
   configuration context used by the view's visibility condition. A raw user
   settings file, an arbitrary first workspace folder, or the active editor's
   resource is not that value. Use the declared false default when unset;
   reject an unexpected non-boolean value with an explanatory notification.
5. If true, show: “VisualJJ is set to open in an editor panel. To use its
   sidebar, turn off ‘VisualJJ: Show main view in panel’ in this window's
   effective settings.” Do not execute a view command or provide a settings
   mutation button.
6. With focus still true and the preference false, call only
   `visualjj.isl.focus`, with focus preservation disabled. No other asynchronous
   work may intervene after these final checks. Never call `visualjj.open-isl`,
   a view-move/reset command, or a Jujutsu operation. A synchronous throw or a
   rejected command dispatch produces an unavailable notification and log if
   the window is still focused; after focus loss, log only.

Notifications are informational and have no action buttons. Do not await their
dismissal. The extension's existing dispatcher catches failures and writes no
reply bytes for this method, on successful and failing paths alike.

Do not use `extensions.getExtension('visualjj.visualjj')` as the availability
gate: the stable lookup is restricted to the caller's extension host, whereas
the companion is a UI extension and VisualJJ is a workspace extension. Nor is
`isActive=false` evidence of disablement. The workbench owns the contributed
view command before the view has to be opened. The [command-delivery evidence](../research/visualjj-command-delivery.md)
pins these platform facts and the effective configuration scope.

**The effect still needs an editor observation.** Registration and a resolved
command-dispatch promise do not acknowledge a visible, keyboard-focused view.
The focus handler discards its asynchronous reveal result. The supported
sidebar configuration is the VisualJJ view in a sidebar with its panel
preference false; user relocation is respected, never repaired by this action.
The peer cannot establish a third-party view's current placement or keyboard
focus through the public extension API. A concurrent layout/configuration
change or extension-host failure can still defeat a delivered request; there
is no success claim, retry, or compensating focus restore. The residual
asynchronous focus race accepted in the [peer-addressing decision](../adr/0027-vscode-window-addressed-by-pointer-acted-on-by-peer.md)
also remains. Normal sidebar placement, stable availability, and the explicit
unavailable cases are verified with the actual overlay in an isolated editor.

## Requirements

### Requirement: Grove Leaf cleans only deleted task tabs in its initiating window

Invoking the example's Grove Leaf SHALL attempt cleanup across the initiating
window's groups before live-leaf lookup. It SHALL retain the current-task reveal
and explorer follow-up, or the existing no-live-leaf message. Cleanup SHALL still
be attempted when the grove has no live leaf or its directory no longer exists.

Only task-shaped paths in this workspace's own `.grove/` tree are selected.
Clean missing text/custom Markdown tabs, including pinned tabs and duplicate
resources in several groups, are eligible. Existing files (including existing
DONE files), dirty tabs, unrelated deleted files, BRIEF.md, other workspaces,
untitled/virtual resources and diff editors SHALL remain open. Definite absence
and post-await live checks follow decision 2. A stale target, a peer that lost
focus, an uncertain filesystem result or any cleanup failure SHALL not cause
redirection, saving, discarding, or a synchronous wait for closure on the Scheme
evaluation thread.

### Requirement: the Editor listing lists the frontmost window's tabs

The Editor listing SHALL contain one row per editor tab of the frontmost VSCode
window, in the API's group order and each group's strip order, and no rows from
another peer.

#### Scenario: several tabs open
- **WHEN** the frontmost VSCode window has three editor tabs open
- **THEN** the listing shows three rows, in the order the tab strip shows them

#### Scenario: the editor is split
- **WHEN** the frontmost window has two editor groups, of two and three tabs
- **THEN** the listing shows five rows in API group order and strip order
  within each group, without marking where one group ends

#### Scenario: another window has tabs too
- **WHEN** a second VSCode window is open with different tabs
- **THEN** none of that window's tabs appears in the listing

#### Scenario: a terminal has been moved into the editor area
- **WHEN** the frontmost window has two file tabs and one terminal in the
  editor grid
- **THEN** the Editor listing shows three actionable rows; the terminal also
  remains reachable through its Terminal listing row

#### Scenario: input kinds do not gate activation
- **WHEN** the frontmost window has a webview, diff or unrecognised input open
- **THEN** the listing includes its row with an action token

#### Scenario: the window has no folder open
- **WHEN** the frontmost VSCode window was opened with no folder and has two
  tabs and one terminal
- **THEN** both listings show that window's parts, with paths shown unshortened

### Requirement: the Terminal listing lists the frontmost window's terminals

The Terminal listing SHALL contain one row per terminal of the frontmost VSCode
window, whether or not the terminal panel is shown.

#### Scenario: the terminal panel is hidden
- **WHEN** the frontmost window has two terminals and the terminal panel is
  hidden
- **THEN** the listing shows two rows, and showing them does not open the panel

#### Scenario: one terminal only
- **WHEN** the frontmost window has exactly one terminal
- **THEN** the listing shows one row, whatever
  `terminal.integrated.tabs.hideCondition` is set to

#### Scenario: no terminals
- **WHEN** the frontmost window has no terminals
- **THEN** the listing is empty and no error is raised

### Requirement: a label selects its saved editor position and name

Pressing an editor row's **Jump label** SHALL select the saved position in its
originating group when that position still has the saved name. A missing group,
missing slot or name mismatch SHALL stop the operation. Activation is best
effort across concurrent workbench changes and may visit intermediate tabs.

#### Scenario: press an editor label
- **WHEN** the row for `beta.txt` is pressed and its saved slot still matches
- **THEN** native navigation selects that slot in the originating group

#### Scenario: the row is already active
- **WHEN** the target tab is selected but the terminal panel has keyboard focus
- **THEN** native focus is requested for the editor group without navigating to
  another tab, with the documented Release Notes and notebook-diff limits

#### Scenario: Integrated Browser page focus

- **WHEN** an Integrated Browser row is selected from terminal-panel focus and
  its saved group/slot/name still matches, including an already-selected tab
  or a browser whose content was hidden/shown or closed/recreated
- **THEN** the intended browser editor is selected and arrow keys scroll its
  page content for reading, without another user focus action or selecting
  a page element or text
- **AND** selection does not activate links/buttons or edit page content;
  address-bar focus, a form-field caret, text selection, or terminal/workbench
  focus does not establish this scrolling outcome
- **AND** this behavior has its own acceptance evidence; the Release Notes
  limitation does not apply to Integrated Browser

#### Scenario: notebook-diff selection with the retained native limitation

- **WHEN** a notebook-diff row's saved group/slot/name still matches
- **THEN** native navigation selects that tab
- **AND** the observed failure to transfer keyboard input into its cell editor
  is recorded separately; notebook cell-focus remediation is outside this delivery

#### Scenario: Release Notes recreates its webview

- **WHEN** selecting the built-in Release Notes tab creates or recreates its
  webview and the saved group/slot/name still matches
- **THEN** that tab is selected; the observed native loss of immediate inner
  keyboard focus is accepted, and the user may need a later explicit native
  Focus Active Editor Group action to send keys to its visible contents

#### Scenario: ordinary preview
- **WHEN** an ordinary preview tab is selected with previews enabled
- **THEN** it remains a preview; the action does not deliberately pin or unpin it

#### Scenario: duplicate resources in different groups
- **WHEN** the same file is open in two groups and its row's saved slot matches
- **THEN** selection ends in that row's originating group, including after a
  group reorder and when VSCode is configured to reveal already-open files

#### Scenario: reordered, renamed or closed tab
- **WHEN** a saved slot is absent or now contains a different label
- **THEN** the peer stops; it does not search another position for that name

#### Scenario: same-name replacement
- **WHEN** a still-valid token resolves and a different tab with the same label
  occupies the saved slot
- **THEN** it satisfies the accepted position/name check

#### Scenario: overlapping editor selections
- **WHEN** another row is pressed while a navigation command is pending
- **THEN** the latest waiting request replaces any older waiting request; the
  current command settles before further navigation starts

Terminal labels SHALL show their live terminal object after a membership check.
Wrong-kind or unknown tokens SHALL be refused. A notification SHALL always go
to its originating peer; an observed loss of window focus SHALL stop dispatch.
These checks do not claim atomicity across VSCode's asynchronous boundary.

### Requirement: a miss produces no rows, never wrong rows

Where the window's parts cannot be read, both listings SHALL be empty.

#### Scenario: the extension is not installed
- **WHEN** VSCode is running without the companion extension
- **THEN** both listings are empty and no error is raised

#### Scenario: the pointer names a window that has closed
- **WHEN** the socket the pointer file names refuses connections
- **THEN** both listings are empty and no error is raised

#### Scenario: the reply is from a window that is not focused
- **WHEN** the peer answers with `focused` false
- **THEN** the reply is discarded, both listings are empty, and no rows from
  that window are shown

#### Scenario: the protocol versions disagree
- **WHEN** the peer answers with a `protocol` this Modaliser does not
  understand
- **THEN** the reply is discarded and both listings are empty

### Requirement: composing providers refuses a collision

Merging two or more **Edge provider**s SHALL raise, naming both contributors,
when two of their edges share a key trigger or two of their states share an id —
and equally when one of their edges collides with an edge the owner state
already declares, or one of their states collides with a registered state id.

#### Scenario: overlapping alphabets
- **WHEN** a screen composes two providers whose alphabets share a key
- **THEN** the composition raises, naming both panels, rather than binding the
  key to one of them

#### Scenario: a promoted leader collides with a screen key
- **WHEN** a panel grows past its single alphabet and promotes a leader whose
  key the owner state already binds
- **THEN** the composition raises, naming the panel and the owner's own edge,
  rather than letting the static edge win the dispatch

#### Scenario: a provided state collides with a registered one
- **WHEN** a provider mints a state whose id a permanently registered state
  already holds
- **THEN** the composition raises rather than shadowing it

#### Scenario: disjoint alphabets
- **WHEN** the alphabets and state-id namespaces are disjoint from each other
  and from the owner's
- **THEN** the merged result is the concatenation of both edge and state lists,
  in argument order


### Requirement: VisualJJ opens in the initiating window or explains unavailability

The VisualJJ action SHALL reveal and keyboard-focus its sidebar in the
initiating window under the sidebar configuration above, including repeated
use, and SHALL explain absent/disabled views and panel preference without
changing settings, installing/enabling extensions, relocating views, invoking
repository operations, or opening a substitute editor panel.

#### Scenario: editor, terminal, hidden sidebar, and repeated use

- **WHEN** the actual overlay action is invoked from an editor, from an
  integrated terminal, with the sidebar hidden, or while VisualJJ already has
  focus
- **THEN** the sidebar is visible and receives keyboard focus; another editor
  window remains unchanged, and repeat use never toggles it closed

#### Scenario: VisualJJ is absent or disabled

- **WHEN** either condition is effective in the initiating window
- **THEN** its VSCode notification explains unavailability and the need to check
  installation/enablement, with no unrelated action

#### Scenario: an effective override selects an editor panel

- **WHEN** the effective panel preference is true, including a workspace value
  overriding the user value
- **THEN** its VSCode notification explains choosing sidebar mode, the setting
  remains true, and no editor panel is opened as a substitute

#### Scenario: missing or old active companion

- **WHEN** no compatible peer can be read, or it lacks the capability even
  though a newer payload has been copied to disk
- **THEN** Modaliser explains the reachability or active-support problem and
  the user-controlled restart step; no speculative notification or chord fires

#### Scenario: focus changes during delivery

- **WHEN** the pointer changes after the read, or the peer observes loss of
  focus before handling the request or after its asynchronous availability read
- **THEN** no request is redirected, no focus command runs after an observed
  loss, and no background-window notification steals focus

## Test seams

All-type activation is tested through the existing injected peer interface and
the actual navigation adapter with inert VSCode objects and commands. The adapter
test exercises the same operation used by the notification handler; exposing
general command identifiers on the wire is unnecessary.

Cover every input kind, same-label replacements, mismatched or missing slots,
renames, group reorders and removals, duplicate resources, empty groups and more
than eight groups. Include input-wrapper replacement during an ordinary active
update, an already-active target reached from a terminal, unchanged repeated
`parts` reads, and immutable saved selectors after a new snapshot.

Hold native navigation promises pending to test one-command sequencing and the
latest waiting request. Exercise delayed API updates, command rejection, lack
of progress, and an observed focus loss before a further command. A pending
command remains pending even if the tab becomes active or a local wait expires.
The adapter's post-command event window is 100 ms. Window focus loss is tracked
from request enqueue through settlement, so a waiting request also stops after
an observed loss, even if focus returns before the preceding command completes.
Do not recreate the obsolete notebook open-then-show path solely to retain its
tests; carry its useful await-boundary cases to the native navigation seam.

Grove cleanup is checked through `dispatch`/`PeerEnv` fakes (local text/custom
tabs, duplicate groups, metadata outcomes, unsupported inputs, stale/wrong-kind
tokens, close failure, and focus/dirty/membership changes during a pending stat).
Scheme tests use the actual example operation, a canned parts query, recording
notifications and asynchronous shell callbacks, plus the pure task-path facility.
They check workspace containment, peer binding, cleanup without a live leaf and
reveal/follow-up ordering. These are call-level tests, not evidence that a live
VSCode tab closed; no live-editor cleanup effect is claimed from them.

One seam per new surface, each as high as it goes, and none of them reaching a
live VSCode.

- **The row joins are pure and take a parsed reply.** `terminal-rows` and
  `editor-rows` are functions from the `parts` reply to **Terminal target**s and
  **Editor target**s. Every behavioural test of either listing lands there,
  driven from a fixture captured off a real reply — the same placement the
  stored-window-state parser has, and for the same reason: it makes "`swift
  test` reaches nothing outside the process" structural rather than
  disciplined. There is no socket call under test that could reach a live
  editor.
- **`current-vscode-query-runner` is the read side's one impure seam**, installed
  canned in a test exactly as the herdr query runner is. It is what lets a test
  exercise `vscode-parts`' own behaviour — the `focused` gate, the protocol check,
  the `#f` on an unreachable peer — rather than only the pure joins above it.
- **`current-vscode-notify-runner` is the action side's**, and a recording runner
  installed there is how the peer-binding invariant is pinned: build targets from
  a reply whose `peer` is one path, and assert the action was addressed to *that*
  path and no other. Without that assertion the whole of decision 4 is an
  assertion again — the one thing this design has already been caught at once.
- **`'enumerate` is each provider's seam**, defaulting to `vscode-parts`, so a
  test drives a whole provider — label assignment, lowering, state ids — from a
  canned reply.
- **`jump-list-validate-composition` is the composition's seam, and it is pure**
  (decision 7). It is tested by direct call against synthetic edge and state lists
  whose targets are deliberately neither editors nor terminals, so a VSCode-shaped
  assumption cannot leak into the machinery. Four cases, one per raise: panel
  against panel on a key, panel against panel on a state id, panel against the
  owner's static edge, panel against a registered state id. Plus the clean merge,
  and a case asserting the raise names the colliding contributors rather than
  their positions. `jump-list-compose-providers` itself gets one test — that a
  clean composition through a real installed graph produces the merged result —
  and needs no more, because everything that can be wrong in it is in the
  validator.
- **The extension is tested on its own side**, in its own project, against
  fakes of the two API surfaces it reads. Token allocation, stale-token refusal,
  and **cross-kind refusal** — a terminal token must be refused by
  `focus-editor` and vice versa — are the bookkeeping tests, and that last one
  is the test for decision 4's disjointness claim; without it the claim is only
  an assertion. Nothing in the Swift test suite reaches the extension.
- **The shipped example config is load-tested** by the existing example-loading
  test, so a composed screen that stops composing is a red suite.

**VisualJJ reuses these seams.** Canned query replies and recording notify
runners exercise the public `focus-visualjj` operation: old/new capability
combinations, incompatible protocol, false focus, malformed or mismatched
peer, changed pointer, and failed send. Record its fallback messages through
the existing dialog runner; the shell and socket paths remain inert by default.
Assert at most one query and one send to the answering peer, no send on rejection,
and no fallback keyboard emission. An older protocol-1 reply must still render
both listings, and a new reply's capability must not renumber either listing.

On the extension side, extend the existing `PeerEnv` seam with narrow accessors
for the one preference, availability of the one view command, its fixed focus
call, and informational notification. There is no generic command executor or
configuration updater in this addition. Fakes drive absent command, panel
preference true/false/unexpected, read/dispatch failure, and focus/preference
changes across the asynchronous availability read. Assert the exact fixed
command through the adapter and zero reply bytes through the socket seam,
including failures. A malicious command/view/setting parameter can never select
another target or side effect. No test imports a live VSCode runtime or emits a
native keystroke.

The real-editor VisualJJ matrix must use an owned testanyware clone, the changed
Modaliser operation and composition, and the actual overlay action. Observe the
visible row, keyboard focus with a harmless navigation key inside the webview,
hidden-sidebar reveal, repeat use, initiating-window ownership, absent/disabled
notifications, effective user/workspace preference overrides, and missing/old
active companion feedback. Record editor/extension versions and evidence paths.
Compare settings and keybindings before/after each measured action, and observe
that no substitute editor or layout relocation appeared. An unchanged screenshot
alone does not establish keyboard focus, and a green fake cannot establish any
of these editor effects.

**Real-editor acceptance uses an owned testanyware clone.** Offline tests establish
call arguments and sequencing; they cannot establish native keyboard focus or
rendering. Drive text, custom, notebook, webview, text-diff, notebook-diff,
unrecognised inputs where a real fixture is available, and editor-grid terminals
through the actual overlay. Integrated Browser now supplies a real unrecognised
input; do not carry the earlier unavailable-fixture gap forward. Mocks alone
still cannot establish behavior for other unobserved kinds.

**Integrated Browser is the user's priority editor.** Its actual input kind and
focus behavior must be established using that built-in editor, not inferred
from Simple Browser, preview extensions, Release Notes or notebook results.
Use a local page with ordinary reading content that extends beyond the viewport.
After selecting its overlay row, press arrow keys and verify visible scrolling
of that page, without an intervening click, Tab traversal or extra focus action.
The primary use case is "focus on editor panel X" then "scroll the content to
read it"; choosing an element, placing a form-field caret or selecting text is
not the requirement or its acceptance probe. A separately labelled manual
control may diagnose a failure but cannot supply the missing overlay behavior.
Include terminal-panel starts, already-selected tabs and hidden/reopened
content, with native-navigation controls and final-delivery-byte repeats.
The [retained browser trials](../research/integrated-browser-focus.md) pass on
unchanged development bytes. Repeat them on final delivery bytes and retain
split-group/window acceptance; one loaded ordinary page is not proof for
arbitrary sites, key-intercepting pages, blank/error/loading content or versions.

Before each keyboard-focus trial, establish the claimed starting surface using
fresh, harmless input and capture its effect. For a terminal start, a visible
stdin recorder plus an arrow sequence proves that keys reach it; the target
page must not react to that control. After overlay selection, record the target's
distinct key effect and absence of new terminal input. `activeTerminal`,
`Tab.isActive`, window focus, an unchanged old marker or a lone DOM focus flag
does not prove keyboard focus. Inspect the relevant editable/reading surface:
an unfocused notebook renderer iframe does not imply an unfocused cell editor.

The [custom image trials](../research/custom-editor-keyboard.md) replace the
earlier inconclusive Page Down probe with visible Space scrolling at 100% zoom.
Already-selected/reselected image cases pass, but three hidden-image overlay
selections show no scroll effect despite correct selectors and no new terminal
bytes. One selection after closing/reopening both tabs passes; recreation is not
a proved remedy. Custom keyboard acceptance remains incomplete. The missing
effect does not identify the key's destination, and that earlier palette query
text does not prove its dispatched command ID. The
[later command controls](../research/custom-editor-command-boundary.md) capture
runtime `imagePreview.previewEditor` and exact native IDs: next-in-group can
reproduce the failure, while later group focus restores scrolling. Neither an
immediate completion-focus call nor focus before traversal consistently repairs
it. Distinguish inner focus, readiness and default key behavior before adopting
a handoff; no custom-editor exception is granted. Retain repeated hide/show,
already-selected and recreated controls on the eventual implementation, with
fresh terminal input and no intervening manual focus action.

The [runtime targeting controls](../research/custom-editor-input-targeting.md)
now observe trusted Space in the workbench body during hidden/recreated image
failures, while the loaded inner image remains unfocused and has scroll room.
Compare trusted input with VSCode's untrusted forwarded copy, and retain both
the pre-observer controls and fresh terminal controls after observer attachment.
The passing visible-image controls establish a key effect, not a hidden-image
handoff. A supported observation/action pair still needs repeated actual-overlay
proof before implementation planning. Keep content readiness, input destination
and default scrolling separate in that acceptance.

Native accessibility is a focus-targeting candidate; the companion's model
remains the only listing source. The
[notebook target discovery](../research/provider-accessibility-targets.md)
establishes no notebook focus action, and its cell-focus remedy remains outside
this delivery. The [image target controls](../research/custom-image-native-target.md)
separately establish an effective native image-focus request and a later native
focus observation, with trusted key effects. They do not establish an
owning-peer/window/group handoff. Preserve the original-byte baseline, the
accessibility-enabled failure, already-focused controls, and hidden/recreated
restoration controls as distinct evidence.

Before adopting that native action, test the supported native target binding
with duplicate image names/resources, split groups and another window, then
exercise automatic repeated delivery through the actual overlay. Check that
the native action itself preserves zoom and scroll position. Completion must
re-read the same current target; setter success, a settable field or a discovered
rectangle is insufficient. Observation expiry must not release an unsettled
command. Neither this candidate nor notebook discovery requires a generic AX
mechanism for the passing browser or for loading measurements.

The native association controls cover only the placeholder-to-content portion
of that binding. Preserve the distinct duplicate-resource links, replacement
target, second-window ownership and modal foreground window with no exposed
image link. A globally visible background image must not substitute for a
missing foreground association. Before/after companion snapshots correlate
these diagnostic samples; they do not implement an atomic peer/group join or
prove focus readiness. Revalidate the current relationship after any awaited
work, and test wrong-peer, changed-group and replacement refusal as part of the
future automatic handoff.

The peer/window marker controls add same-title windows, marker absence under a
modal, explicit hide/show and obsolete-item removal. They exercise an observation
only, with the original editor activation adapter unchanged. A future handoff
must bind any marker to the addressed peer's current activation, revalidate it
before effects, and cover hidden UI, auxiliary windows and peer restart. Keep
native identifier compatibility distinct from public API availability. Neither
these controls nor their metadata verifier establish automatic image focus.

The group-layout controls retain public object references while columns change,
with distinct links for duplicate resources, a nested layout, selected slot/name
agreement and an image hidden behind a text tab. Their auxiliary-window refusal
keeps native-window ownership separate from the public group/layout mismatch.
The retained interpreter's corruption checks cover structure, missing reads,
names, selection and linked content; they do not implement shipping refusals.
Before adopting a handoff, establish compatibility and native availability under
the actual activation, including hidden UI, other window/process configurations,
replacement and stale observations. Retry-extended diagnostic samples establish
no native readiness budget or command/API progress timing.

The native execution controls distinguish the agent, companion and actual
Modaliser overlay contexts using identical helper bytes. Preserve successful
native reads separately from trust flags and permission prompts. Any automatic
handoff must exercise the intended shipping actor with its actual permissions;
an agent-launched control alone does not cover that actor. The current control
has no target resolver, native setter, terminal-start probe or Space effect,
and supplies no image-focus acceptance or transport/lifecycle guarantee.

The [transaction design](vscode-native-editor-transaction.md) adds per-peer worker
and executor-lifecycle abstractions and an explicit runtime adoption boundary.
Their checks exclude the identity-only opening and composition of admission,
attachment-gated waiting and replay capacity; separate companion/runtime tests
must cover that queue.
They do not implement the dialog, establish native correspondence,
measure the trial budget, prove workbench-command confinement or establish
OS quiescence. Actual-overlay acceptance must exercise cancellation and lost
settlement delivery as well as the image key effect. Unknown native settlement
retains global native admission; after known native retirement, an unacknowledged
receipt retains only its peer's replay/drain obligations. A live/provisional
same-peer Waiter or pending promotion can separately hold the vacated admission
position until promotion or durable waiter retirement. The single-peer admission
model does not establish foreign-claim exclusion during that hold; concrete
storage/runtime checks remain required. A timeout is not a successful drain.
The dialog's phase/late-frame rules, explicit permit-wait expiry and recovery
reply vocabulary require separate local-stream and fake-clock checks. Equal
trial deadlines provide no end-to-end latency guarantee. The lifecycle model
checks abstract crash/relaunch, preparation ownership, expiry, native admission
and bounded receipt recovery. Its completion/certification events are external
assumptions, not OS evidence. Review the design and resolve those platform
prerequisites, including ordinary successful writes, before running the automatic
native experiment. Review the request-time terminal sweep and kernel-bound peer
evidence as well; resolve the separate storage-recovery design. The headless
process/socket probe covers 24 successive exited peers with lost acknowledgements
and conservative socket-absence handling. It does not drive an extension-host
reload in a surviving Code window or exercise durable storage. The runtime
experiment custom-native-transaction-overlay-k57 owns the actual host-binding
and reload checks. The native full-table pass used only exited/reaped processes;
mixed live/ended/unknown capacity is model evidence only. The lifecycle
model separately checks 20 lost-receipt replacements, unknown observations and
retention of pending native effects after peer death.
Swift seam tests must cover shared native EOF cancellation, durable
arming before issue and runtime uninstall joining independently of Scheme fakes.
They must also cover both identity captures on the dialog-owned descriptor,
the opening phase/deadline matrix, and sweep-before-selected-peer-replay
ordering from the candidate's Validation section. Nonempty sweep deletions
persist even with spare capacity; failure refuses the selection. The models
abstract successful storage and do not establish those failure semantics.
Pre-begin expiry after reservation storage completes uses the candidate's local
retirement representation under its valid-storage assumptions; complete-tuple
recovery cannot be presumed to cover it. The composed admission/receiver model
adds conditional active/waiter recovery, first receipt after unattached retirement,
retained snapshots, stale begin refusal and late command-drain/history ordering.
Verify those rules at the storage/runtime seams, including promotion before
attachment, acknowledgement then durable deletion, two descriptor cells,
two streams, one retired receipt and the 16-slot store bound. The actual storage
seam must establish tuple- and promotion-before-attachment across power loss
before using an earlier-boot Partial or Waiter record to release admission.
Fresh native route checks do not observe a late change to the active public
group; command-confinement evidence must cover that surviving-window case.
Cold-tree accessibility preparation is an owned, journaled write after the offer and
before marker inspection; its process-wide persistence is part of the candidate
adoption contract.

Exercise a terminal-panel starting focus, an already-selected tab, duplicate
resources with `revealIfOpen` both enabled and disabled, reordered groups,
empty groups, more than eight groups, changed slot/name refusal, and repeated
selection. Observe that the intended group and tab end selected and that no
resource-based duplicate, tab move or group creation was requested. Native focus
may restore group geometry. Include a transient preview with previews disabled
to record VSCode's native pinning behavior separately from an ordinary preview.

For ordinary preview preservation, use a discriminating control: an untouched
preview must be replaced by the next file opened in its group; repeat after
selecting its row. A screenshot or a pre-pinned tab cannot establish this.
Observe keyboard focus with a harmless input appropriate to the editor type.

Moving the mouse and clicking the target editor panel is an accepted option for
a focus remedy (human decision during provider-editor-acceptance-k23). This is
permission to implement and verify that behavior, not evidence that a remedy
has shipped. A manual click control must remain labelled as such; acceptance
of an implemented remedy must exercise the actual overlay end to end. The
existing saved peer/group/slot/name checks and isolated GUI-test boundary still
apply.

For the accepted Release Notes limitation, retain the agreed isolated
overlay/native-navigation and keyboard-probe controls. Use a never-body-clicked
webview, including navigation away and back that recreates its content. Record
the saved group/slot/name, the immediate keyboard outcome and the outcome after
a later explicit native Focus Active Editor Group action on the visible webview.
The intended tab and later inner keyboard focus must be demonstrated; an
accepted initial focus failure is recorded as that limitation, never as a
passing immediate-focus probe. A selected-tab flag alone does not establish
inner focus. Keep editor versions and original-byte controls with the evidence,
and recheck the bounded exception when verifying the final delivery bytes.
Existing inert extension seams continue to cover dispatch and sequencing;
this acceptance decision adds no test seam or production workaround.

The row fixtures include actionable webview/diff/unknown and editor-terminal
rows, a terminal with no cwd, multiple groups, a folderless workspace, and an
unfocused reply. Retain compatibility tests for legacy `token: null` rows;
they are not the expected output of the new companion.

**And one the extension's own fixtures must supply**, for the same reason: a
notification arriving while `window.state.focused` is false must be refused. That
is the only test of decision 4's remaining gap, and it lives on the extension's
side because the check does.

## Out of scope

- **Notebook-diff cell-focus remediation in this delivery.** Preserve actionable
  rows and the measured native limitation described above. The user's browser
  reading case works without the proposed notebook handoff; retain the discovery
  evidence without carrying its rejected implementation chain as future work.
- **Any use of the accessibility tree for these listings.** Rejected in
  ADR-0026, which records the evidence for the option and the condition that
  would reopen it. Neither `ax-tab-rows` nor `ax-press-handle` is built, and
  `AccessibilityLibrary` is unchanged by this work.
- **Reading the stored editor state.** Rejected in ADR-0026 with the condition
  that would reopen it.
- **A cross-window listing.** Every window's extension is dialable, so this is
  reachable for the first time — but nothing has asked for one, addressing a
  window other than the focused one would need a way to name it that the pointer
  file does not provide, and the screen is about the window in front of you.
- **Multi-root workspaces.** The extension keys its workspace on
  `workspaceFolders[0]`, and a window opened from a `.code-workspace` file has
  no single folder for Modaliser's stored-state reader to agree with. Such a
  window still lists its parts — the pointer file does not depend on the
  workspace at all — but the `workspace` field, and therefore path shortening,
  degrades to the first folder. Nobody here uses one; revisit if that changes.
- **Editor *group* identity as a navigable thing.** Every group's tabs are
  listed and each row carries its `group`, so a renderer may show it — but the
  listing offers no way to focus a group as such, and does not separate them
  visually unless a renderer chooses to. Note this is narrower than the earlier
  exclusion, which was forced by the source not carrying group structure at all.
- **Anything the extension could do but is not asked to.** Running
  caller-selected workbench commands, opening arbitrary files, editing settings, reading
  document contents. The fixed VisualJJ focus action is the bounded addition
  specified above; its method accepts no caller-selected command or setting.
- **How the extension reaches a machine.** Not this spec's. ADR-0028 decides it
  and it is built: `build-app.sh` builds the extension into the app bundle, and
  Modaliser copies it into `~/.vscode/extensions` only when the user asks,
  through a confirm-and-provision op on the VSCode screen
  (`install-companion!`, gated by `companion-installed?`). The *mechanism* —
  the build step, the op, the bundled sweep-and-copy script — is ADR-0028's to
  describe, not this spec's.

## See also

- ADR-0026 — why a companion extension, what each rejected source cost, what
  would reopen each, and the exposure the bounded method set accepts.
- ADR-0027 — how one window is addressed among several, and why a row is bound to
  the peer that minted it rather than to a pointer read a second time.
- ADR-0028 — how the extension reaches a user's machine, and why installing it
  is offered rather than performed.
- [Companion installation](companion-installation.md) — the installation outcome,
  user-controlled restart, and distinction between disk state and active behavior.
- [Native editor focus transaction](vscode-native-editor-transaction.md) — the
  unshipped candidate, conditional restart recovery, platform prerequisites, ownership checks and
  remaining runtime acceptance.
- ADR-0020 — the socket transport this reuses, and why a socket is an
  integration boundary rather than a workaround.
- ADR-0021 — no library authors a key, a label or an alphabet.
- `docs/specs/paneru-window-management.md` — the **Strip listing**, the first
  labelled listing, and the shape these follow.
