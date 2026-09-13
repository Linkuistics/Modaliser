# Native editor focus transaction

Historical proposal rejected when the user removed crash recovery from
Modaliser. The requirements and adoption prerequisites below no longer
bind. See [Editor actions use live state](../adr/editor-actions-use-live-state.md)
and the [current handoff contract](../specs/vscode-native-editor-transaction.md).
Retained experiments and frozen reports describe this earlier proposal;
they are not acceptance evidence for the current design.

This is the candidate design for the built-in image editor, not an adopted wire
protocol or a working overlay remedy. The [window-parts contract](../specs/vscode-window-parts.md)
still owns shipped behavior and keyboard acceptance.

## Review prerequisites

The owner structure, restart record, preparation phase and outward contracts
below replace the earlier executor-loss and global-acknowledgement rules.
Review has exposed the adoption gaps below; the conditional rules must not be
consumed as an executable end-to-end lifecycle until those gaps are resolved.

The native platform question covers the ordinary live path as well as recovery:
what proves completion for each preparation/focus result, including success,
failed or late focus confirmation, AX messaging error and executor death?
The [quiescence boundary](#quiescence-and-restart) specifies safe recovery when
no write could escape or a terminal record exists, and refusal when an armed
effect remains uncertified. A bounded evidence task must establish the missing
completion mechanism before the actual-overlay experiment uses this path.
No established live-write disposition is supplied by this candidate, even for a
successful return. The automatic-overlay experiment MUST NOT exercise either
write until reviewed result classes and recovery are established. Under the
present rules an uncertified armed write blocks all participating editor sends,
including legacy sends, across relaunch. This is an unresolved adoption
prerequisite, not an accepted permanent loss of editor selection. Neither a model
event named completion nor elapsed time supplies that evidence.

The [peer-retirement design](#peer-lifetime-binding-and-terminal-reclamation)
now specifies a same-boot kernel witness and request-time terminal sweep, with
separate [headless evidence](custom-native-peer-retirement.md).
It requires integration into the actual companion/runtime.
The [intact-store persistence candidate](rejected-native-editor-storage.md) specifies
bounded SQLite image commits, expected-key/revision replacement, same-boot writer
recovery and failure classification, with separate temporary-storage controls.
Live recovery retains each uncertain seal's own image pair and the original
operation's outcome; it never replays that operation or releases an uncertain
deletion's capacity. Separate
[native join controls](custom-native-storage-join.md) now distinguish
failed/deferred SQLite close, retained predecessor locks and future old-worker
writes after a successful seal. They do not establish the exclusive runtime
lease, actual callback fencing or restart/epoch repair.
The separate [fixed-format candidate](rejected-native-editor-storage.md#fixed-format)
defines the singleton schema, binary identities, preparation/focus evidence
cells and closed receipt projection. Its codec and temporary-file controls
establish structural validation, not authority to assert native completion.
Application bindings now have a host-owned capture namespace, separate from
socket-peer kernel evidence; their bounded fixture assumes truthful AppKit
observations. The format-4 cache candidate publishes Cached with focus Arm or
retirement, defines a later-selection escape for stale hits, and preserves an
original owner's historical focus observation through receipt storage failure.
Its [coupled policy](#preparation-and-route-checks) and bounded traces now join
typed receipt decoding and a separate companion receiver fixture. The completed
application/cache/receipt semantics require design review before consumption.
Peak journal and total-allocation bounds remain required before publication.
Routine boot rollover, first-use, missing-record and corrupt/unavailable-storage
recovery remain unresolved design prerequisites. The terminal sweep assumes
valid durable records; it cannot repair their loss. Physical command confinement and native
effect quiescence do not solve storage recovery.

The [opening retirement contract](#opening-retirement) covers reservation
completion after expiry, uncertain begin delivery and lost acceptance without
requiring a healthy executor to exit. It distinguishes local no-attachment
retirement from complete-tuple receipt recovery. Its separate bounded abstraction
contests that ordering; storage durability and synchronized runtime fences remain
required seam checks. Durable admission and bounded receiver retention below
cover Full-tuple recovery after unattached retirement and a same-peer waiter.
A separate composed abstraction contests those rules; neither abstraction
establishes their concrete implementation. First-use and damaged-storage
recovery remain separate gaps.

A separate evidence task must check the confinement of already-dispatched
workbench commands across peer replacement: a stale callback can be prevented
locally, but an extension-host restart does not cancel a command already sent
to the workbench. Keep physical command effects distinct from owner bookkeeping.

## Problem and scope

The companion owns the saved peer/group/slot/name selector and workbench
navigation; Modaliser owns the usable native accessibility context. The
[execution controls](custom-native-execution.md) establish that
locus, independently of any completion exchange.

Assistance applies only to `imagePreview.previewEditor` after ordinary editor
selection. Other types complete ordinary selection through the same activation
operation without a native offer. No resource is reopened. The accepted
same-name replacement rule, Browser reading controls, Release Notes exception
and notebook-diff scope remain in the parent spec.

## Owners and admission

The Scheme `vscode-editor-activation-coordinator` decides admission and dialog
policy over native reserve outcomes. The native serial owner enforces atomic
role/capacity claims before identity contact, including legacy admission; Scheme
cannot override refusal. There is one coordinator per installed editor runtime,
shared by all
VSCode operations in that Scheme engine. Its state comprises the current
invocation, at most the latest waiting selection for that same peer, sticky
cancellation, per-dialog phase, and bounded per-peer recovery entries.
An action still chooses only the row's peer and token. Capabilities are retained
from that peer's listing; no action rereads the last-focused pointer.

Native execution runs **in the Modaliser process**, on one serial native worker.
No shell child, detached helper, daemon or companion-spawned executable performs
these calls. This removes an independent helper lifetime from the contract;
the earlier child-process permission controls do not themselves prove this
in-process adapter, which the actual-runtime experiment must exercise.

A host-held exclusive executor lease covers every participating editor runtime
using this native worker, including competing Scheme engines or Modaliser instances.
Claiming it is mandatory before any assisted or legacy editor-selection send.
A second live claimant refuses locally. A new engine does not replace a
still-draining runtime, and a process restart does not discard its predecessor's
record. The durable reservation described below closes the gap left when an OS
lease is released by process death.

These send rules apply when the experimental runtime is installed. A host that
has never installed it keeps the existing notification behavior. Removing or
replacing an installed runtime must join it first. This requires a host-owned
registration retained independently of the Scheme dependency: participating
editor sends consult it even when that dependency is `#f`, and an occupied or
unresolved registration refuses. Only successful join and safe reservation
retirement can uninstall it. A mutable parameter alone cannot enforce this
rule. A bare engine still has inert query/notification runners. Independent clients,
including older Modaliser versions, do not participate in this lease and remain
outside its serialization guarantee, like manual workbench actions.

Admission happens **before** contacting an unrelated peer's activation queue.
While one invocation owns the native slot, or a live/provisional same-peer
Waiter or pending promotion holds its vacated position, selecting another peer
returns a logged `busy` refusal without enqueuing, cancelling, replacing or
navigating anything there. A selection of the same peer may cancel its active invocation
and replace its single waiting selection. That waiting selection is tracked
from enqueue for focus loss, but receives no attachment until admitted.
Focus returning does not undo cancellation. This preserves latest-waiting
behavior without making an inadmissible foreign selection cancel another
window's independent work.

The same-peer waiter may have an accepted, unattached dialog so the companion
can track that focus history. Its reservation durably says **Waiter**, while
the native owner's says **Active**. Both may contain Full tuples. The waiter
reserves bounded replay capacity but does not replace the active reservation.
Before admission it can only wait or
cancel; disconnect retires it without navigation or native work. The companion
can return before-offer `done` for that unstarted waiter without a native receipt.
Only an atomic durable promotion to Active permits it to attach. Promotion
requires prior native retirement and durable reclamation of any same-peer
terminal receipt after acknowledgement; it cannot overtake a lost reply.
All accepted but unattached activations, including the active slot, follow the
same no-navigation retirement on disconnect or observed cancellation. They
require no native receipt to retire. They retain a bounded exact-tuple descriptor
for possible later recovery as specified below. An attachment already sent is a
different host-side case even if the companion has not received it; the opening rules below govern
that uncertainty.
After the old Active retires, the remaining Waiter holds admission for its
peer until promotion or durable local retirement clears that Waiter position.
This includes waiting for a lost receipt acknowledgement or durable deletion.
A newer same-peer selection may still replace it by first retiring and reclaiming
that waiter; a foreign request cannot claim the gap or disturb either queue.
Once no Active, Waiter or pending promotion holds admission, another peer may
claim it even if the old peer still has a terminal receipt. Replacing a waiter
and claiming the replacement role are serialized with foreign admission; if a
foreign claim wins after the old waiter is durably retired, the new selection
refuses locally and no older waiter remains to promote.
An unrelated peer receives no such speculative dialog.

The companion extends the existing one-active/latest-waiting activation worker
with an attachment gate on its waiting slot; the current adapter cannot be used
unchanged. Accepted assisted waiting requests are tracked for focus loss and
local supersession, but cannot enter navigation until attachment and active
worker drain have both occurred. Enqueueing the latest same-peer request cancels
the active request locally as well as through the coordinator's cancel frame;
neither action drains it. Replacing a waiter retires its unstarted dialog before
accepting a replacement, so there is never a third live stream. Legacy requests
use that same waiting slot and do not require attachment. A late attachment
cannot revive a replaced or disconnected waiter.
Legacy editor notifications enter that same worker. All navigation and layout
commands remain owned until their actual promises settle; a timeout or receipt
cannot release a pending command. After a native offer, legacy notifications
cannot start a successor until the outstanding handoff is settled.

### Release native admission independently of remote acknowledgement

The native slot is released only after:

1. the executor has permanently disabled further initiation for the invocation;
2. no native client call remains live (through actual return or exact executor
   exit), and every potentially outstanding native effect has an established
   completion disposition; and
3. its terminal receipt is retained durably, under the original tuple, or the
   no-attachment local retirement below is durably committed.

Neither delivery of that receipt nor companion `done` is a release condition.
Receipt delivery and the companion's remaining drain belong to that peer.
Failure to store the terminal record retains the slot and reports storage
failure; it does not substitute a best-effort log.

The separation has these consequences:

| Situation after native retirement | Required behavior |
|---|---|
| `settled` or `done` was lost | Other peers may be admitted only if no Waiter or pending promotion holds admission for the original peer. Retain its replay entry. |
| The original peer still has a command pending | Its worker stays occupied. Receipt acceptance does not complete that command. |
| The window closes or the extension host restarts | A replacement peer is a new address, never the recipient of the old receipt. Native retirement already established is not undone. |
| A late callback or frame arrives | It names only its original tuple and runtime generation. It cannot mutate or initiate a successor. |
| Native work remains pending or uncertain | Retain the global native reservation, even if its companion disappeared. |

This is **not** global serialization of every workbench command and native read.
Before an offer, a cancelled activation can still be draining a command while
its executor retires without native work. Another peer can then navigate.
After an offer, effectful navigation has already settled; final public layout
revalidation is a read. For the same live peer, its worker prevents command
overlap and stale callbacks cannot start a further command.

For different peers, the argument depends on workbench commands remaining
addressed to their original window. A command may still change focus, so the
successor must use its own fresh focused-window/marker/route checks and observed
cancellation. There is no promise of an uninterrupted keyboard-focus interval
across native UI races. These checks do not observe the active public group after
permit: a late
`focusNextGroup` in a surviving window can leave the selected image strip and
marker unchanged while moving the workbench's active group elsewhere. Native
focus/Space success would not establish correct workbench-keybinding routing.
The command evidence must cover that interleaving and either exclude it with
physical evidence or supply a drain fence; fresh route checks alone do neither.
A peer-generation change alone proves neither physical
command completion nor confinement to a destroyed window. The executable model
checks the old callback's bookkeeping destination; the platform evidence task
must establish the physical boundary, including restart in a surviving window.
If that boundary fails, add a concrete command-drain fence before admitting
conflicting work; do not silently promote the model's assumption to a guarantee.

## Quiescence and restart

Every opening carries a never-reused executor identity, request identity and
original peer: its **opening key**. The companion may add a never-reused
activation identity. The opening key, and the complete tuple once assigned,
remain immutable even when a later executor performs recovery.
The companion's opening ticket is retained with that key and tuple as an
additional immutable correlation field; it does not replace any identity.
These are correlation values between cooperating local actors, not proof of
liveness, quiescence, authorization or protection against another same-user
program.

The runtime obtains process-lifetime identity and the exclusive lease itself.
PID alone, an unchecked PID/start-time pair received over the wire, a bare
zero-signal existence check, a new UUID, socket EOF and marker disappearance are
insufficient. The peer witness below binds its observations before relying on
them; none of those observations establishes native effect completion. A lifetime
probe must distinguish the exact old instance exiting from permission failure,
observation failure and PID reuse; uncertain observations refuse recovery.
A failed lease claim means the predecessor may still be alive. Do not terminate
it to make progress.

For executor predecessors, the executor-lifetime witness must evaluate
reuse of the same-boot positive-absence/different-birth observation predicate
below. The peer's socket challenge is not executor registration: host-owned
executor capture, durable binding and lease ordering remain that seam's proof
obligations. Reuse is not yet established, and a different classifier needs an
explicit evidence-backed rationale. Neither classifier proves AX quiescence.

### Durable record and ordering

The [storage contract](rejected-native-editor-storage.md) realizes the transitions
below as complete-image transactions. Its process-crash controls do not certify
power-loss ordering, the exclusive runtime lease or repair of lost records.
Routine boot rollover, including empty stores and old unacknowledged receipts,
remains a distinct required startup design; it is not ordinary user repair.

The host stores one active reservation and a bounded table of recovery entries.
Claim capacity while a reservation write is pending; persist the slot before
sending the operation's `begin`, including a same-peer waiter. The identity-only
opening precedes reservation. A **partial reservation** contains the opening
key and bound peer process evidence, with no activation identity. It can mean
begin was unsent, in flight or accepted with its reply lost. Persist the complete
tuple before committing any `attached` send. Reservation also records Active
or Waiter; tuple binding preserves that role. Only Full **Active** on disk means
attachment may have escaped. Full Waiter proves it could not, because promotion
must commit first. Merely having no recorded offer does not prove no attachment
from an Active record.
No attached bytes may enter any output buffer before that durable transition.

For each native write, persist **armed** with its kind and captured application
binding before the write can be committed to issue. Preparation and focus both
use this rule. Never clear armed merely because the client-side function
returned. Clear it only with the established completion disposition. The live
executor's synchronized proof that issue never committed is another
required disposition design: cancellation after arming must not require an
external AX completion event for a call that never escaped. That rule and its
model transition must be established in the quiescence work before use; an armed
disk record alone cannot supply the live witness after a crash. A crash
between persisting armed and issuing the call therefore refuses conservatively;
a new executor must not guess that the write had not happened.

The same missing disposition arises when Arm commits but its joined storage
result is lost: storage resolution cancels the opening and retains Armed while
issue remains withheld. A successful storage seal is not native completion;
until the synchronized never-issued disposition is established, this case also
blocks all participating sends, including legacy sends. Actionable storage
recovery must account for that cost. Uncertain completion persistence likewise
preserves Armed on no-commit or the accounted disposition on commit; cancellation
and terminal receipt obligations remain. See the storage candidate's
[resolution contract](rejected-native-editor-storage.md#resolving-an-uncertain-operation-and-its-seals).

Persist the final terminal receipt, or a justified local opening retirement,
before clearing the active reservation and releasing admission. Only receipts
are replayed, never navigation, preparation or focus. Atomic record replacement
and durable ordering are obligations of the host contract; unreadable,
missing-when-expected or inconsistent records refuse
admission rather than being reset. Deletion without a justified retirement or
acknowledgement is not recovery.
The storage layout must independently distinguish first initialization from
loss of an expected record; a single absent file cannot do so. The current
candidate has no corrupt-storage reset. The peer witness below applies only to
a valid, previously bound record. The remaining storage design must specify how
progress resumes safely after missing or damaged records, rather than merely
naming an evidence task or deleting the record.
All native references die with their native invocation and are never restored
from storage.

### Opening retirement

One shared native context owns an opening key from capacity claim through
storage, stream close and retirement, whether or not Scheme receives a callback.
The context serializes begin/attachment issue against cancellation, expiry and
close. Record commitment to send before enqueueing bytes to any transport
buffer. Cancellation permanently disables both sends; issue that won first is
already owned. A late storage completion or `accepted` callback cannot revive
the context, allocate a successor's identity or bypass that fence.

The live **no-send witness** is the synchronized observation, after disabling
initiation, that the relevant send never committed. It is not a missing callback,
socket error or absence of a tuple. No-begin implies no-attachment; an uncertain
begin may still have a no-attachment witness. Joining stream work stops local
senders and fences callbacks; it need not retract buffered begin bytes or prove
the peer has processed EOF. Those bytes can only create an unattached activation.

For local retirement, first stop initiation, close/join the stream and join every
pending capture and journal operation for that key. Inspect the final valid
record only after those joins. Never race a retirement/deletion write against an
earlier reserve or tuple-binding write. Then use the applicable evidence:

| Owned state and evidence | Disposition |
|---|---|
| No reservation was committed, with a known joined no-commit result and no begin send | Release provisional capacity only. No durable retirement record or companion receipt is invented. An ambiguous write result is not this case. |
| Live executor; reserve completes after cancellation/expiry; begin provably unsent | Commit local no-attachment retirement under the opening key. No executor restart or peer response is required. |
| Live executor; begin delivery uncertain or acceptance lost; attachment provably unsent | The same local retirement, whether or not the peer assigned an activation. Do not retry begin or fabricate that identity. |
| Live executor; tuple-binding write completes after cancellation; attachment provably unsent | Join that write and retire locally with the original key and any learned activation. Full tuple persistence alone does not defeat the live witness. |
| Successor; exact predecessor excluded, prior storage operations settled, valid partial reservation within the established boot/durability scope below | Recover locally under the old opening key. Partial state proves attachment could not have been sent; it does **not** prove begin was unsent. No peer death or acknowledgement is required. |
| Successor; valid Full Waiter, exact predecessor exclusion and settled storage within the same durability scope as Partial | Retire locally. Durable Waiter proves promotion had not committed, so attachment was impossible. Preserve the separate Active record and slot. |
| Successor; Full Active, including promotion committed before a crash and before attachment send | Use complete-tuple recovery below. The live no-send witness did not survive; absence of an offer is insufficient. |
| Live attachment may have committed | Use ordinary complete-tuple retirement and receipt replay. Close or elapsed time does not convert this into local opening retirement. |
| Pending/ambiguous storage or lifetime exclusion, invalid record, or inconsistent key/phase | Retain ownership and capacity; report the specific failure. Storage recovery owns record resolution and repair; the executor-lifetime witness owns exclusion. |

**Local no-attachment retirement** is a durable terminal disposition of the
opening key, not a `settled` wire receipt. It records that no attachment can
ever escape this owner. An optional already-learned activation stays correlated
but creates no receipt obligation. It releases only this opening's admission
ownership; retiring an unattached waiter never releases another active owner's
native slot. If begin reached the companion, its attachment gate prevents
navigation, offer, marker creation and native work. Observed cancellation or EOF
retires that unstarted activation without a receipt; a late attachment to the
closed/replaced activation is refused. Host retirement does not assert the peer
already observed EOF. A temporarily parked peer stream still counts against its
two-stream limit, so subsequent openings may refuse until that peer drains it.
There is no extra timeout that silently discards the latest healthy waiter.

Commit this disposition before releasing admission, and durably reclaim its
capacity before reuse. Storage may realize retirement and reclamation as one atomic
transaction, or retain a local-retired record followed by durable reclamation.
In the latter form it counts toward the 16-slot limit until reclaimed; the next
explicit selection's local sweep removes it without peer probes or network
replay. A crash after retirement resumes reclamation, never begin or attachment.
Failure of retirement retains active ownership; failure of reclamation retains
the occupied slot and refuses that selection. If no write ever committed, a
known joined failure permits the provisional-only disposition above.

The storage contract must enforce expected-key/expected-phase replacement,
single-writer ordering including operations interrupted by crash, durable
complete-tuple-before-attachment, and atomic capacity accounting with retirement
and reclamation. A returned or abandoned write callback cannot be the ordering
barrier. All callbacks carry the old key and runtime generation; already-fenced
callbacks may drain but cannot write after retirement or mutate a reused slot.
These are requirements for the concrete storage commit mechanism, not a claim that
atomic rename, executor exit or a storage mock establishes durability. Lost or
corrupt records cannot be interpreted as a partial reservation or an empty store.

A successor's Partial inference is scoped to the same boot and established
durable ordering. An earlier-boot record is not valid release evidence unless
the storage contract establishes complete-tuple-before-attachment across
power loss, including all required persistence barriers. Otherwise retain and
use storage/restart recovery; never read an old Partial as proof of no send.
Losing a Bind commit after attachment escaped can falsely authorize release,
so this ordering failure is a safety defect, not merely unavailable storage.

### Durable admission and promotion

Admission role and storage phase are separate fields. A capacity claim reserves
the intended Active or Waiter position before its reserve write starts; commit
publishes that role with the opening key, peer evidence and opening ticket.
There is at most one global Active position and one same-peer Waiter position,
including provisional claims and pending promotion. A Waiter holds the vacant
Active position for its own peer after the preceding Active retires; foreign
reserve-with-role claims return `busy` until promotion or durable retirement
clears that hold. This is an admission hold, not continuing native ownership by
the retired Active. Bind changes Partial to Full without changing role. No role
is reconstructed from directory order, socket state, the current peer queue or which record recovery reads first.

Promotion is one expected-key/expected-role durable transition, moving a Full
Waiter into the vacant Active position and clearing the Waiter position together.
It neither allocates a tuple nor consumes another capacity slot. The old Active
must already be durably terminal. Any same-peer receipt must be acknowledged
and durably reclaimed before promotion starts; otherwise replay it first.
Command draining may continue at that peer. Attachment can follow only after
promotion commits, with the original live cancellation/send fence checked again.
Cancellation during promotion joins its outcome: committed Active with a live
no-attachment witness still retires locally; failed promotion leaves Waiter.
An ambiguous result retains ownership and blocks conflicting admission.

Recovery joins all old journal operations before classifying **both** records.
First durably retire and durably reclaim a valid Partial or Full Waiter locally,
without network replay, regardless of whether the Active record is armed. This
transition can clear only the matching Waiter position. Then recover the Active
record by the table below. An uncertified armed Active continues to own the global slot even
after every waiter byte is reclaimed. A promotion pending at crash must resolve
before either classification: committed means Active; a known no-commit result
means Waiter. Inconsistent/multiple Active roles are storage failure.

Deletion-before-Active recovery is a fail-fast storage-sweep choice, not a
native-safety requirement: retirement alone already prevents waiter promotion.
Keeping one ordered local sweep before receipt recovery avoids continuing an
episode after known reclamation failure, at the cost of withholding the Active's
receipt even when its native completion is certified. A failed waiter deletion
therefore refuses that selection and requires later retry or the actionable
storage-repair path. The deletion guard's model control establishes this chosen
order, not that a retirement-only ordering would be unsafe.

These rules produce at most one unresolved terminal receipt per peer. A waiter
cannot manufacture a second receipt merely because it holds Full. They preserve
the mandatory live no-send disposition even for a Full Active. The valid-Waiter
inference, like Partial, requires same-boot durable ordering or separately proved
power-loss barriers: losing a promotion commit after attachment would be unsafe.

### Executable recovery decisions

On a later explicit selection, a newly claimed executor first reads the
reservation and applies this table. A surviving companion need not restart to
accept a recovered original tuple.

| Evidence | Action |
|---|---|
| Old executor still alive, or lifetime/lease observation uncertain | Refuse takeover. The live executor handles its own opening retirement or complete-tuple drain/replay; a successor cannot supply its live no-send witness. |
| Durable local-retired opening record | Reclaim its slot durably without any peer request. Never manufacture a tuple or replay it as a receipt. |
| Exact predecessor exclusion, joined storage, valid partial reservation within the established boot/durability scope | Apply local no-attachment retirement under the original opening key, then durably reclaim capacity. |
| The same evidence, valid Full Waiter | Retire/reclaim locally before recovering the Active record; never clear its admission or emit a waiter receipt. |
| Durable terminal receipt | Replay that identical receipt to its original peer. Native admission is already free; no native work is repeated. |
| Exact predecessor exit, valid Full Active unarmed reservation, no unaccounted potentially issued write | Retire the old invocation as `executor-lost`, persist the receipt under its original tuple, and release the native reservation. This includes promotion or binding committed before an unsent attachment and Absent/Absent before deferred hit publication, or Cached preparation with durably discharged focus. Preserve both cells; a stored cache tag creates no live cache. An abandoned in-process read cannot initiate further work after exit. |
| Exact predecessor exit, armed reservation, independently established effect quiescence | Persist `executor-lost` for the original tuple, then release and replay. The new executor is only the delivery/recovery actor. |
| Armed reservation with no such evidence, including an AX timeout return | Return `recovery-unavailable`, retain the reservation and old peer's outstanding handoff. No successor native work or fallback legacy send. |

The companion accepts `executor-lost` as a terminal outcome from the cooperating
runtime's recovery path, not as an assertion that it independently observed
the executor's OS state. It still drains its own commands. Recovery must echo the
old executor identity; replacing it with the new one is a foreign receipt.

The Full Active rows use the retained-opening receiver below, including the
first `executor-lost` receipt after unattached retirement. A refused reply alone
authorizes no deletion. A live owner with a synchronized no-attachment witness
must instead use local retirement; no healthy peer restart is required for
either of these no-effect cases.

**Quiescence means no possible further initiation and no unaccounted pending
effect, not merely no running client thread.** The current SDK documents
`AXUIElementSetAttributeValue` messaging failures without establishing
target-side cancellation. The public
[messaging-timeout contract](https://developer.apple.com/documentation/applicationservices/1459345-axuielementsetmessagingtimeout)
defines timeout configuration; it supplies no effect-drain barrier. The native
controls also observe focus after the setter returns. Consequently neither
function return, process exit, a successful subsequent read nor a fixed grace
period is adopted here as a general proof that a potentially issued write can
no longer land. The evidence task must determine supported result classes or a
real barrier, covering both writes and deferred work in the target application.

Graceful reload cancels the runtime and awaits native retirement before
replacing the engine. The host keeps the process's executor identity, capture
owner and monotonically increasing ordinal allocator across this replacement;
joining a runtime does not mint a successor executor or reconstruct live state
from storage. Any capture retained across reload must still pass fresh eligibility
checks before reuse. A new Modaliser process starts a new executor namespace and
an empty capture owner. Crash recovery uses the same record; no shutdown hook is
assumed to run on a crash. This candidate does not establish bounded graceful
quit when a call or effect cannot drain; forced process exit would preserve the
reservation, not complete it. A usable quit/recovery disposition is part of the
quiescence prerequisite, not permission to wait forever in the shipped UI.
OS/host restart with a corrupt or unavailable record,
executor lifetime/lease verification, actual peer-binding integration, and
recovery of an armed effect remain
explicit evidence requirements. Do not advertise automatic crash recovery for
those cases on the strength of the conditional table.

## Dialog and recovery surface

The proposed capability remains `native-image-focus-v1` under the existing
`parts` version. It indicates an implementation of this operation, not native
tree availability. This document does not add it to the shipped protocol.
An older peer uses ordinary `focus-editor` only when the executor lease and
reservation allow an editor send. An uncertain dialog delivery is never retried
as another begin or downgraded to a notification.

The candidate `focus-editor-native` method carries token, executor identity and
request identity in its begin frame on one asynchronous stream to the original
peer. Its identify/identified/begin opening belongs to that same operation,
the only multi-frame exception; legacy methods retain their one-line behavior.
Before attachment the companion may track cancellation but must not navigate
or offer native work. Persisting the tuple and admitting it precede attachment.

| Phase | Sender | Meaning |
|---|---|---|
| `identify` | Modaliser | Fresh post-capture nonce on a provisionally admitted stream; no activation or receipt obligation. |
| `identified` | Companion | Echo that nonce and this peer's address with a fresh opening ticket; await begin within the opening deadline, without entering the worker. |
| `begin` | Modaliser | Identity validated twice and replay capacity/admission role reserved durably; echo the ticket and retained-tuple snapshot, requesting tuple assignment, not navigation. |
| `accepted` | Companion | Tuple assigned and selection tracked; no navigation or target AX work. Disconnect/cancellation before attachment retires it without a native receipt. |
| `attached` | Modaliser | Complete tuple retained durably and admitted to companion navigation; no target AX work yet. |
| `offer` | Companion | Navigation settled and selector/layout validated; marker descriptor offered. Owned accessibility preparation and subsequent inspection may begin. |
| `ready` | Modaliser | Preparation/inspection completed with one native candidate; no focus setter issued. |
| `permit` | Companion | Final public revalidation passed; authorize at most one freshly validated focus attempt. |
| `cancel` | Either | Sticky stop to further initiation, with pending work retained. |
| `settled` | Modaliser | Durable terminal receipt: native invocation retired, including any preparation. Outcome is focus-observed, refusal, cancelled, expiry, native-error or executor-lost. |
| `done` | Companion | Its commands and outstanding handoff have settled and the activation is retired; no keyboard-delivery claim. |

The normal image sequence is
`identify → identified → begin → accepted → attached → offer → ready → permit → settled → done`.
Preparation is an internal native phase after offer, with no
extra permission frame. Non-image selection ends with `done` after navigation,
without an offer; the executor then persists its no-native-work terminal record
and releases admission. If that `done` is lost, disconnect or local cancellation
can still retire the unarmed executor and replay an early receipt. Pending
companion work remains peer-owned.

| Receiver/state | Input | Behavior |
|---|---|---|
| Companion on an unopened native dialog | `identify` | Claim an available stream slot and echo once; if the two slots are occupied, close only this opening without touching active/waiting work. |
| Executor awaiting identity | `identified` | Require the fresh nonce, original peer address, successful equal second capture and unexpired opening budget; only then reserve and send begin. |
| Companion identified, awaiting begin | `begin` | Accept once on this same stream before its deadline; assign the tuple under existing active/waiting rules. |
| Either side before begin | Wrong nonce/address, duplicate opening frame, begin before identified, malformed/oversize frame, or any other wrong-phase frame | Disable sends and close; log protocol refusal, join pending work and apply opening retirement. Never assign or revive an activation from the invalid frame. |
| Either side in the opening | EOF, cancellation, capture failure or opening expiry | Disable sends, close and join local work; ignore late replies. Pending writes keep their owner/capacity. Apply opening retirement only after the required joins and evidence. |
| Either live side, including before attachment | `cancel` | Cancel and drain; duplicates harmless. |
| Executor awaiting acceptance | `accepted` | Bind the tuple durably; the synchronized attachment-send fence also requires this original opening to remain admitted and uncancelled after the write. |
| Companion awaiting attachment | `attached` | Accept once only if still current and uncancelled. Attachment may precede an older command's drain; navigation starts at most once and waits for that drain. |
| Executor attached without an offer | `offer` | Prepare/inspect only if still current and uncancelled. |
| Companion offered, without ready | `ready` | Revalidate publicly; cancellation during the await prevents permit. |
| Executor ready | `permit` | Fresh native resolution and one focus attempt if still eligible. |
| Companion with a live assigned tuple, before or after offer | `settled` on that tuple's dialog, or a single-line recovery receipt | Require the complete original tuple. Under the truthful-host-outcome premise, accept a first terminal value or an identical retained value, cancel only this activation's further initiation, and drain its commands. Apply the finalization row below. The receiver does not independently validate native success, even for a live never-attached tuple. An unattached activation can instead retire on cancellation/EOF without that receipt. |
| Companion with a retained unattached-retired descriptor | First matching single-line recovery receipt | Accept only `executor-lost`, `cancelled`, `expiry` or `refusal`. Consume the descriptor, apply the finalization row below and answer `fully-retired`; do not enqueue or cancel any successor. |
| Companion accepting or finalizing a receipt | First admissible receipt, or original command settlement after receipt acceptance | While its command is pending, retain the receipt in its descriptor and answer `receipt-accepted`; acceptance never settles a command. Otherwise release only that descriptor and answer `fully-retired`. Record its immutable receipt in history only if history is empty or holds an older ticket; preserve newer history. A finalized receipt answers `fully-retired` even when newer history prevents recording. |
| Executor without an offer, or after settlement | `done` | Finish the dialog; this cannot settle a pending native call. |
| Cancelled side | Matching late `attached`, `offer`, `ready`, `permit` | Consume without starting work. |
| Previously accepted tuple | Identical terminal duplicate | Acknowledge only while the exact immutable value remains in its command-draining descriptor (`receipt-accepted`) or history (`fully-retired`). If an older accepted value was not recorded or has been evicted and its descriptor is gone, refuse the duplicate; never modify a successor. |

The first-receipt row uses the single-line recovery connection because the
original dialog stream is closed. It rejects `focus-observed` and `native-error`:
under the host's attachment fence, this retired unstarted activation cannot have
issued native work. The live-assigned row instead trusts the host to report a
truthful outcome: a fabricated success on a live never-attached tuple can enter
history. This is an explicit validation limit, not evidence of navigation or
native success. It grants no new initiation or successor authority. The closed
descriptor's first-receipt path consumes a retained descriptor;
it is distinct from acknowledging an identical terminal duplicate. A conflicting receipt, a foreign
tuple, or a tuple absent from both retained descriptors and history is refused.
The codec's typed Receipt contains no receiver authority. Resolve its entire
tuple, including the original executor and opening ticket, against this peer's
two descriptor cells and history. A live dialog also supplies its independently
bound tuple; a different dialog cannot deliver a successor's receipt. Compare
all fields of an already accepted Receipt, including outcome, before changing
any state. A conflicting or absent value changes no descriptor, command or
history. A replacement peer begins with its own empty receiver; routing an old
receipt to it or rewriting the receipt's peer field cannot transfer admission.

The opening-specific close rules precede the general cancel/drain rules.
There is at most one identify, identified, begin, attachment, offer, ready,
permit and focus attempt per stream.
Other wrong-phase or duplicate action-bearing frames cancel/drain the live
dialog; late-frame and terminal-idempotence rules take precedence.
A conflicting terminal receipt is refused. Cancellation before acceptance
closes the connection; a tuple learned later may only drain or retire its old
opening. It never authorizes attachment or revives selection.

Frames are newline-delimited JSON, capped at 64 KiB of UTF-8 **bytes before
decoding**. Reject oversize/malformed frames and bound queued delivery with
backpressure; no unbounded callback queue. The legacy 5 s idle timeout applies
only to legacy connections and incomplete initial frames. A completed identify
starts the companion's separate opening deadline below; it does not leave an
untimed identified stream. Accepted navigation
may outlast it. Phase cancellation/expiry cannot time out a pending promise
into settlement.

The [fixed format's receipt projection](rejected-native-editor-storage.md#effects-retirement-and-receipts)
is the shared terminal value within `settled` and the recovery method below.
It fixes byte/identity domains, exact members and semantic receipt equality;
neither envelope may add native evidence supplied by the peer. Other phases
use the same identity and ticket domains. This is an unadopted candidate
serialization, not a change to the shipped legacy protocol.

The single-line recovery candidate `focus-editor-native-settled` carries only
the original tuple (including its opening ticket) and immutable terminal receipt. It cannot enqueue, navigate,
create a marker or grant a permit. Its closed replies echo the tuple:
`receipt-accepted` (local draining incomplete), `fully-retired`, or `refused`
(mismatched or evicted state). `recovery-unavailable` is a **local runtime
outcome**, never a companion claim that the executor is quiet.

Retain at most 16 recovery slots in total, including reservations in progress,
the active reservation, unattached waiters, local-retired records awaiting durable
reclamation and terminal receipts. Claim capacity before starting its write and
persist it before begin. Each peer has
at most one active dialog, one accepted unattached waiting dialog and one most
recent retired receipt. Unattached-retired descriptors share the two bounded
dialog cells with active/waiting descriptors, rather than adding an unbounded
history. Every accepted dialog, including the waiter, consumes
reserved recovery capacity. A provably never-attached waiter's capacity follows
local opening retirement; attachment-possible work follows terminal receipt
acknowledgement rules. If replacing a waiter cannot reclaim its
slot, refuse another acceptance instead of accumulating streams or records.
On an eligible explicit selection, first perform the bounded local terminal
sweep below, then replay any remaining terminal entry for the selected original
peer, then test capacity before opening. Busy/admission checks still prevent
unrelated network sends. Replay never targets entries for unrelated peers.
An unresolved terminal entry must be replayed before admitting another active
invocation for that peer. Capacity still full then refuses a new peer locally;
it never evicts an unresolved entry or sends an unrecorded activation.
The model uses a smaller capacity to exercise that refusal.

Try terminal delivery at most three times per explicit recovery episode, each
with a 200 ms transport budget. No autonomous retry loop follows. A later
explicit selection for the original peer replays first; `receipt-accepted`
permits dropping the local replay entry because the companion now owns the
drain. The selection may wait only in that peer's bounded queue, with sticky
focus-loss tracking. Receipt acceptance does not promise prompt navigation.

A lost acceptance reply leaves the receipt retained; replay is idempotent.
After `fully-retired`, or the bound positive evidence below that the **old peer
process** has ended, its terminal entry can also be removed. Socket failure
alone is not that evidence. Other peers can trigger the local terminal sweep,
but neither wait for network replay nor trigger retries for unrelated entries.
A positively obsolete peer cannot receive work under its old never-reused
socket identity. Eviction follows the retention rules below; an old replay
after permitted eviction is refused and cannot cancel a new transaction.
Neither side needs unbounded history.

### Bounded receiver retention and eviction

The companion has two descriptor cells shared by accepted active/waiting work
and **unattached-retired descriptors**, plus one most recent retired-receipt
cell. A descriptor contains the exact original tuple, opening ticket, attachment
state and any accepted receipt needed while commands drain. EOF/cancel of an
unattached activation retires its worker entry and closes the stream, but leaves
its descriptor in that same cell. Reuse the stream slot only after close has
joined. The retained descriptor owns no command, native handoff, timer or
subscription. Receipt history is not a live stream. Openings and active
dialogs still share the independent two-stream bound.

The first admissible receipt for an unattached-retired descriptor
is accepted without restarting the peer. Release its descriptor, retain the
receipt under the history ordering below, and answer `fully-retired`; an identical
retry repeats that answer while that exact value remains retained. A different
receipt for the same retained tuple is refused. For attached work with a command
pending, retain its descriptor and answer `receipt-accepted`; finish that command
under its original owner before releasing the descriptor. Acceptance never
finishes a promise. Every finalization, including a first unattached receipt and
a late old command drain, may populate history only when no newer ticket occupies
it. Arrival/completion order must not overwrite a newer receipt. Acceptance can
therefore consume an older descriptor while preserving newer history. Once the
older tuple is absent from both places, another old duplicate is refused; it
cannot recreate an obligation or affect a successor. This retention rule does
not allow a locally retired host opening to manufacture a receipt. The host's
acknowledgement/deletion ordering below remains necessary to ensure an honestly
unacknowledged receipt always has a recipient.

Retention cannot depend on age, stream closure or arbitrary cache eviction.
Each later begin carries **retains**, a complete snapshot of this peer's Full,
armed and terminal-receipt tuples still present in the host's valid store,
excluding this opening. Include original tickets and identities, even for
cancelled records or an acknowledged receipt whose deletion has not committed.
There are at most two such tuples; duplicate, foreign, unknown or malformed
entries refuse the begin. Partial and durably local-retired records need no
retained receiver: neither can require a receipt after recovery.

The host serializes snapshot creation with journal transitions and send fencing.
Before another same-peer begin is issued, an older opening must have completed
Full binding, or have permanently disabled attachment and joined its writes for
local retirement. No still-live acceptance/Bind may later add a tuple omitted
from a newer snapshot. A Full waiter being replaced is locally retired and its
capacity reclaimed before the replacement opens. After a crash, classify and
recover old records before creating a new snapshot. Valid stores and the
exclusive runtime are premises; a damaged store may not claim an empty snapshot.

On accepting a begin, preserve every named descriptor/history entry's identity
and accepted receipt, while cancelling all older descriptors' further initiation.
Retained unstarted descriptors become unattached-retired and cannot attach later.
An attached older descriptor keeps any original pending command until settlement;
retention never makes it current again. Unnamed
unattached or unattached-retired descriptors may be closed and evicted as part
of ordinary latest-waiter replacement; an unnamed terminal-history entry may be
evicted too. An attached or command-draining descriptor is never evictable by
this rule. If the remaining cells cannot accommodate the new activation, refuse
it without affecting existing owners. Validate the complete frame before making
any eviction. Native ownership is not inferred from a retained-tuple list.

To reject stale snapshots, the companion assigns a strictly increasing,
never-reused **opening ticket** in each identified response, tied to that
stream. Begin echoes it; only a ticket newer than the last accepted begin may
change retention or assign a tuple. An older buffered begin is refused even if
its host has already reclaimed its local slot. Duplicate begin remains a phase
error. Tickets order openings within the never-reused peer lifetime, including
across executor replacement; they are not executor identities or liveness
evidence. Counter exhaustion refuses new openings without wrapping. No clock or
cross-peer order is inferred.

The discharge argument is conditional but bounded. While a Full Active receipt
could still be needed, every later waiter snapshot retains it. Waiter retirement
creates no receipt, and promotion/new same-peer admission waits for the prior
receipt's acknowledgement and durable deletion. Thus a different legitimate
receipt can replace history only after the prior host obligation has ended.
If the acknowledgement was lost, no such promotion/new begin can occur; replay
still finds the exact descriptor or identical receipt. Delayed older begins
cannot undo this ordering. Once the host has durably reclaimed a record, a stale
duplicate may be refused after eviction and cannot recreate an obligation.
Local no-attachment retirement still needs no remote acknowledgement: a later
begin simply omits that tuple, allowing its inert descriptor to be reclaimed.
This guarantees a recovery route under successful communication and storage,
not progress during continued loss or an uncertified native effect.

### Peer lifetime binding and terminal reclamation

A peer's never-reused socket address continues to route its receipts. Bind
additional **peer process evidence** before sending an activation request:
the local boot identity, the connected server's kernel audit token and its
kernel-reported process birth stamp. The binding is owned by the native runtime
and retained with every reserved slot; no PID, birth stamp or retirement claim
supplied by a companion is trusted as that observation.

The candidate dialog begins with an identity-only challenge. Capture the kernel
identity first, then generate a fresh nonce and open `focus-editor-native` in
its `identify` phase. The companion
echoes that nonce and its own socket address plus a fresh opening ticket in
`identified`, without assigning
an activation, entering the worker, navigating or creating a marker. Capture
the kernel identity again and require both captures to agree and the returned
address to equal the original row's peer. Each capture requires successful
process metadata and audit-token validation; failed captures close the stream.
Only then reserve durable capacity with that binding and send the operation's
`begin` frame on the same stream. Reserve still precedes begin.
The executor starts a 200 ms monotonic opening budget before the first capture;
it must validate the reply, finish reservation and send begin before expiry.
The companion independently starts a 200 ms deadline when it receives a complete
identify and requires a complete begin before expiry. Neither timer resets on
bytes or duplicate frames. These bound initiation and parked-stream ownership,
not a blocked kernel or storage call; expiry prevents a later begin and joins
any local pending work. Log identity mismatch, protocol refusal, transport loss,
capture unavailability, cancellation, expiry or storage failure distinctly.
No new refusal frame or receipt is introduced for an unstarted opening.

On each side, native openings, active dialogs and accepted unattached waiters
share a total limit of two live streams; opening-to-accepted transfers the same
slot. A retired receipt is history, not a live stream. With active and waiter
both present, the coordinator must retire/join the old unstarted waiter before
opening its replacement. The companion refuses an excess identify without
cancelling either existing dialog. Identifying alone never enqueues, supersedes
or navigates. Admission prevents a busy unrelated selection from opening.
Run the local terminal sweep, selected-peer replay and capacity preflight before
opening; hold provisional admission while identifying. Cancellation closes the
opening without begin. Crash/EOF after identified and before begin creates no
companion activation. If reservation already persisted, retain it; closing the
opening never silently deletes a durable obligation. Apply
[opening retirement](#opening-retirement) after joining local work: begin may
have reached the companion even when no acceptance arrived. A valid partial
record permits local recovery only after predecessor exclusion and storage
settlement; Full Waiter follows the same local route, while Full Active requires
the separate receipt-recovery table.
No native work is possible before the durable reservation and later offer.

The concrete candidate uses `LOCAL_PEERTOKEN`, `PROC_PIDTBSDINFO` and
successful `proc_pidpath_audittoken` validation at capture. The challenge is
necessary because the socket token lookup consults the socket's last PID; a
late lookup alone must not bind buffered old bytes to a reused PID. The
cooperating companion must own its listener/accepted sockets in its extension
host and never transfer them to another process. This is a compatibility
condition to check in the actual runtime, not authentication against arbitrary
same-user programs.

In the inspected XNU, an accepted socket inherits the listener's last-owner
PID at creation; ownership updates apply to the socket used by that process.
Thus capture before the challenge can observe the listener owner without
waiting for a server response, under the no-transfer condition. See the
[source basis](custom-native-peer-retirement.md#source-basis-and-rejected-shortcut).

On each later explicit selection, inspect the valid bounded store locally
before deciding capacity. Local-retired openings are eligible for durable
reclamation without a peer observation. For every terminal **receipt** entry
still unacknowledged,
the host checks its recorded positive PID and birth stamp in the **same boot**:

| Observation for that recorded process | Reclamation evidence |
|---|---|
| A complete successful process-info read reports a different birth stamp at the recorded PID | The old process ended; the PID now denotes a different birth. |
| The kernel's zero-signal check of that positive PID returns `ESRCH` | The PID is absent, so the previously bound process has ended. No signal is delivered. |
| Matching birth metadata and a successful zero-signal check | Retain. A matching stamp is not assumed globally unique. |
| Permission failure, incomplete metadata or another observation error, without either positive result above | Unknown; retain. |
| Missing/invalid binding, unavailable boot identity or a different boot | Defer to storage/restart recovery; do not reinterpret the old PID in this boot. |

Birth metadata is captured kernel state, not an executable name or a timestamp
received over the wire. The design needs the implication “different birth means
the old process ended”; it does not require equal birth stamps to prove identity.
An indistinguishable successor therefore retains conservatively. An exec in the
same process can retain too: the kernel's exec branch preserves the start stamp.
With the probe's process-info argument zero, zombies yield no birth metadata;
a successful zero-signal check then classifies them as unknown, not matching
birth. They remain until reaped. Timely reclamation therefore depends on the
launcher reaping exited hosts, which the actual-runtime experiment must observe
rather than assume.
A socket unlink,
EOF, connection refusal, a new peer address, a marker change or a lost receipt
acknowledgement supplies no retirement evidence.

Do not use an `ESRCH` from the audit-token **path** query as the exit result:
the inspected kernel also returns it for executable-vnode/path failures. That
query is used only for positive validation while binding. In contrast, the
inspected positive-PID zero-signal path distinguishes absence from denied access
and does not perform signal delivery. Unsupported platform behavior makes the
witness unavailable.

Collect eligible deletions from at most 16 slots, with at most one process-info
read and one zero-signal check per unacknowledged terminal entry. No network
request, process termination, directory-wide search or autonomous retry occurs.
Known receipt acceptance remains an independent deletion reason. Revalidate
entry identities under the journal's serialized mutation contract and persist
every nonempty deletion batch on that selection, even when capacity was not
full, before replay or reusing capacity. An empty batch requires no deletion
write. A failed write retains the original entries and refuses that selection
with storage failure even if spare capacity existed; a partial/failed observation
never
becomes “the whole store is full of live peers.” This bounds initiated work, not
kernel-call or disk latency.

Only durably terminal entries can enter this sweep. Local opening retirement
and peer-receipt reclamation carry their different evidence above. Peer death
never retires an active reservation, an armed write or a possible native effect. It never
settles an old workbench command. After deletion, a late frame still names its
original never-reused peer/tuple; no receipt is delivered to the replacement.
The exact storage transaction and initialization rules remain the separate
storage-recovery prerequisite.

If capacity is still exhausted after that pass, refuse locally and identify
whether retained entries await acknowledgements, belong to a not-proven-ended
process, or have unavailable observations. Same-process peer renewal with lost
acknowledgements can require the old extension host to exit; offer the existing
user-controlled VSCode restart as that recovery step, never restart or signal
it automatically. A later explicit selection repeats the local sweep. Storage
failure instead reports the separate storage-recovery requirement. No permanent
silent disabling of selection is accepted by this candidate.

The [headless controls](custom-native-peer-retirement.md) establish
the process/socket seam in one boot, including 24 successive exited processes.
They do not drive an actual extension-host reload or establish that the proposed
identity exchange is wired into the real dialog. The actual-runtime experiment
must check that binding and a
surviving-window host reload, including listener ownership and no descriptor
transfer. Neither observation
certifies physical command drain or native quiescence.

## Accessibility preparation and target binding

### Application capture and equality

Retain the current supported Code application from the host's
running-application metadata when the admitted selection begins. This does not send an AX request
to Code and is not a caller-supplied PID. Native window/marker queries belong
after the offer. Before preparing, require Modaliser's existing accessibility
trust, a frontmost application satisfying the live equality rule below, and an
uncancelled invocation. The companion tracks its window's focus loss from
enqueue; native window correspondence must still be established by the marker.
Failure refuses without writing. Do not activate,
raise, click, grant permissions, change settings or use another visible Code
process to make these checks pass.

Live equality uses the retained `NSRunningApplication` and a freshly observed
frontmost application: `isEqual` must hold, both must remain supported and not
terminated, and their positive captured/current PIDs must agree. A PID match,
matching bundle or launch date, pointer equality or object hash alone is
insufficient. Apple explicitly recommends application-object equality over
[PID comparison](https://developer.apple.com/documentation/appkit/nsrunningapplication/processidentifier).
This is an observation, not atomicity with the OS: AppKit's changing properties
follow its [main-run-loop policy](https://developer.apple.com/documentation/appkit/nsrunningapplication).
The runtime must allow those observations to refresh, retain cancellation
across awaits and repeat the existing eligibility checks before effects.

The native owner allocates an **application binding** for that retained capture:
the original executor identity, a strictly increasing never-reused capture
ordinal and its captured PID. An equivalent live observation with the same PID
can reuse the binding while its retained entry survives. A different application,
changed PID, termination, unsupported application, unavailable observation or
explicit invalidation ends that entry; a later capture takes a fresh ordinal
even if the physical application happens to be the same. When allocating a new
capture would exceed the ordinal domain, clear the last capture and its cache
reuse, refuse the capture, and retain the exhausted allocator without wrapping
or resetting it. Existing invocation bindings and stored obligations remain.
An equal eligible entry may still be reused without allocating an ordinal.
Executor identity and this allocator have process lifetime, independently of
Scheme engine replacement; the host retains the capture owner across reload.
A successor process has a new executor namespace and starts without
any live application entry. No serialized value can load one.

Keep at most one last capture entry, alongside the references still owned by
an active native invocation. Invalidating that entry also invalidates reuse of
any preparation success associated with it; it neither changes an invocation's
immutable binding nor clears a pending effect or its stored cell. A current
invocation which loses its captured eligibility cancels rather than rebinding
to the new application. The binding itself does not mean preparation succeeded.
Cache reuse is keyed by the complete application binding (executor, ordinal,
PID), not by the retained object or PID alone, and requires the capture entry
still to be valid. Recapture under a fresh ordinal therefore cannot hit an old
preparation success even when object equality holds. Cache establishment and
persistence must meet the separate preparation contract.

The [binding encoding](rejected-native-editor-storage.md#application-bindings)
stores only this host-owned correlation. It carries no audit token, birth stamp,
kernel process identity, retained object or native witness. Reading a binding
cannot prove a process is live/dead, reconstitute a preparation cache, or turn the
stored PID into target authority. The PID's stored copy serves only the partial
cross-record consistency check: it catches differing PIDs under one ordinal,
but not ordinal reuse at the same PID. Live equality uses the retained observation
instead. Native recovery must retain uncertain effects
until its own reviewed certificate exists; it must not substitute this binding
for a missing platform witness. If that witness needs more durable data, revise
the format explicitly. Peer socket process evidence keeps its separate capture
and retirement contract.

### Preparation and route checks

The marker may be invisible until Electron accessibility is enabled. Therefore
cold preparation deliberately precedes proof of the peer/window marker. It may
enable accessibility in the captured frontmost Code application even if the
subsequent marker match refuses. This limited process-wide effect is explicit;
it supplies no peer correspondence.

The in-process native worker may attempt `AXManualAccessibility = true` once
per invocation when no successful preparation is cached for the complete binding
and its still-valid capture. A hit skips that write; a miss takes the owned,
journalled preparation path before marker inspection. Consume a cold marker
verdict only after a positive preparation result, independent completion and
known committed Accounted publication while still live. An error result is
accounted and retires as native-error without marker inspection. Waiting for
Accounted publication spends the same initiation budget; expiry or other fencing
prevents inspection even if publication later succeeds. Charge all work to the
native budget and retain issued work across cancellation, socket loss and expiry.
Preparation is not initially triggered by marker absence. A failed hit has the
later-selection escape below, without retrying this invocation or guessing a target.

The single last-prepared-application entry is seeded only after this invocation
actually issued preparation, obtained a positive result, established independent
native completion, and received known committed Accounted publication while
still uncancelled and capture-eligible. Accounted after error, NotIssued, Cached,
call return alone, or a resolution seal cannot seed it. Cancellation before this
publication permanently blocks the invocation from seeding, even if late work
succeeds and must be accounted. Seeding eligibility is distinct from invalidation
of an entry established earlier. This is a conservative lifecycle policy, not a
claim that cancellation makes successful preparation unsafe to reuse. It keeps
one establishment point on uninterrupted known publication, so recovery never
needs to establish a new entry from retained results. The rejected alternative
would seed after a committed accounting retry or resolved-new image using the
same positive result, certificate and valid capture; those predicates supply no
identified native hazard. The chosen simplicity costs a cold preparation on the
next selection after either storage-caused fence, even when Accounted is now
known. The interrupted-workload table prices this separately from user cancellation.

| Event | Established entry | Current invocation |
|---|---|---|
| Same-peer reselection, focus-loss cancellation, expiry, socket loss or ordinary refusal | Retain while the complete capture remains valid, except the hit/marker rule below | Sticky fence bars further initiation; retain and account possible effects |
| Known no-commit or uncertain storage, including receipt/reclamation | Retain established reuse; a fenced cold invocation never seeds, including committed accounting retry or resolution to Accounted | Fence initiation, join/resolve ownership, retain exact images and any historical focus observation |
| Changed application, unavailable/unsupported/terminated capture, recapture or exhausted new ordinal | Invalidate; alternating applications displace each other in the single entry | Preserve the original invocation binding/effect debt; never retarget it |
| Disposal, including joined engine replacement | Clear reuse; a process-owned capture allocator may survive engine replacement without its cache | Stop admission and initiation, join owned work; a successor process starts cold |
| Terminal marker-absence refusal after a hit | Invalidate even when application/capture is unchanged | Refuse and fence this attempt; the next explicit selection is eligible for cold preparation |
| Marker absence after successful cold preparation, or another route mismatch | Retain the established entry unless a separate invalidation event occurs | Refuse and fence without another setter |

Refusal is the result of unavailable or mismatching evidence; cancellation is
revocation of further initiation, for example on supersession or focus loss.
Both close the same sticky initiation fence. That flag alone does not select
the terminal outcome or clear established preparation. Once positive focus has
been observed, the historical-result rule below takes precedence over subsequent
stop reasons.

Apply the stale-hit rule when bounded observation ends in a marker-absence
refusal; an intermediate missing-marker poll can still continue within the
existing observation budget. The rule deliberately pays a later cold write even when a missing
marker was caused by hidden status UI or another availability problem rather
than loss of preparation. It avoids a modeled repeated-hit refusal loop without
pretending that capture validity observes the target's accessibility setting.
A successful cold attempt can establish reuse despite a missing marker; if the
next hit also sees marker absence, that hit invalidates it. No internal retry,
fallback target or guarantee of eventual marker visibility follows. Native
frequency, target persistence and actual retry success remain runtime evidence.

Never write false on cancellation, disposal or normal completion. Preparation
persists in the target and other accessibility clients may depend on it. A
preparation error does not request extra Code accessibility permission. Runtime
acceptance must measure stable, alternating, interrupted and cold-tree behavior;
the [policy comparison](#alternatives-considered) prices modeled requests and
commits separately.

On a hit after offer, retain the invocation's choice in live memory and leave
the durable record Full Absent/Absent during inspection and ready. At focus Arm,
publish Cached preparation and Armed focus atomically under the same binding.
If the invocation stops first, its terminal publication records Cached/Absent
with NoNativeWork. Recheck eligibility and cancellation before Arm and again
before native issue. A chosen hit cannot revert to cold preparation in that
invocation, even though its stored preparation remains Absent until publication.
Cached is historical skipped-write provenance, never a completed preparation
or a way to seed another cache.

On uncertainty, preserve the exact durable outcome and fence continuation.
Resolution can account independently certified work and publish retirement; it
cannot restore native initiation or seed from the cancelled preparation.
The [storage transitions](rejected-native-editor-storage.md#cached-preparation-transitions)
specify both old/new images, no-focus refusal, durable reclamation and successor
handling. Existing admission still prevents cache use from overtaking any prior
unretired native work.

A positive focus observation obtained after Accounted focus is historical
evidence retained by the original owner. Later cancellation or receipt storage
failure must not turn it into cancelled/refusal/expiry, or fabricate an observation
that never occurred. After known no-commit or resolution to the old pre-receipt
image, a new guarded terminal publication retains focus-observed. An existing
Receipt is immutable. A successor cannot recover the live observation from
Accounted focus: without a committed receipt it reports executor-lost after
quiescence; with a receipt it replays the recorded result unchanged. None of
these outcomes permits another native effect or proves current keyboard focus.

This rule covers observation obtained before the initiation fence closes.
**Pending confirmation and stop-then-late-observation classification remain an
explicit native/runtime prerequisite** for custom-native-effect-quiescence-k62
and custom-native-transaction-overlay-k57: they must decide which already-started
confirmation may finish, when retirement may publish while confirmation is
pending, and whether a late positive result selects focus-observed, cancelled or
expiry. The cache model cannot choose that result. Cancellation still retains
and accounts all issued effects, cannot initiate a new confirmation call, and
cannot change a committed Receipt. This unresolved ordering is not an accepted
loss of an observation and must be settled before runtime adoption.

After navigation and group-focus settlement, the companion validates window
focus, active public group, saved slot/name and image kind. It reads the fixed
public layout command and rechecks the same group references and selectors
after the await. It then creates one transient status item with a never-reused
opaque identifier and accessible text “Focusing editor”, with no command,
token, path or identity in user-visible text. Hidden status UI is not revealed.
Late creation intentionally charges rendering latency to the observation budget.

The offer contains the marker identifier, current layout tree, fresh group
columns, ordered names/selected slot for every group and the selected group's
saved slot/name/image classification. Columns do not replace group identity.
Preflight encoded size; an oversized valid layout refuses assistance before
sending an offer, never by truncating its evidence. Full-name comparison is an
intentional conservative refusal on changes to non-target groups too.

Require exactly one matching marker in the captured application's currently
focused window. A partial traversal cannot establish uniqueness. The
[marker](custom-peer-native-window.md),
[public-layout correspondence](custom-image-group-association.md)
and [native link](custom-image-native-association.md) are checked
framework compatibility conditions, not a general VSCode API guarantee.

Match native branch orientation, child order/dimensions, unambiguous current
columns and the target strip's names/selection. Follow its current placeholder
link to exactly one image web area in the same window. Missing or ambiguous
evidence, stale labels, incomplete traversal, auxiliary/global-layout mismatch,
unsupported rendering or hidden content refuses. Titles, geometry, frozen
columns and another visible image never fill a gap.

On ready, the companion rereads public layout and rechecks all offered fields,
selector, focus and cancellation after the await. Immediately before focus,
the native worker resolves the complete current route again and compares its
content identity to ready. Replacement invalidates the attempt, including a
same-name replacement that a future explicit selection could legitimately use.

The final resolve/compare/focus sequence is one native operation, with no
intervening Scheme callback or asynchronous continuation. Each native call still
has a real pending interval; this is not atomicity with the OS or VSCode UI.
Commit a single `AXFocused` write only if the final identity and cancellation
checks pass. Confirmation resolves that same route and observes focus; no
confirmation failure issues a corrective setter. Setter success alone remains
distinct from focus observation and actual trusted-key delivery.

## Outward contracts and callback lifetime

Following [host-installed outward reach](../adr/0023-native-reach-is-host-installed.md),
the portable Scheme module has one `current-vscode-editor-runtime` dependency,
defaulting to `#f`. The host installs a runtime with the following closed
contracts. Tests replace that same dependency with inert adapters; the module
has no native import and an unbootstrapped engine cannot open a dialog, write
a record or touch accessibility. Existing query/notification seams stay intact.

| Contract | Responsibility and result |
|---|---|
| `vscode-editor-lifetime-native` | Claim exclusive runtime lifetime; bind the connected peer's process evidence; read/reserve-with-role/bind/promote/arm/retire and sweep terminal slots in the bounded record; freeze retained-tuple snapshots; return correlated storage/lifetime outcomes. No arbitrary file or PID operations exposed to ordinary callers. |
| `vscode-editor-dialog-native` | Open to the supplied original peer; send/receive closed dialog or recovery frames asynchronously; bounded byte framing/backpressure, explicit EOF/error/cancel, and a joined close. Returns an opaque dialog handle. |
| `vscode-image-focus-native` | Create an invocation-bound context; prepare, inspect, resolve/compare/focus, confirm, cancel and join through a closed operation set. Returns values/candidate identities and call-returned/quiescence outcomes, never reusable AX handles or caller-selected rectangles. |

These are facets of one invocation-bound native runtime, not independent
adapters communicating through Scheme. A shared native context binds the
opening key, any subsequently assigned tuple, cancellation cell, journal and
stream EOF hook. The dialog's EOF handler updates that cell directly. The focus
operation performs durable
arming on the native worker before its final resolve/issue fence; it does not
ask Scheme to perform blocking storage under the evaluation lock. Native storage
failure prevents issue, and cancellation while arming is observed at the fence.

Begin and attachment use that same native context's cancellation/send fence;
Scheme's delayed reentry cannot schedule an unguarded write or socket send.
Scheme's substituted runtime tests policy only. Separate Swift tests of this
same shared context inject both identity captures on the dialog-owned descriptor,
inert stream EOF, blocked journal completion and
blocked AX calls to verify direct cancellation and durable-arm-before-issue,
including delayed Scheme reentry. These concrete cross-facet orderings are not
proved by a Scheme fake or an ownership abstraction. Host registration tests
must also exercise setting the Scheme dependency to `#f` while the runtime is draining.

The coordinator owns phase transitions, latest waiting selection, replay policy,
deadlines and user-visible outcomes. Swift owns stream I/O, byte limits,
application/element references, synchronized cancellation/issue fencing,
actual pending native calls, lifetime observation and durable record mechanics,
including atomic admission enforcement before identity contact. Scheme decides
admission policy over those native outcomes.
The native contracts reject operations for another runtime or tuple; Scheme
cannot turn a late callback into a fresh native invocation.

Asynchronous work returns control to Scheme immediately. Callbacks carry the
runtime generation, dialog/invocation identity and event sequence; they reenter
on the main queue through `withEvalLockNonBlocking`. Reentry delays do not
release work. Drain callbacks may update only their old owner or tombstone,
then discard data; they cannot reopen a dialog or continue navigation.
One terminal callback per joined operation is guaranteed. Callback delivery
failure retains native retirement/storage obligations independently of the
Scheme continuation.

Cancellation from EOF, native focus observation or shutdown reaches a
synchronized native cancellation cell directly, without first waiting for
Scheme callback reentry. The native worker checks it between calls and at the
final issue fence. That fence linearizes cancellation against commitment to
issue a call: if cancellation wins, no call starts; if issue wins, the call is
already owned and must drain even when cancellation arrives immediately after.
Do not hold the Scheme evaluation lock while an OS call blocks.

Arming precedes final route resolution; it grants no permission itself.
The final issue fence checks the current tuple, cancellation, budget, route and
single-attempt state without yielding. No asynchronous work is scheduled between
that decision and its native call. Record call ownership before committing
issue, including that short interval. A cancel API only stops further initiation;
a separate join supplies actual retirement. A function returning an AX error
may supply `call-returned` while effect quiescence remains unknown.

The existing shell callback pattern supplies the reentry convention, not a
native executor: terminating a shell does not join independent descendants.
The existing general AX handle/click procedures also do not satisfy this
route-bound operation. The runtime adapter is new design work at a fixed seam,
not a composition of arbitrary native-element dispatch.

## Time and cancellation

Keep navigation and its 100 ms **post-settlement API-progress window** separate
from native readiness. For the first experiment, native preparation, inspection,
final resolution and confirmation share a 1,000 ms monotonic initiation budget
and at most eight complete route observations. Preparation has at most one
write attempt; focus has at most one. Per-traversal node/depth/attribute limits
and deadline checks before every next call bound initiation. A limit means
incomplete evidence, not a partial match.

The companion starts its permit budget at offer construction; Modaliser starts
its budget at offer receipt, including preparation. Each uses its own clock.
Equal initial budgets intentionally shorten useful executor time: transport
and final public revalidation consume the companion's interval too. They are
conservative trial bounds, not measured latency or a composable success
guarantee. Practical margins must include preparation, rendering, transport,
public revalidation, final resolution and confirmation; no finite margin bounds
a stalled OS or workbench call.

Observation attempts yield with a scheduled wait of at most 25 ms, shortened
by events and remaining budget. Time passing is never evidence of readiness.
Companion expiry sends cancel and refuses a later permit. Executor expiry stops
initiation, including idle permit wait, and retires once all owned
work and possible effects are settled. Use expiry unless positive focus was
already observed before the fence; retain that historical result under the rule
above. Stop with confirmation pending remains subject to the explicit k62/k57
classification prerequisite, rather than an inferred expiry outcome. A pending
call or armed uncertainty
cannot be detached by a timer. No fixed grace period force-releases ownership.

Disposal stops admission and cancels active/waiting requests, removes local
markers/subscriptions and retains joins/recovery records. Marker removal is not
a synchronous revocation primitive. A permit already delivered can race a
remote cancellation; the executor promises no further initiation after its own
issue fence observes cancellation, not instantaneous cross-process revocation.
Already-issued effects cannot be retracted.

Refusal leaves the selected tab in place and logs its specific cause. No
fallback click, repeat setter or generic native operation follows. This is not
a custom-editor acceptance waiver.

## Validation and adoption boundary

The [typed receipt/receiver experiment](custom-native-storage-encoding.md#companion-receiver-model)
decodes the complete closed value without host state, then exercises the receiver
table using two descriptor cells, one history cell and a separately pending
command. It checks all outcome domains, complete-tuple mismatches, retained
duplicates/conflicts, first unattached recovery, bounded retention/refusal and
successor isolation. Six orderings of receipt, command settlement and waiter
begin supply concrete owner traces. Assigned tickets, complete truthful snapshots
and joined stream closes are inputs, not actual runtime checks. The admission
abstraction separately contests both late command drain and first old receipt
against newer history. Neither representation supplies a native certificate,
stream/callback fence or full storage/worker composition.

The encoding experiment tests canonical application bindings and a bounded
capture state machine over abstract application-equality observations. It covers
equivalent wrappers, a different instance at the same PID, PID changes,
invalidation, ordinal exhaustion and a freshly constructed successor owner.
Process-owned allocator lifetime across Scheme engine replacement is a premise.
The frozen model varies only fresh-observation flags; retained-side support and
termination changes are unmodeled. It neither executes
AppKit nor proves metadata freshness, actual application equality or native
completion. Runtime acceptance must exercise those comparisons in the intended
Modaliser actor, including termination/PID-change observations and loss of the
retained entry, and verify host ownership of the namespace/allocator across
engine replacement; no test on serialized bytes earns live cache authority.
The [cache traces](custom-native-storage-encoding.md#cache-transition-model)
separate success from call return and certified accounting, check deferred
Cached publication, and preserve historical focus results through receipt failure.
They exercise target preparation loss, later-selection cold eligibility,
established reuse across cancellation/storage failure, separate commit/request
counts, and armed focus in successor recovery. Isolated controls defeat stored
label reconstruction at original-executor authorization and retained-capture
presence independently of cancellation. They supply no native certificate,
deployed writer/lease, full receiver or automatic-overlay evidence; those
obligations remain. Actual runtime checks must also cover repeated stable,
alternating, invalidated and interrupted captures, never restoring reuse from
stored tags or treating simulator write counts as native measurements.

The [ownership checks](../specs/models/README.md) comprise the existing per-peer worker
model and an extended lifecycle abstraction with two peers and bounded peer
generations, separate peer exit and unavailable lifetime observations, executor
crash/relaunch, durable reservations, independently pending effects, receipt
capacity, preparation, expiry and explicit recovery. Their deterministic traces
and mutation controls contest release on done, release on death/timeout,
unrelated cancellation, stale identities, pending preparation and missing receipt
delivery. Address replacement alone no longer enables receipt reclamation;
explicit requests sweep terminal entries before capacity testing. A deterministic
trace exercises 20 replacements with every receipt acknowledgement omitted.

The lifecycle model's `nativeCompleted` and `certifyQuiescence` are conditional
environment facts. It can expose the unsafe consequence of clearing uncertainty
on death; it cannot implement an OS witness, truthful disk durability,
process-identity checks or workbench command confinement. Peer-exit truth is
also an external assumption: failed observations retain even an actually ended
peer's entry. Its callback
destination check does not prove that an old command has no physical effect in
a replacement peer's surviving window. The identity-only opening, same-peer
attachment gate, replay capacity reservation for its waiter and
admission-to-worker composition are excluded from those two models. Verify those at
the companion/runtime seam with deferred active commands, repeated replacement,
focus loss before attachment, disconnect, late attachment and a full replay
table. Neither model supplies complete wire
phases, framing, route completeness, elapsed-time accuracy or keyboard effects.
Sampled green results are not exhaustive verification or a liveness proof.

A separate [opening abstraction](../specs/models/README.md#opening-retirement) checks
reservation/tuple persistence racing cancellation and crash, uncertain begin,
attachment commitment, local retirement, full-tuple receipt recovery and durable
capacity reclamation. Its interruption traces and mutation controls include a
late begin accepted after local reclamation, a full tuple whose live no-send
witness cannot be recovered, and pending writes surviving expiry or crash.
It assumes valid serialized storage and positive predecessor exclusion; it does
not establish either. It does not compose the companion's active/waiting queue
with admission, nor model identity challenge, capture, native offers or effects.

The [admission/receiver abstraction](../specs/models/README.md#admission-and-receiver-recovery)
adds durable Active/Waiter roles and promotion, two same-peer records, retained
unattached descriptors, lost acknowledgements, receiver refusal/history
decisions, retained-tuple snapshots and ordered begin delivery. It includes a
conditional armed-effect debt and pending peer-command drain to contest their
interaction with waiter retirement and receipt history. It does not import the
complete worker or lifecycle model; only these named interactions are composed.
Named traces cover both commit outcomes around promotion and the late old drain
that would otherwise evict a newer receipt. Mutation controls contest those
guards as well as premature deletion, missing retention and stale snapshots.

At the runtime seam, use deferred command/native completions, local framed
streams, a fake clock and temporary durable storage. Exercise interruption before
and after every record/issue/return/retirement boundary, identity reuse, a still-live
disconnected executor, callback reentry delayed beyond expiry, record corruption,
capacity exhaustion, old peer replacement, lost acknowledgements and explicit
recovery. Include early settlement, late attachment/permit after cancellation,
all recovery replies and navigation silent beyond the legacy idle timeout.

Opening checks at the same companion/runtime seam must cover both actors'
deadlines with a fake clock, begin before identified, a second identify,
duplicate identified, wrong nonce/address, a reply after expiry, failed or
unequal captures, and EOF between captures. Assert no activation, worker entry,
marker or native write before begin/attachment/offer as appropriate. Exercise
crash after identified both before and after reservation, delayed reservation
past expiry, and cancellation while capture/storage is pending: close prevents
begin, joins retain pending work, and durable unarmed records survive.
For a valid partial record, prove local retirement after joined completion
without restarting the healthy executor or contacting the peer. Cover begin
buffered but not yet accepted, lost acceptance and late acceptance after local
reclamation. With a tuple write pending, cancellation must prevent attachment
after the write finishes; after a crash, Full Active must instead take receipt
recovery, while a valid Full Waiter retires locally after joined classification.
Exercise each ordering in the actual native send fence with delayed Scheme
callbacks. Prove no native receipt is required by an accepted unattached peer
on EOF/cancel; distinguish that from an attachment already queued for delivery.
With deferred active commands, fill active plus waiter and attempt a third
identify; prove refusal preserves both and never grows the stream count.
Retire/join the old waiter before its replacement opens; transfer the opening
slot on acceptance and prove expiry releases a parked identified stream even
if the executor disappears. Inject descriptor replacement/close between the
lifetime and dialog facets; a successful first capture alone must not bind it.
Check sweep-before-selected-peer-replay-before-capacity ordering with full and
non-full temporary stores, empty/nonempty deletion batches and failed writes.
These remain required concrete seam checks. The headless echo fixture does not
exercise them, and the separate opening abstraction supplies only conditional
ordering evidence. Check the admission/receiver rules at these same seams:
reserve-with-role and ticket, Bind preserving role, atomic promotion and failed
promotion, waiter retirement while Active is armed, and acknowledgement then
durable deletion before promotion or same-peer admission. Freeze each retained
snapshot after the preceding binding or no-send retirement fence; deliver old
begins on different streams after a newer begin and after local reclamation.
Test the first recovered receipt after unattached EOF, lost acknowledgement,
conflict, foreign/evicted tuples, and a late old command drain after a newer
receipt is retained. Assert two descriptor cells, two streams, one history cell
and 16 total durable/provisional slots independently. Cover invalid retained
lists, opening-ticket exhaustion and admission with a still-draining old command.
With a Full Waiter awaiting promotion after Active retirement, a foreign
provisional claim must refuse without contacting its queue. Exercise lost ACK,
failed receipt deletion, same-peer waiter replacement, failed waiter deletion,
and foreign admission only after the hold clears. Separately exercise a Partial
old opening's Bind completing during cancellation/join before a newer begin;
the admission model's stronger request-time refusal does not check this fence.
Reject a first `focus-observed` recovery receipt for an unattached-retired tuple;
there is no live-stream `settled` delivery case for that closed dialog.
Storage must prove Partial and Waiter release inferences under its exact boot
and persistence barriers; abstract successful commits are not that proof.

The actual-runtime experiment must use a newly owned TestAnyware clone and the
actual companion activation and in-process Modaliser actor. Prove repeated
socket/process binding to the actual extension host, including reload in a
surviving Code window and a later explicit selection reclaiming its terminal
receipt after a lost acknowledgement. Include listener loss while the host
lives as a retain control; report peer retirement separately from native-effect
quiescence and physical command drain. Headless controls do not satisfy these
actual-runtime conditions.
Prove repeated
hidden/shown, already-selected and recreated image delivery from fresh terminal
input: trusted Space reaches the image, it scrolls, no terminal bytes appear and
zoom stays unchanged. Preserve original bytes and separate native controls;
CDP is diagnostic only. Include duplicates, reordered/nested groups, another
window, replacement, hidden status UI, auxiliary mismatch, incomplete trees,
cold preparation, stale/foreign replies and interruption with pending real or
controlled work. Stop only that clone.

No implementation planning is earned until the platform prerequisites and
automatic observation/action work together. Adoption must reconcile the parent
wire inventory and [companion-source decision](../adr/0026-vscode-parts-come-from-a-companion-extension.md),
capability handling and fresh-version delivery. Apply the ADR three-part test
at adoption to the cross-relaunch reservation and its refusal/recovery cost,
the process-wide persistent preparation write, the global admission gate,
socket-bound kernel process evidence for terminal reclamation, and local
retirement of never-attached openings without a wire receipt, together with
durable admission and bounded retained-tuple eviction. Evaluate the admission
hold while a Waiter awaits promotion, the deletion-before-Active recovery failure
dependency, the Full Active Bind-to-send crash window's reliance on the original
peer, and descriptor retention until a later omitting begin or peer end.
Rework existing records where those decisions belong; no new ADR is adopted
for this still-unproved candidate. No production protocol, host
installation or additional Code permission is introduced by this design.

## Alternatives considered

The preparation comparison starts at an admitted, attached, offered Full Active
and ends after durable Receipt reclamation. Each pair below is **preparation
requests / durable commits**. It excludes common reserve/Bind/promotion costs.
Successful Arm/account pairs cost two commits per native write; Receipt and
reclamation cost one each. A request can have persistent native effects; a commit
count is not an AX count or a latency estimate.

| Completed episode | Separate Cached publication | Cached with focus Arm or Receipt (chosen) | Focus over Absent preparation | Always prepare |
|---|---:|---:|---:|---:|
| Cold, preparation succeeds, focus observed | 1 / 6 | 1 / 6 | 1 / 6 | 1 / 6 |
| Warm, focus observed | 0 / 5 | 0 / 4 | 0 / 4 | 1 / 6 |
| Cold, preparation succeeds, refusal before focus | 1 / 4 | 1 / 4 | 1 / 4 | 1 / 4 |
| Warm, refusal before focus | 0 / 3 | 0 / 2 | 0 / 2 | 1 / 4 |
| Four stable, completed focus selections | 1 / 21 | 1 / 18 | 1 / 18 | 4 / 24 |
| Four alternating, completed focus selections | 4 / 24 | 4 / 24 | 4 / 24 | 4 / 24 |

- **Cached with focus Arm or terminal Receipt**, chosen: publish skipped-write
  provenance at the next already-required commit. Keep Full Absent/Absent before
  that point; the live one-time hit choice prevents fallback preparation. A
  no-focus refusal records Cached only with Receipt. This retains explicit,
  equal-binding provenance in durable focus/terminal records at no extra commit.
  It costs a live choice bit and the format rule excluding standalone Full Cached.
- **Separate Cached publication** retains that provenance even before focus or
  retirement, but adds one durable commit on every hit, inside the observation
  budget. Full Cached/Absent and Full Absent/Absent grant a successor the same
  no-new-write retirement permission. The earlier provenance does not justify
  this barrier; no native safety or recovery benefit has been established.
- **Focus over Absent preparation** is also viable at zero extra commits. An
  Absent preparation with present focus unambiguously records a skipped write
  because cold preparation never returns its cell to Absent. It would require
  revising the preparation prerequisite and binding/evidence validation around
  that implicit representation; a no-focus hit would remain Absent even in its
  receipt. The chosen explicit tag keeps existing focus-cell and binding rules
  and preserves terminal hit provenance. This is a representation preference,
  not a claim that the implicit alternative is unsafe.
- **Always prepare** avoids live reuse and its invalidation policy, but pays
  another persistent process-wide request and its Arm/account obligations on
  every stable selection. It needs the same independent completion witness.
  Single-entry reuse remains chosen; native persistence/timing have not been
  measured by this comparison.

The failure paths follow the publication boundary, not just the happy-path
counts. Separate publication can be uncertain before inspection with
Absent/Absent or Cached/Absent, both with no new write. The chosen combined Arm
can be uncertain with Absent/Absent or Cached/Armed; the latter holds a possible
focus and needs its disposition before retirement. The implicit alternative has
the corresponding Absent/Absent or Absent/Armed pair and the same obligation.
Always-preparing can instead strand Armed preparation before marker inspection.
A successor retains whichever exact image is established under the existing
recovery premises; no cached/absent encoding reconstructs live authority.
For the chosen no-focus receipt, uncertainty retains Full Absent/Absent or
Receipt Cached/Absent. A successor retires the old image as executor-lost or
replays the new receipt unchanged.

Known no-commit adds a failed storage attempt, not a durable commit. Each
successful resolution seal adds one commit of its own. In all alternatives an
uncertain committed Arm still needs accounting, even when issue was fenced before
it happened. No outcome resumes the old invocation's native work. Lost receipt
notification never changes a committed result. A live historical observation
survives resolution to a pre-receipt image; a successor lacking that observation
cannot infer it.

The stale-hit escape also chooses an episode boundary. **Cold preparation on
next explicit selection**, chosen, preserves the one-time hit decision and keeps
a terminal marker verdict terminal. A target that loses preparation therefore
costs one failed warm selection before a later cold selection can succeed.
With a persistently absent marker and successful cold preparation, cold refusals
seed and the next hit refusal invalidates: preparation occurs on every second
selection after that first cold attempt (four cold/hit refusals: 2 requests / 12
commits, excluding opening costs).

**Same-invocation cold fallback after a hit's marker refusal** is viable in
principle: the hit issued no preparation write, so one cold write would not
repeat a setter. It could repair target preparation loss without a second user
selection, if Arm, completion, accounting and another observation fit the
remaining budget. It adds those steps (two preparation commits) to the warm
attempt, must distinguish provisional absence from a terminal verdict, and
revises the one-time hit choice and terminal provenance. If the marker stays
absent it spends one preparation request on each such warm fallback without
ensuring success. The chosen boundary favors simpler per-invocation policy over
that availability benefit; this is not a native-safety rejection. No measured
latency or marker-loss frequency establishes which is faster for real workloads.

The chosen policy's finite traces also count **four interrupted explicit
selections**, each carried through retirement/reclamation:

| Interruption on every selection | Stable preparation requests / commits | Alternating preparation requests / commits |
|---|---:|---:|
| Cancellation before Accounted preparation can seed | 4 / 16 | 4 / 16 |
| Known no-commit cold accounting, then committed guarded retry | 4 / 16 | 4 / 16 |
| Uncertain cold accounting resolved old/new, retry only if old, one seal each | 4 / 20 | 4 / 20 |
| Cancellation after seeding, before focus Arm | 1 / 10 | 4 / 16 |
| Cancellation after focus Arm, before focus issue | 1 / 18 | 4 / 24 |
| Known no-commit receipt or reclamation, then guarded publication | 1 / 10 | 4 / 16 |
| Uncertain old or new receipt/reclamation, one successful seal each | 1 / 14 | 4 / 20 |

These rows cancel before any positive focus observation; separate outcome traces
cover receipt failures after observed focus. Same-peer reselection is modeled at
its cancellation boundary, not with a second live queue. Stale target loss
with unchanged capture, followed by hit/marker refusal and a later cold selection,
adds one preparation request to the original successful preparation. The model
does not estimate how frequently any interruption occurs. Counts for the chosen
policy are checked by codec-backed traces; other representations are derived
from their stated transitions, not implemented alternative runtimes. Actual
commit latency, AX latency, persistence and end-to-end keyboard success remain
runtime acceptance.

- **Host-owned application binding**, chosen for correlation with the retained
  live capture. Its stored PID is a partial consistency check only; removing it
  would remove redundant metadata and lose that discriminator. It supplies no recovery
  target. **PID/launch-date as identity** is rejected because it does not justify
  the required live application comparison. **Borrowed peer audit metadata** is
  rejected because no corresponding application capture interface is established.
  The cost is that a successor cannot find the application or certify an effect
  from this label; a native witness needing more data requires a reviewed format
  revision.

- **Retire never-attached openings locally**, chosen: the live send fence or a
  valid partial record after predecessor exclusion proves no attachment can
  escape. It avoids fabricating an activation or replaying a receipt to an
  unknown tuple when that evidence exists. Full Active crash receipt discharge
  uses the bounded retained descriptor. It requires exact-key journal ordering
  and a shared native fence; peer EOF may lag local retirement.
- **Require executor exit or peer acknowledgement for every reserved opening**,
  rejected: expiry while reservation persists would make an otherwise healthy
  executor stop, and a begin that never arrived has no activation to acknowledge.
  Neither condition is needed for proven no-attachment retirement. Full-tuple
  crash recovery and possibly issued native effects keep their stronger rules.
- **Add a query/abort protocol to recover a missing activation**, not selected:
  delayed begin and bounded peer history would need another reconciliation
  contract. The durable attachment gate already rules out effectful work for
  partial reservations. Reopen only if runtime evidence defeats that boundary.

- **Durable admission plus bounded receiver retention**, chosen: reserve the
  role, preserve it on Bind, and atomically promote only after the previous
  receipt is discharged and reclaimed. Full Waiter stays locally recoverable;
  Full Active uses receipt recovery after a crash. Cost: an atomic promotion
  write, two inert descriptor cells, and ticket/retains correlation on opening.
  No extra flush is added to an initially Active attachment path. A crash after
  Active Bind (or promotion) but before attachment send still requires recovery
  at the original peer; peer renewal cannot receive that old tuple. If the old
  peer identity is gone while its process survives, reclamation waits for exact
  old-process death evidence or user-controlled restart recovery. An inert
  unattached-retired descriptor can also remain indefinitely in a bounded cell
  when no later same-peer begin omits it (unless receipt acceptance consumes it
  or the peer ends). Neither is a live timer/stream or unbounded history cost.
- **Persist a separate attachment commitment**, rejected for this candidate:
  it would distinguish Full-but-uncommitted Active from attachment-possible
  work, at the cost of another synchronous durability barrier per attachment.
  It still needs the same receiver discharge between commitment and send.
  Durable admission already distinguishes the waiter, so the additional write
  would let the Full Active interval from Bind/promotion to attachment commitment
  recover locally after a crash. It moves the remaining original-peer-dependent
  receipt window to commitment-through-send; it does not eliminate that window.
  The extra barrier is not required by the candidate's safety contract.
- **Delay waiter tuple binding until admission**, rejected: it removes the
  durable Full waiter, but loses its learned identity across executor loss and
  still requires serialization with promotion/cancellation and bounded receiver
  retention. Keeping Bind independent of admission makes the recovery cases
  inspectable without inventing a second acceptance exchange.
- **Acknowledge every unknown executor-lost receipt**, rejected: an absent tuple
  may be foreign, evicted or inconsistent. Exact retained descriptors and a
  no-eviction rule for unresolved obligations permit bounded discharge without
  treating refusal as deletion authority or weakening identity checks.

- **Age-bounded terminal eviction**, rejected: elapsed age proves neither
  receipt acceptance nor exact peer retirement. Reconsider only with an
  independently safe retirement condition; time alone never deletes obligations.
- **Add kernel unique-ID/version observation**, not selected for this candidate:
  the inspected process-info API exposes a stronger comparison key, but the
  current one-way retirement predicate is sufficient for the tested exited-peer
  cases and conservatively retains indistinguishable successors or same-process
  exec. A unique ID alone does not make exec a process death; using a version
  change as retirement would require a justified incarnation boundary and
  fresh binding controls. Reopen if runtime evidence shows conservative retention
  prevents required recovery; do not silently replace the checked birth/absence rule.
- **Reclaim on a new address or socket disappearance**, rejected: a peer can
  close its listener and renew its address in the same process. The separate
  live-process control retains it. Process-bound local observations buy safe
  reclamation without adding network work for unrelated peers.
- **Replay every stored receipt when capacity fills**, rejected: unreachable
  peers would consume unrelated network retries, while a replacement address
  still cannot acknowledge an old tuple. The bounded local sweep handles ended
  peers; the existing targeted replay serves a still-live original peer.

- **One Scheme coordinator with in-process native execution and durable
  terminal-only recovery**, chosen: callers keep one peer/token action and tests
  replace one runtime dependency. It makes policy local and effect ownership
  inspectable, at the cost of a special framed adapter and a bounded durable
  record whose failure modes must be tested.
- **Per-peer admission with a global slot only at offer**, rejected for this
  candidate: it would allow several navigations and accepted dialogs before
  choosing the single durable active reservation and requires a different
  attachment/admission protocol. Admission before sending gives bounded ownership
  and refuses foreign queue mutations early. Its cost is dropping other-window
  selections throughout an invocation, including pre-offer navigation. Observed
  window-focus cancellation is asynchronous and cannot retract issued work; it
  is not sufficient to justify unrestricted legacy sends during native effects.
  This choice does not accept permanent refusal from unresolved quiescence or
  storage, and does not remove the separate command-confinement prerequisite.
- **A monolithic native activation runner** would expose fewer primitive
  contracts, but move dialog/admission/replay policy out of Scheme and make
  policy tests depend on a Swift implementation. Keep the native atomic route
  operation deep while Scheme owns the transaction.
- **Independent begin/status/authorize/finish queries** reuse one-line framing,
  but add polling during unbounded navigation and need the same outstanding
  record after a lost reply. They do not establish quiescence.
- **Process exit or an elapsed grace period as settlement** removes bookkeeping
  by assuming the disputed fact. Reject it until platform evidence establishes
  the exact narrower guarantee.
- **A detached native helper or pre-notification wrapper** lacks the same
  activation-owned lifetime and final revalidation. A companion-spawned helper
  additionally lacks the tested permission context. None is adopted.
