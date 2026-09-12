# Native editor focus transaction

This is the transaction design to exercise for the built-in image editor. Its
ordering can be checked independently of native rendering. It has not yet been
connected to the actual overlay or accepted for production. The existing
[window-parts contract](vscode-window-parts.md) still describes the shipped
notification protocol and the required keyboard acceptance.

## Problem and scope

The companion owns the saved peer/group/slot/name selector and native navigation.
Modaliser owns the usable native accessibility context. A focus action must
therefore cross a process boundary after selection, while the companion retains
the activation worker. The [execution controls](../research/custom-native-execution.md)
establish those execution contexts; they establish no completion exchange.

This design covers only a native handoff for `imagePreview.previewEditor` after
ordinary editor selection. Other custom providers remain on ordinary selection
until their own focus behavior earns a remedy. It changes neither the listing
source nor the accepted same-name replacement rule. Browser reading controls,
the Release Notes exception and notebook-diff scope remain in the parent spec.

## One activation, two cooperating owners

The public Scheme action still takes the row's peer and token. A host-installed,
asynchronous activation runner performs the exchange without holding the Scheme
evaluation thread while navigation, observations or replies are pending. Inert
tests substitute that runner and the existing companion activation host. No
Scheme caller chooses native commands, process IDs, windows, rectangles, element
handles or provider scripts.

The companion resolves the token once to its immutable selector and enqueues it
in the **same** activation operation used by ordinary editor notifications. It
keeps one active request and at most the latest waiting request. All awaited
navigation and layout commands stay owned until their actual settlement.
The extended activation operation also owns subscriptions, transient markers,
the native exchange and disposal; closing a listening socket alone is not disposal.

Modaliser has one coordinator for editor assistance across all peers. Its
admission gate survives companion/socket replacement and remains occupied until
that invocation's local native work and required remote settlement are known.
A new assisted dialog may enqueue at its peer, but cannot enter navigation until
the coordinator admits it. While this gate is occupied, this Modaliser instance
refuses ordinary legacy editor notifications rather than sending them around
the gate. Independent clients and manual VSCode commands are outside this
coordinator; it is not a lock on all ways the user can change editors. Concurrent
Modaliser instances are outside this candidate's single-coordinator assumption.

Each invocation has an immutable executor-instance identity and a fresh request
identity. The companion adds its never-reused activation identity. Every frame
and recovery receipt carries that tuple and the original peer identity. These
are correlation and replay controls between cooperating local actors, not
authentication against another program running as the same user.

An **outstanding handoff** begins before the companion sends its first offer,
because delivery could already allow a native read. It ends only when the
executor reports that it has permanently retired that invocation, with no
pending native calls and no possibility of acting on a delayed permit. A ready
message, cancellation, deadline, active-tab event, socket close or successful
attribute setter is not this terminal settlement.

## Bounded wire surface

Use an optional `native-image-focus-v1` capability under the existing `parts`
protocol version. Carry the capability observed on the original peer with the
row into the activation runner. An older peer, or a host without that runner,
uses the existing `focus-editor` notification when no assisted activation occupies
the host coordinator. Capability is implementation
support, not a promise that the current native tree can be matched.

The experimental method `focus-editor-native` starts one asynchronous dialog on
the original peer's Unix stream socket. Its initial parameters contain only the
token, executor-instance identity and request identity. The companion allocates
the activation identity. The executor acknowledges that complete tuple with an
`attached` frame only after admission by the surviving coordinator. Before
attachment, the companion tracks cancellation from enqueue but issues neither
navigation nor an offer for that request. This lets an accepted waiting request
observe focus loss while the coordinator drains an older invocation.

A non-image target completes ordinary navigation and
ends the dialog without an offer. No resource is reopened to obtain an image.

This is an explicit exception to one message per connection for this method
only. The existing query/send primitives and five legacy methods keep their
framing. Frames are newline-delimited JSON with a closed phase discriminator;
each line is limited to 64 KiB of UTF-8 bytes before decoding. Both sides reject
wrong-phase, duplicate action-bearing, malformed and foreign frames. Rejection
cancels and drains an existing handoff; it cannot discard ownership of it.
The new path needs an asynchronous transport adapter; wrapping the synchronous
200 ms query primitive or its fire-and-forget sibling is insufficient.

| Phase | Sender | Meaning |
|---|---|---|
| `accepted` | Companion | The original peer has enqueued this token and assigned this activation. No native work is authorized. |
| `attached` | Modaliser | The executor has retained the complete tuple and the coordinator admits this activation to navigation. No native read or setter is authorized yet. |
| `offer` | Companion | Navigation has settled, the selector is selected, and the current marker/layout descriptor may be inspected. Read-only native work may begin. |
| `ready` | Modaliser | Inspection has settled and found one candidate. No setter has run. The executor retains the invocation. |
| `permit` | Companion | Final public revalidation passed for the unchanged offer. At most one native focus setter may be attempted after fresh local validation. |
| `cancel` | Either | Stop initiating work for this invocation; drain already-issued work. Cancellation is sticky. |
| `settled` | Modaliser | This invocation is permanently retired, with no pending read/set/observation and no future effects. Outcome distinguishes focus observed, refusal, cancellation, expiry and native error. |
| `done` | Companion | Required local awaits and any outstanding handoff have settled; the activation is retired. This acknowledges lifecycle, not actual keyboard delivery. |

There is at most one attachment, offer, ready and permit per activation. Layout or linked
content changing does not start another attempt under the same offer. A future
explicit selection starts a new activation. Bounded repeated native observations
within the offer do not mint additional permits or repeat the setter.

The initial dialog is never retransmitted or downgraded to ordinary notification
after an uncertain delivery. That could enqueue selection twice. Only terminal
settlement is replayable. `focus-editor-native-settled` is a separate single-line
request carrying the original tuple and identical terminal receipt. It can
cancel a matching attached request before its offer, settle an outstanding
handoff, or acknowledge its already-retired receipt. It can never enqueue,
navigate, create a marker or authorize an effect.
It is addressed directly to the original peer, without re-reading the pointer.
If `accepted` is lost, no attachment can have arrived and no offer can have
escaped; the companion cancels that unstarted request on connection loss. If
`attached` may have arrived, the executor already knows the complete tuple and
can retire locally and send a correlated receipt even without receiving an offer.
That early receipt cancels any live matching request, preventing a future offer;
the companion still waits for its own pending commands before `done`. A receipt
does not release the coordinator while those local companion commands remain
unconfirmed. Recovery acknowledgments therefore distinguish receipt accepted
from activation fully retired, and can replay the same terminal receipt to read
that terminal result. They never start work.

The executor retains one unresolved terminal receipt per peer. It attempts
settlement delivery at most three times, each with a 200 ms transport budget.
After that it logs the unresolved settlement and makes no autonomous retries.
A later explicit editor selection may replay that same receipt before starting
new work for that peer. A matching terminal replay is idempotent. Once a newer
activation is accepted, an older receipt cannot release it; the companion needs
only its current transaction and most recent retired receipt, not an unbounded
history. Duplicate replay after eviction is refused harmlessly.

## Marker and target descriptor

After navigation and any explicit group-focus command settle, the companion
validates focus, active public group, saved slot/name and built-in image kind.
It derives the current layout through the fixed public layout command, checking
the same public group references and tab readings before and after that await.
Mismatch refuses assistance. Display columns are derived afresh; they never
replace the saved group reference as selector identity.

The companion creates one transient public status item for this activation,
with a never-reused opaque identifier. Its accessible text says “Focusing
editor”; it carries no command, nonce, token or path in user-visible text.
The offer binds that exact identifier to the current layout tree, each current
group's column and ordered tab names/selected slot, and the target group's
current column, saved slot/name and built-in image classification. No native
reference, PID, rectangle or caller-supplied marker is accepted. Hidden status
UI is not revealed or reconfigured to make the marker available.

Modaliser resolves the frontmost supported Code application itself. It requires
exactly one matching marker in that application's currently focused native
window. The [marker observation](../research/custom-peer-native-window.md),
[public-layout correspondence](../research/custom-image-group-association.md)
and [current native link](../research/custom-image-native-association.md)
define the candidate route. Native rendering remains a checked compatibility
dependency, not a guaranteed VSCode API. A partial traversal is not a unique match.

Require the offered layout to agree with native branch orientation, child order
and dimensions, the current columns to cover those leaves unambiguously, and
the target strip's ordered names and selected slot to agree. Follow its current
placeholder's native link into exactly one image web area in that same window.
Missing or ambiguous evidence, unsupported rendering, hidden content, auxiliary
window/global-layout mismatch, failed attributes or traversal limits yield no
target. Titles, native group labels, a guessed column offset and another visible
image cannot fill a gap.

On `ready`, the companion performs another public layout read and rechecks all
selector, focus, cancellation and offer fields after its await. Any change
cancels. Before the setter, Modaliser reacquires the marker/window/grid/strip/link
route and compares the native content identity with its ready observation. A
replacement invalidates that observation, even if a later explicit selection of
the same-name replacement would be allowed. Cached handles never select its
replacement. Only then may it set the image web area's `AXFocused` once.

After the setter settles, native observations must still resolve that same
current route and show that target focused. Setter success alone is not a focus
result. Confirmation reads never trigger a corrective setter. The
[separate native controls](../research/custom-image-native-target.md) motivate
this confirmation; automatic keyboard delivery and unchanged zoom remain runtime
acceptance requirements.

## Time, cancellation and uncertain settlement

Navigation duration and its existing 100 ms **post-settlement API-progress
window** are unchanged. The native phase has two separate limits for the first
experiment: a 1,000 ms monotonic observation budget and at most eight complete
native route observations, including the pre-setter and confirmation readings.
The companion starts its budget when constructing the offer, and Modaliser starts
its own when receiving it. Neither compares timestamps from the other process.
The companion refuses permits after its deadline; Modaliser refuses new native
calls after its own. Polls yield between attempts (25 ms maximum scheduled wait,
shortened by native events and the remaining budget); elapsed time is never
evidence of readiness. These trial limits are not measured latency or evidence
that all supported targets can be focused within a second.

The count and clock bound the initiation of observations, not an already-pending
native call. Each traversal also has finite node/depth/attribute limits and
checks the deadline before each next call. A limit hit is incomplete evidence.
OS-call timeouts are failure inputs, not permission to detach a still-running
operation. No timer races a pending call's ownership promise.

Focus loss is tracked from enqueue for active and waiting selections, and remains
cancellation after focus returns. Supersession cancels the active request and
replaces only the waiting request. Disposal stops admission, cancels both and
removes subscriptions/markers without allowing pending callbacks to initiate
effects. Every subsequent await continuation checks its own sticky cancellation,
identity and budget before further work. A refused native handoff leaves the
selected tab in place and logs the reason; it performs no fallback click or
correction. This is a refusal outcome, not a custom-editor acceptance waiver.

Cancellation and final focus are not atomic across the processes or native UI.
A permit already delivered can race a later companion cancellation before that
cancellation or marker removal is visible to Modaliser. The executor checks its
own cancellation and fresh native evidence immediately before calling the setter,
with no intervening await. It cannot retract a setter already issued. The design
promises no new effect after cancellation is **observed by that executor**, not
zero effects after an event in another process. Marker disappearance is a useful
refusal observation, not a synchronous revocation primitive.

Connection loss cancels. Before any offer can have been delivered, the companion
needs only to await its own pending commands. After an offer may have escaped,
loss makes settlement unknown: retain the activation worker and refuse further
editor navigation until a matching terminal receipt arrives. This includes
legacy notifications; otherwise an old native effect could race a new traversal.
The executor also keeps pending native work until it settles, then can replay
only the receipt through the bounded recovery path above.

If the executor disappears before retaining a terminal receipt, settlement can
remain unknown. Creating a fresh companion peer does not establish that an old
native setter stopped: the surviving Modaliser coordinator must still withhold
attachment and refuse legacy selection sends while old work can act. Neither
marker removal nor disposal of the old companion is a native-call join. A
restarted Modaliser cannot invent its predecessor's receipt; restart alone is
not specified as a recovery procedure. There is no timeout-based force release.
Recovery after loss of the coordinator's own record needs evidence of quiescence
of the previous native execution context; this candidate specifies no automatic
recovery for that case. Its availability cost and the surviving admission gate
must be tested and reviewed before adoption. Old peer identities and markers
are never reused, and delayed callbacks cannot adopt a successor peer.

## Validation and adoption boundary

Use the existing inert activation host for selector/navigation behavior and the
host-installed activation runner for outward effects. Supply deferred navigation,
layout, native reads/setters and receipt delivery, plus a fake monotonic clock.
The caller and tests cross these same seams. Test the dialog codec with local
streams; no test needs a live editor or a generic native-command interface.

The [ownership model](models/editorFocusOwnership.qnt) checks only the worker's
release rule, latest waiting selection, sticky cancellation and correlated
settlement under abstract delayed/lost observations. Its external completion
events stand for the executor; they do not implement attachment/admission across
peer replacement, recovery acknowledgments, framing, status items,
native routing, time in milliseconds or OS process death. It cannot establish
that an executor's receipt is truthful. Production must connect that receipt to
actual quiescence. Deterministic traces and deliberate faulty transitions are
required alongside sampled invariants so a dead path cannot masquerade as proof.

The runtime design must exercise the actual companion activation and Modaliser
actor in a newly owned TestAnyware clone. Repeated hidden/shown, already-selected
and recreated image cases must start from fresh verified terminal input and
show trusted Space reaching the image, scrolling, no new terminal bytes and
unchanged zoom. Preserve original-byte and separate native controls; CDP is an
observer only. Include duplicates, reordered/nested groups, another window,
replacement, hidden status UI, auxiliary mismatch, partial native trees and
stale/foreign requests. Inject cancellation, disconnect and a lost terminal
receipt while real or controlled native work is pending. Stop only that clone.

No implementation planning is earned until automatic delivery and the supported
refusal/settlement behavior work together. Adoption must reconcile the parent
spec's wire inventory and the [companion-source decision](../adr/0026-vscode-parts-come-from-a-companion-extension.md)
in place, plus capability handling and fresh-version delivery. This unshipped
experiment does not revise those decisions or require another Code permission.

## Alternatives considered

- **One asynchronous dialog plus terminal-only recovery**, chosen for the
  experiment: pending navigation needs no polling, cancellation has an explicit
  channel, and the caller sees one bounded activation operation. It costs a
  special framed transport and retains an owner when remote settlement is unknown.
- **Independent begin/status/authorize/finish queries** reuse one-line framing,
  but need a poll or long-poll lifecycle during unbounded navigation and the same
  outstanding-work/recovery record after a lost result. They do not make timeout
  a settlement signal. Reconsider if the dialog adapter costs more than that
  extra coordination in the actual implementation experiment.
- **A pre-notification native wrapper or detached post-selection helper** has
  no activation-owned completion/revalidation channel. A companion-spawned
  helper additionally lacks the tested permission context. Neither supplies
  the required ownership, regardless of a successful individual focus control.
