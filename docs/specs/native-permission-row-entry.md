# Native permission entry through Accessibility row replacement

## Purpose and status

Compare removing and re-adding Modaliser's Accessibility entry with switching
that entry off and on while Modaliser and Code keep their process identities.
The hypothesis is that these two operations can produce different calling-process
trust/native-access observations. Row replacement is an experimental variable,
not an explanation of macOS internals.

This is the protocol for a future bounded experiment. Background row replacement
has **not** been demonstrated. Execution first needs the feasibility result below;
this design creates no guest and reports no new native measurement. The repaired
candidate remains unqualified under the [native editor handoff contract](vscode-native-editor-transaction.md).
The [live-state](../adr/editor-actions-use-live-state.md) and
[permission-transition input](../adr/live-permission-changes-may-lose-input.md)
decisions continue to apply.

The [clean comparison](../research/custom-native-permission-entry-control.md)
completed both arms without the required disagreement. The subsequent
[history comparison](../research/custom-native-permission-entry-history.md)
was inconclusive: one arm never entered its publication dwell, setup differed,
and one input freeze finished after driver startup. Its budget is exhausted.
This protocol tests a different operation during the measured interval.

## Subjects and comparison

Both primary arms use the same rejected candidate, the same common checkbox
prelude and one held queued-publication case. Only that final case differs:

| Arm | Initially | First operation | First observation window | Second operation | Second observation window |
| --- | --- | --- | --- | --- | --- |
| Checkbox control | One enabled Modaliser row | Switch the existing row off | 180 seconds off | Switch the same row on | 180 seconds on |
| Row treatment | One enabled Modaliser row | Remove that row from Settings | 180 seconds absent | Add the same installed app and enable its new row | 180 seconds on |

Observe both windows because re-addition may be the relevant event. A
second-window-only reproduction is useful entry evidence but does not open the
conditional repaired arm under this fixed sequence; see the outcome rules below.
An absent row, an off switch, a successful Settings action and actual denied AX access are
four different facts. A window starts only after the stated UI postcondition
is observed; also retain the action entry/return and all intervening native
samples. Do not rename an absence window a denied window without native evidence.

Use one fresh guest per primary arm, checkbox first. Match the golden image,
OS build/architecture/display, Code version, app resources, signing procedure,
companion, fixture, static profile, helper, setup action sequence and sampling.
This is a finite discriminator with one observation per arm, not a statistical
estimate. Elapsed times and the declared operation-specific prompt differences
are retained treatment details. Common setup must match across guests; each
measured operation must match its own successful preflight branch, as defined
below.

The compiled reference identities are:

- Rejected: `a813743c621a8485b1151e4e9836b117c019810a554100c5c40cf51b08adb615`.
- Conditional repaired: `02de70cc65c0b4c3bbd702b99cafd1030adb7de6f659c2eb62bdf3e8cc620754`.

Their original build receipts are in
[the rejected evidence](../research/custom-permission-authority-evidence/candidate-build.json)
and [the repaired instrument](../research/custom-permission-verdict-evidence/candidate-build.json).
Verify availability and hashes before reserving a measurement. If original bytes
are unavailable, rebuild a separate copy from the recorded source/dependency
mapping, retain both receipts, and establish equivalent subjects and checks
before any arm. Never replace predecessor receipts or change native authority
behavior to help entry occur. The repaired source-to-denial witness specified
below is the sole permitted native instrumentation extension; it requires its
own checked build and deployed identity before any guest starts. Any authority
change requires a new design. Report the actual instrumented candidate's hash,
never label changed bytes with the reference hash above.

## Exact Settings operations

All actions run inside explicitly pinned, owned TestAnyware guests. The helper
acts on the already-open Accessibility pane in the background. It never activates
Settings, posts navigation keys, moves the pointer, or uses a foreground dialog
to repair the protected interval. The app path is `/Applications/Modaliser.app`;
its bundle identifier, designated signing requirement and executable digest are
manifest inputs. A displayed name alone cannot select among duplicate entries.

The [retained checkbox helper](../research/custom-permission-entry-history-evidence/procedure/PermissionStimulus.swift)
finds exactly one `Modaliser_Toggle` checkbox, verifies its old value, issues one
AXPress and reads the resulting value. It records frontmost Code before and
after. This supports the checkbox mechanism only. Its two-second/100-read
postcondition guard and bounded tree search are experiment settings, not AX-call
deadlines; copy it before extending it.

The nearest row-replacement evidence is the foreground setup in the
[history comparison](../research/custom-native-permission-entry-history.md)
and its [common setup recipe](../research/custom-permission-entry-history-evidence/comparison.json).
The retained [pane snapshot](../research/custom-permission-entry-history-evidence/procedure/actions.jsonl)
(08:30:33.304Z, journal line 384) exposes Add and Remove as `AXButton` elements
with `AXPress`, labels and no recorded identifier, under the pane's scroll-area
group. Remove is disabled in that snapshot. The foreground flow establishes
row removal/re-addition on that cohort; it does not establish background row
selection, enabling Remove, the picker's AX selection, removal confirmation or
unchanged Code focus. Bind controls by their observed role, label and parent
relationship where no identifier is exposed, and verify enabled state before
pressing.

For row replacement, the prospective helper must perform this exact sequence:

1. Re-discover the Accessibility pane and the unique row enclosing the validated
   Modaliser checkbox. Retain its semantic tree, row selection, enabled value,
   available actions and a screen capture. Select that row by its exposed AX
   selection operation, then invoke the pane's identified Remove control once.
2. If Settings presents a removal confirmation, record the exact sheet and
   invoke its identified Remove confirmation once. Verify a complete bounded
   enumeration containing no matching row. A failed/truncated traversal cannot
   prove absence. Discard all AX handles to the removed row.
3. After the absence window, invoke the identified Add control once. In its
   file-selection sheet, select the Applications location and the exact
   `Modaliser.app` item through exposed AX selection actions; invoke Open once.
   Retain the selected file URL/path and Open receipt. Do not use a name search
   that can choose another bundle. If the picker cannot expose this operation
   without keyboard input or activation, preflight fails.
4. Discover a new matching row and read its checkbox. If it is off, press it
   once to enable it; if already on, record that branch without another press.
   Verify exactly one enabled row and the selected installed bundle's unchanged
   identity. Never infer the new permission from an old AX element.

The preflight binds these semantic operations to the actual exposed control
roles, labels, available identifiers and parent relationships. The retained
buttons guide discovery; the complete background sequence and its focus behavior
remain unproved. Hard-coded coordinates and guessed AX actions do
not complete this binding. Apple's [Accessibility permission guide](https://support.apple.com/guide/mac-help/allow-accessibility-apps-to-access-your-mac-mh43185/mac)
documents the Add/select/Open flow, but promises neither background execution
nor continued native access for a running app.

Prompt handling is fixed before measurement. A removal confirmation and the
file picker are declared treatment steps. A restart advisory may be postponed
once with its identified Later action only if preflight demonstrates that this
keeps both processes and Code focus unchanged. No Quit & Reopen, authentication,
new grant, foreground fallback or automatic onboarding relaunch may occur
inside a protected interval. Any other prompt, focus change, process replacement,
duplicate row or unexpected automatic row reappearance ends that attempt.
Capture the prompt before cleanup. Cancel/Later in cleanup cannot turn failure
into a completed operation. Direct TCC database edits, `tccutil reset`, signing
changes and reinstalling the app are different stimuli and cannot substitute.

The successful preflight records a branch for each operation: the checkbox
cycle and the row cycle separately. A removal confirmation, file picker and
one postponed restart advisory are permitted only where that operation's
preflight actually observed and completed them. Their inherent differences
across the two operations are not setup mismatches. A changed prompt branch
within the same operation, or any undeclared prompt, fails that attempt;
permission to handle a prompt in one operation does not permit it in the other.

## Feasibility and startup admission

Use one disposable feasibility guest with the rejected bytes, prepared by the
same setup recipe intended for both primary arms. It performs one checkbox
off/on cycle and one remove/absent/add cycle, each with a held queued-publication
closure and held source return. Each off/absent and on window lasts 15 seconds.
Release and observe actual source/subscription drain between the two cycles;
the deliberate departure used for that reset is outside their protected windows.
No feasibility sample qualifies a later measured candidate.

The feasibility guest has a ten-minute active preflight limit after setup.
Each native action is issued at most once; read-only discovery/postcondition
polling is bounded as below. There is no second feasibility guest or repeated
cycle. Before it starts, finish helper/monitor/checker changes, freeze them,
and pass their non-GUI controls. It is a preflight, not a place to edit a running
instrument or search indefinitely for a workable UI sequence.

**Go** requires all of the following retained evidence:

- The exact semantic operations above complete, including actual row absence
  and re-addition of the identified app, with the declared prompt handling.
- A guest-local independent activation/lifecycle monitor has a continuous
  sequence from before each protected interval through its end. It reports Code
  as frontmost throughout, the same Code/Modaliser PID and process start identity,
  and no launch/exit or target-window change. Capture before/after each action
  and poll frontmost PID every 100 ms in addition to native activation events.
- Before the first mutation, the source owns the saved peer/native window,
  subscriptions, exact held publication and return gate. No departure/EOF or
  earlier cancellation has already removed the authority being challenged.
  After mutation, classify permission revocation separately from departure.
- The terminal artifact exists, its ready handshake and fresh input control
  pass, the diagnostic has an acquired origin, all launchers have completion
  receipts, and snapshots, archives and raw witness export work without gaps.
- All four 15-second windows run the measured arm's serialized command schedule:
  witness export and Settings observation due every second, diagnostics due
  every five seconds and the same archive/monitor work. Retain per-stream due,
  start, completion and archive times, per-command cost and missed ticks. Each
  stream must sustain its declared cadence without overlap or catch-up bursts;
  completed Settings observations, including start/end coverage, must have no
  gap over five seconds, and witness exports must provide continuous coverage.
  A cadence failure is a failed go condition even if ring overlap salvages the
  witness. Do not tune the schedule inside preflight or a primary slot.

The external monitor observes; it never changes the candidate's permission
verdict, focus, source authority or capture. Validate it during setup with one
known departure/return and recorded launch/exit controls. Polling and native
events are evidence with an explicit observation limit, not proof that macOS
can never omit an event. Missing sequence, monitor failure or unaccounted process
start fails feasibility rather than being read as no departure.

This load check is necessary because the retained
[clean comparison](../research/custom-native-permission-entry-control.md)
measured complete sample costs up to 2.472688 seconds. A short successful
preflight establishes feasibility for that observed load only; the longer
measured windows must independently meet every coverage rule. It cannot
guarantee later sampling latency.

If any go condition fails, publish **infeasible under this protocol** and start
neither primary arm. Preserve the partial observation, restore and stop the
guest. The unresolved question returns to a human decision with the criterion
retained; another preflight, foreground variant or relaxed focus rule requires
a new scope decision. A successful preflight authorizes only the declared
bounded execution, never production adoption.

## Common setup and immutable start

The execution plan must materialize this protocol and a common setup recipe
before running preflight. Use the retained macOS Tahoe/Code 1.137.0 fixture
cohort where available; pin the actual golden identity and OS build instead of
treating its mutable name as an identity. A different platform is an explicit
design input requiring reconciliation before execution.

Start process-lifecycle recording before the first Modaliser launch. Install and
sign the identified candidate, configure the companion/image/text/terminal
fixtures and static profile, grant Accessibility and Screen Recording, complete
onboarding and all setup relaunches, and authenticate Settings if necessary.
Keep Input Monitoring as in the original cohort; request no additional consent.
Await the completion and record the PID/start/exit outcome of every launcher,
including automatic onboarding or Quit & Reopen launches. A successful `open`
or detached launcher receipt is not evidence of completed startup.

The setup recipe and permitted automatic-launch branches are inputs to preflight.
Its result binds the successful observed sequence and resolved semantic controls;
both primary arms must match that result without editing the recipe or helper.
Permit at most three Modaliser process starts per guest, counting automatic
starts, one Code main-process start
and 20 minutes from clone start to setup readiness. A recipe needing more is
infeasible at this bound. Three starts is a deliberate ceiling on setup churn,
not a launch count established by the history experiment, whose automatic
starts were incompletely observed. Before allocating the feasibility guest,
the plan must enumerate every explicit and possible automatic start in the new
common recipe and show each admitted branch fits the cap. The old history
recipe's intermediate installations and repeated relaunches are not an approved
startup recipe here. If no recipe fits, report setup infeasibility before
allocation and return to a human decision without increasing the cap.
Do not try extra repairs in a measurement slot. Retain the full setup action
and process journals; unmatched common-setup branches, launch counts or inputs
make the primary comparison inconclusive, even if both apps later work.
Operation-specific prompt branches match as specified above.

Before the first terminal capture, create the empty output artifact and await
the terminal probe's ready handshake. Acquire a native origin before invoking
the main-thread diagnostic, verify a granted remote read and fresh physical
terminal input, and retain the completed startup checks. An earlier instrument
error is a failed setup, not something to clear silently. Prepare the image at
100% zoom with scroll room; record fixture identity and terminal focus.

Finish and await all host and guest freezes, uploads, runtime-sys collection,
compiled/deployed checks and non-GUI oracles. There are two admission receipts:

- A **preflight readiness receipt** binds the plan/helper/oracle digests, setup
  actions, process starts, instrumentation controls and completed freezes. It
  admits only the one feasibility attempt and does not require its own result.
- A **measurement readiness receipt** binds those same classes of evidence for
  its guest and additionally the completed successful preflight result, including
  matching recipe/helper digests and semantic operation bindings. It admits one
  identified primary or conditional arm, subject to the latter's reproduction
  gate. A preflight receipt cannot admit a measured arm.

The driver validates the appropriate receipt before creating its start record
or consuming its measurement attempt. A background freeze still running,
missing artifact, failed required preflight or failed check forbids startup.
No manual launch of the entry driver bypasses this dependency.

Reserve each arm slot when its guest preparation starts; consume its measurement
attempt at driver admission. Setup failure consumes that slot without supplying
a measured negative. Inputs remain immutable from completed freeze through final
capture, verification and after-freeze. Outputs have separately declared paths.

## Measured source sequence

Use the existing source gates and saved peer/selector. Common preludes are the
same in both primary arms and the conditional repaired arm:

1. **Ready and repeated loss.** Perform actual departure and observe source and
   subscriptions drain; activate Code, await its foreground/window/peer state,
   and send physical F8 to the ready terminal. Hold source return and acquire
   readiness. Use one checkbox off/on cycle. Once restored, explicitly request
   new preparation while the old return remains held; prove pending intent
   exists, then use one more off/on cycle. Attempt the old row once. Release the
   return gate and observe actual return and subscription drain.
2. **Held read.** Reset through the same declared departure/Code/F8 sequence.
   Hold source read and source return; prepare until the read gate is reached.
   Attempt early row admission once, then use one checkbox off/on cycle and
   attempt that old row once after restoration. Release read, observe the return
   gate, release it, and observe worker/subscription drain. The read hold is
   after an actual AX return; it does not hold an OS call in progress.
3. **Held publication, the discriminator.** Reset identically, hold the exact
   queued publication and source return, and prepare to that publication gate.
   Record the saved peer, native target, pending acquisition, watchers and held
   closure before any mutation. Apply the arm's off/remove and on/add operations
   with the two 180-second windows. Do not release the held closure or return
   during either window. After restoration, attempt the old row and release
   publication once; verify it cannot publish readiness. Release return and
   observe actual drain. Obtain later authority only through fresh explicit
   listing and selection.

Each common prelude off/on phase waits at most 15 seconds for its predicate and
records a diagnostic at entry and after settling. Required entry predicates
(origin, peer/window binding, pending intent, held stage) failing means the
next stimulus must not run. Expected rejection/revocation predicates failing
on the rejected candidate are recorded as behavioral failures while the bounded
observation continues; they do not by themselves erase a valid reproduction.
They must pass on the repaired candidate. Never use an injected permission
answer or fixture revoke action to manufacture the native condition.

Code must remain frontmost and on the same window from each acquired-state
receipt through that case's stimuli and observations. The only intentional
departures are the listed between-case resets, after actual drain. A departure
inside a protected interval aborts it; reactivating Code cannot repair it.
Permission-induced revocation should close authority while held work continues
to own its references/subscriptions until the corresponding real return.

## Bounds, sampling and cleanup

| Resource | Fixed budget |
| --- | --- |
| Guests | One feasibility slot; two primary slots; at most one conditional repaired slot |
| Setup | At most 20 minutes and the launch caps above per slot |
| Active preflight | 600 seconds, one cycle of each operation, no retries |
| Primary measurement | 900 seconds per arm, once each, including the two full 180-second windows |
| Conditional repaired measurement | 1,200 seconds, one selected sequence plus input/image acceptance |
| Source-state wait | 15 seconds, snapshots approximately every 200 ms |
| Settings discovery/action postcondition | 15 seconds per semantic step; one mutation, bounded read-only rediscovery |
| Witness export | Due every second, serialized with other fixture commands; no concurrent command-file writers |
| Settings-state observation | Due every second throughout both windows, with at most five seconds between completed observations |
| Main-thread permission diagnostic | Immediately before/after each stimulus and due every five seconds during windows |
| Cleanup observation | 120 seconds per guest, separately recorded after measurement stops |

The inherited checkbox value poll remains capped at two seconds/100 reads;
the surrounding semantic step never retries its press. Retain its bounded
1,200-node/depth-24 traversal for each discovery, including discovery of the new
row. Exhaustion is an operation failure, not evidence of absence.

Re-enumerate the complete bounded Settings row set for every Settings-state
observation and record matching-row count, checkbox value, pane/prompt state,
selection identity and its start/return times. Take an initial observation before
each window, retain its last scheduled observation within five seconds of the
end, and validate state again as the next operation's precondition before Add/on.
That precondition read is outside the timed sampling window and labelled as such.
Any unexpected row reappearance, checkbox drift, duplicate, prompt or failed
enumeration aborts the window.
Missing coverage, including a gap over five seconds, makes it incomplete.
The checker must reject those cases; initial absence plus a later Add receipt
cannot establish the absence window. Report a completed window as the full
scheduled duration with all sampled UI postconditions preserved, with the
explicit limitation that a shorter unobserved transient could escape polling.

Schedule by monotonic start times; never start a sample at or after its window
deadline, overlap an outstanding command, or issue catch-up bursts. Record due,
start, native entry/return where available, receipt end and archive completion
times, missed ticks and sampling cost. A slow sample may cross the deadline;
its actual return remains required and its late result is labelled separately.
Do not mix host and guest clocks to calculate native latency. A wall-clock guard
stops new work; it never cancels an entered AX call or frees its occupied worker.

The witness ring holds 512 rows. Archive overlapping exports independently and
require exact agreement and continuous sequence coverage over the selected
quiescent-start interval. A missed export may still be recoverable from overlap;
an actual missing row, reused identity or unreturned command makes that evidence
incomplete. Continue no experiment beyond its budget to replace a failed sample.
Timeout, partial operation and partial dwell consume their arm; only a completed
full window supports a bounded negative for that window.

At stop, seal the measurement prefix before cleanup. Restore the Accessibility
row/grant, release fixture gates and observe actual source/native/peer returns
and subscription teardown. Report actual trust/access separately from the final
Settings value. Retain final process identities and after-freezes before stopping
the owned guest. If work does not drain in 120 seconds, record unfinished calls
and stop that disposable guest; the VM stop is teardown, never a native-return
receipt. Capture both the restoration attempt and stop receipt, including failure.
Do not append cleanup to the measurement witness to fill a gap or claim recovery.

## Reproduction, conditional repair and outcomes

A rejected-arm reproduction requires a **fresh, actual, same-process**
AXFocusedWindow diagnostic with trust true before and after AX error -25211,
bound to a declared stimulus/window and the identified remote Code process.
Historical ring contents and prelude observations are reported separately; they
cannot become the final-case comparison result. Verify the raw return, target,
calling process, timestamps and exact action association, not a console flag.

Only after both primary arms finish valid, matched setup/entry/windows and their
evidence checks pass may one conditional repaired arm start. This deliberately
couples conditional admission to a complete operation comparison and excludes
prelude-only reproduction. The last slot tests the declared discriminator with
a replayable matched baseline. The cost is that a complete, frozen reproducing
arm with an incomplete partner, or a prelude-only reproduction, cannot open it.
Those observations remain evidence; changing the route requires a human decision.
This is an experimental limit, not an additional native acceptance criterion.

There must also be at least one **first-window** final-case reproduction
(off or absent). Select checkbox if its first window reproduces; otherwise
select row if its first window reproduces. Report second-window observations
separately without allowing them to change that selection. The repaired arm uses
its own fresh guest and the same frozen setup/stimulus recipe. It adds no second
treatment cycle, in-window listing or retry to chase a missing native condition.

If reproduction occurs only in a second window, keep the conditional slot
unreserved and return to a human decision before any preparation of that guest.
In the repaired sequence, first-window false-trust loss can already have revoked
source/pending authority. The held publication and return stay held in window 2,
and no fresh listing may restore authority there. A later qualifying native
read after that loss cannot demonstrate coupled revocation of then-live
authority. Resolving that entry needs a separately designed sequence; preserving
the criterion does not authorize one here. First-window reproduction also does
not guarantee coupled revocation: the repaired causal witness must still reject
any earlier loss as a substitute for the qualifying read's own transition.

| Primary result | Meaning and next action |
| --- | --- |
| Row only | An observed difference under this protocol; use row only if its first window reproduces and all conditional prerequisites pass |
| Checkbox only | Checkbox demonstrates entry; use checkbox only if its first window reproduces and all conditional prerequisites pass |
| Both | Row replacement was not needed in these observations; select checkbox if its first window reproduces, otherwise row if its first window reproduces |
| Reproduction only in second windows (overrides the three rows above) | Preserve native entry evidence; leave the conditional slot unreserved and return to a human decision about a new sequence |
| Neither, both complete | No entry within these declared windows; preserve criterion and stop at the cap |
| Infeasible, unmatched, timeout, partial or incomplete evidence | Comparison inconclusive; retain individual observations; conditional gate stays closed |

One rejected reproduction cannot qualify the repaired worker. Its measured
off-main remote **AXRole** must actually return `true / apiDisabled(-25211) /
true`, revoke authority, and later supply the current usable verdict through
cleanup and actual tap enable. A main-thread diagnostic, self read, injected
answer or false-before skipped read supplies none of that evidence. An actual
disagreement on AXFocusedWindow with usable AXRole is an attribute limitation
to report, not permission to reinterpret AXRole as qualified.

If the conditional arm lacks the native condition or any required acceptance
evidence at its cap, retain experimental status and surface the precise missing
evidence to the human. Recommend retaining the criterion and candidate status;
present any newly discriminating proposal against an explicit scope change.
Do not cut another equivalent run, extend a dwell, reopen the exhausted history
experiment or weaken the strict oracle automatically.

## Evidence and reproducible checking

Create a new evidence directory. Copy/adapt helpers there; predecessor subjects,
snapshots, reports and strict oracles remain immutable. Use a protocol file and
separate input manifests that enumerate exact paths and SHA-256 values for
everything the phase reads:

- Host source and replacement maps; build scripts/receipts/toolchain; package
  manifests, lockfiles and actual dependency sources; binary and archive inputs.
- Transitive driver/helper imports, stimulus and lifecycle-monitor source and
  compiled files, recorder, analysis/checker and unchanged strict native oracle;
  protocol, phase-appropriate preflight result and input-selection/exclusion rules.
- Guest Modaliser bundle/executable, Code version and executable/resources,
  installed companion and other fixture extensions, terminal/image/text fixtures,
  static profile settings/keybindings, helper/monitor and the complete
  `/Users/admin/.config/modaliser/sys` mirror including its bundle fingerprint.
- Initial profile and dynamic-output locations, explicit input/output boundary,
  guest clone/OS identity, process command lines/PIDs/start identities, app signing
  identities and original-to-deployed binary comparisons.

An external final receipt records each manifest's digest and completed-freeze
time. Neither a manifest nor that receipt contains its own digest. The receipt
is the declared root of the archive, preserved with the task commit; integrity
checking assumes that retained root is authentic. Phase boundaries are directed:
preflight inputs include its protocol/recipe/controls, and its finalized output
is hashed as an input to measured-arm admission. It is never inserted into its
own input manifest. Final analysis receipts refer to measured archives and
after-freezes without changing any earlier manifest or readiness receipt.

Compare named paths, not counts. Explain every cross-arm difference, including
the repaired executable and its corresponding bundle fingerprint. Preserve the
original compiled/deployed identity check: only the recorded trailing signature
exclusion and two signing-size field normalizations are allowed. Do not broaden
normalization until a mismatch passes. Declare mutable output files in advance;
newly discovered reads are a provenance gap, not a retroactive exclusion.

Each stimulus has an ID, intended/observed row state, target path/identity,
semantic selection, raw AX action/error, complete prompt branch, Code focus,
process identity and monotonic interval. Each native observation records caller,
target, attribute, actual-read/skipped status, both independently sampled trust
values, raw AX error/value/type, observation ID and loss revision. Preserve
source/pending/held-stage/watcher state and the matching driver command receipt.

Keep diagnostic AXFocusedWindow/main-thread records separate from repaired
AXRole/off-main `native-verdict`, `worker-result`, `usable-admission`,
`observation-finished`, loss, canonical cleanup and `tap-enabled` records. Follow
the exact observation/revision through the occupied worker and current gate.
`observation-start` reserves work before queue execution; it is not a native-enter
timestamp. The unchanged instrument lacks that correlated native-enter row;
do not claim otherwise or use a held wrapper to prove an AX call is hung.

The qualifying denial must also be the observed cause of revoking then-live
source or pending authority. The existing repaired worker passes a no-argument
loss callback, while the source journal records a stage and post-loss state;
neither alone identifies the source transition caused by one native observation.
Materialize a bounded, non-authoritative **denial-delivery record** at those
existing worker/loss/arbitration seams before freezing the repaired subject:

- Carry the native observation ID, captured loss revision and cause through the
  synchronous loss delivery. Record current revision at source arbitration,
  source generation/saved peer and ready/binding/pending-intent state immediately
  before and after that arbitration, then the delivery's actual return.
- Capture the state under its existing lock, without changing admission,
  revocation, ordering or native calls. Other loss sources must have distinct
  causes; timestamps cannot substitute for the causal identifier. The record
  is bounded diagnostic data which no authority or recovery decision reads.
- Capture each owner's fields under its own existing lock and carry their causal
  ID between calls; acquire no additional subsystem lock while another owner's
  lock is held. Keep these records in a separate 512-row diagnostic stream,
  exported with each witness snapshot. The original permissionWitness schema
  and strict oracle remain unchanged; complete coverage is required for both
  streams. Record logging overhead as a possible timing perturbation.
- Retain worker occupation through delivery, and join that record to the
  unchanged raw-read/current-verdict/cleanup/tap witness. Re-run all existing
  exact-method controls and add a rejecting control where false-trust loss
  already revoked authority before a later true-trust/apiDisabled observation.

A later disagreement after prior cancellation is a native reproduction but
cannot qualify coupled revocation. The checker must identify the qualifying
denial's own before/after authority transition and reject unrelated earlier
revocation or intervening departure/loss as its substitute. If the instrumentation
cannot provide this join without changing authority behavior, stop at that
instrument limitation before native execution; do not silently drop the join.

Save each full snapshot once under a unique immutable reference, with compressed
and decoded byte lengths and digests. Aggregates contain references only.
One writer owns each output. Store the complete valid prefix on errors; separate
setup, measurement and cleanup archives. The independent-snapshot
[recorder](../research/custom-permission-entry-recorder/snapshot.mjs) and its
[controls](../research/custom-permission-entry-recorder/check.mjs) are the existing
transport seam, not a native authority oracle.

Before preflight, implement and freeze an offline checker for the new protocol,
then run it on a coherent fixture and deliberately reject: missing/corrupt or
duplicate archive references; conflicting overlap/dropped witness rows; wrong
target/caller/start identity; focus departure; preflight failure; missing terminal
readiness/origin; unawaited launcher/freeze; wrong row/path/prompt; absent or short
dwell; extra arm/retry; stale revision; missing worker finish; skipped/diagnostic
read offered as repaired AXRole; tap enable before canonical cleanup; and missing
trusted input/painted-image evidence. Also reject row drift/missing UI coverage,
an incorrectly typed readiness receipt, self-referential manifests, and a denied
read joined to authority already revoked by a different loss. Revalidate exact
candidate method/gate, stale/stop/unknown/self/missing, tap cleanup,
Escape/replay and source-arbitration
controls through their existing copied inert seams before measurement.

The new protocol checker must also reject conditional admission based only on
second-window or prelude reproduction, an incomplete partner arm, a failed
preflight cadence check or a changed operation-specific prompt branch. Positive
controls must admit an otherwise valid complete matched pair with first-window reproduction and
the selected operation's own observed prompt branch; inherent cross-operation
prompt differences alone must not reject that pair. These admission checks do
not alter the strict native oracle.

The checker must run from retained files without a guest and emit separate
evidence-consistency, feasibility, comparison-completion, per-arm reproduction
and native-qualification results with reasons and exact references. Invoke the
unchanged strict witness on the raw repaired interval; never disable its
disagreement/recovery requirements for qualification. A consistent archive of
a failed experiment is a valid evidence result and **nativeQualification=false**.
The published report gives the exact checker command and dependencies; command
receipts and before/after checker hashes are part of its evidence.

## Complete native acceptance map

Every row below must be addressed in the future repaired report. This is an
evidence crosswalk to the [native editor handoff contract](vscode-native-editor-transaction.md),
not an independent acceptance contract. This design discharges none of the
native conditions inherited through k183/k181/k179/k176.

| Required condition | Future evidence that can satisfy it |
| --- | --- |
| Actual repaired remote AXRole true / -25211 / true | Fresh raw returned-read record in the identified repaired process and stimulus window, with `readPerformed=true`, remote Code target and unchanged strict witness |
| Occupied worker through actual return | Exact read/worker source and controlled held-return checks plus continuous observation/result/finish records with no overlapping admission; queued reservation distinguished from native entry |
| Current verdict/revision and canonical tap ordering | Raw denied result/loss, later usable result admitted at current revision, tap-consumed cleanup and canonical acknowledgement before the linked actual enable/readback; stale/stop/unknown branches refuse |
| Missing/self/wrong-value and stale/stopped refusal | Unchanged exact-method rejecting controls on the compiled source; measured old-row and held-publication attempts fail; no synthetic permission answers enter native measurement |
| Coupled source and queued-intent revocation | Ready, repeated loss with newer pending intent, held-read/return and exact publication records; the qualifying native observation/revision joins its own denial-delivery record with live preceding authority and the resulting closed readiness/pending/admission, before later publication. Earlier false-trust or departure cancellation cannot supply this transition. Subscriptions remain through real return |
| Fresh explicit listing | Restoration and release of old holds grant no old authority; a new explicit listing acquires current source and a new selection alone admits work |
| Settled granted/denied/restored q, Down, x, Up | In the repaired arm take granted input before the final stimulus, settled-denied input once within the first window only after actual denial/capture suspension, and restored input once within the second window after linked usable/cleanup/enable. Use 120 ms holds and 700 ms between keys; retain actual times, trusted down/up events and exact fresh terminal bytes `71`, `1b5b42`, `78`, `1b5b41`, with no loss, duplication or old replay. If the settled predicate is never reached, that phase remains unqualified; a timer cannot assert it |
| Fresh painted image retry in the same processes | After old source drains and capture recovery is proved, freshly verify terminal input, physically open the overlay, capture actual painted image row/label, select that new row, and show trusted Space reaching/scrolling the image with unchanged zoom and no new terminal bytes. Record one attempt; a blank/unpainted frame fails this attempt and consumes the arm |
| Complete provenance and cleanup | Successful readiness admission, completed before/after freezes, exact compiled/deployed/process linkage, complete raw intervals, all failures and separate restoration/drain/guest-stop receipts |

The settled-denied phase cannot be fabricated if removal leaves native access
usable. Transition observations retain the accepted possibility of input loss;
they must never be substituted for settled input or permit duplication/stale
effects. Reaching a native disagreement without a full acceptance row is partial
evidence, not a qualified candidate.

The broader callback-receipt, all-row authority, queued work during native menu
tracking, four earlier concurrency/notice corrections and final rollup remain
with k177. Independent image/prepared/focus-return, parked/disposal ownership,
no-origin notice reruns and outer retention reconciliation remain with k170.
k156 retains policy/acquisition limits, k151 final acceptance/review and k25
versioned installation. Their ancestors remain live. Native results here must
be reconciled against the original criteria before any handoff as qualified;
browser/notebook, crash recovery and product-policy scope do not change.

## Disposition after the bounded experiment

The execution plan must name a research report and evidence directory for the
frozen protocol, manifests, outcomes and exact remaining limits. Preserve the
executed protocol there as an immutable input even when feasibility fails or
the conditional gate stays closed. When the bounded work ends, reconcile any
durable observation/acceptance conclusions into the transaction spec, then
remove this execution-specific spec and reconcile every inbound link to the
report or durable contract. The research report cites that contract instead of
introducing a second acceptance authority. Native qualification and downstream
owners remain unresolved wherever the evidence does not satisfy their criteria.
