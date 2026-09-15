# Native permission observation and capture coordination

## Result and scope

**The coordination candidate compiles and passes deterministic ownership and
ordering checks. Its native permission behavior remains unqualified.** This is
the independently checked design slice `custom-native-permission-coordination-k173`.
The original k172 task was decomposed after its single review exposed two
additional concurrency defects. The later
[k175 runtime cohort](custom-native-permission-runtime-cohort.md) measures this
candidate under false-trust denial, including source ownership, ordinary input,
menu notice expiry and a final painted image retry. Its required true-trust /
apiDisabled witness is absent, so full native qualification still fails. k174
retains all original k172/k169 runtime acceptance through k176/k177; neither
parent is complete.

The [k171 observation](custom-native-permission-observations.md) remains the
native counterexample: fresh trust reads can both be true while actual AX access
returns `apiDisabled`, an old queued callback publishes readiness, and ordinary
keys disappear after passing through the enabled tap. Its actual-denial failing
k168 ready control and every predecessor artifact remain unchanged. This leaf
adds a separate [candidate](custom-permission-access-evidence/subject.json),
without production integration or a new permission requirement.

## Candidate design

### One owned native observation

`NativePermissionProbe` caches the foreground application's PID from main-thread
workspace notifications. A serial `PermissionAccessWorker` samples promptless
trust and reads the remote application's `AXRole` away from Scheme, the input
callback and admission locks. A self or missing target cannot establish remote
access. `AXRole` is a **trial attribute**: successful compilation does not prove
that this read discriminates the demonstrated permission disagreement.

Trust and native reads are separate API observations: Apple's
[trust API](https://developer.apple.com/documentation/applicationservices/1460720-axisprocesstrusted)
returns a Boolean, while its
[attribute read](https://developer.apple.com/documentation/applicationservices/1462085-axuielementcopyattributevalue)
returns an `AXError` and an attribute value. The candidate classifies them as:

| Observation | Candidate verdict | Effect |
| --- | --- | --- |
| False trust, or `apiDisabled` from the native read | Denied | Revoke memory authority and request capture cleanup |
| True trust around a successful remote application-role read | Usable | May permit capture recovery after cleanup and revision checks |
| Missing/self target, unexpected role or another AX error | Unknown | Cannot restore capture; no invented permission-denial diagnosis |

The worker reserves its sole occupied slot **before** queueing the read. It
holds no lock while reading. Each read keeps its native locals through the C
call's actual return; the worker and probe closure remain retained through
result delivery. Repeated timer requests while occupied do nothing. Stop closes
further request/result admission without
clearing the occupied slot or replacing the entered call. A denial delivery
already admitted before stop may finish; a later success cannot pass the stopped
worker's result check.

This experiment retains the repository's SwiftPM 5.9/GCD worker seam for the
synchronous blocking C call. The owned dispatch queue preserves actual-return
lifetime without occupying a cooperative executor. The inherited 0.25-second tap servicing interval
is an experimental request cadence, not a native-return, detection or delivery
deadline. A blocked read retains its slot until it returns.

### Loss and cleanup have different ordering boundaries

`PermissionLossRoute` snapshots weak capture/source recipients under its small
lock, releases that lock, then invokes their memory-only loss paths. Capture
immediately invalidates keyboard tickets. Source loss uses the existing
admission arbitration to revoke readiness and cancel current/waiting selections,
clearing pending preparation even on repeated loss. Native source cleanup and
feedback remain deferred through their existing owners.

The worker **requests** capture cleanup. The tap thread consumes that request
at its next servicing point, after any preceding callback returns. It disables
the tap and discards transient arm/buffer/catch-all state. Canonical modal
cleanup then runs through the existing main-thread Scheme evaluation fence,
discards any state installed by already-entered Scheme work, and acknowledges
cleanup. No worker calls Scheme.

```mermaid
flowchart TD
    A[Native denial or false trust] --> B[Invalidate keyboard ticket]
    A --> C[Revoke source and pending authority]
    B --> D[Tap finishes preceding callback]
    D --> E[Disable tap and discard transient input]
    E --> F[Canonical cleanup through Scheme fence]
    G[Current native usable result] --> H{Cleanup acknowledged?}
    F --> H
    H -->|yes| I[Capture may resume]
    C --> J[Retain entered source work until real return]
    J --> K[Fresh explicit listing and selection required]
```

This order fixes the first review counterexample. If the observing worker cleans
up immediately, main-thread acknowledgement can finish while a tap callback is
still between its lookup/ticket and its later arm/buffer creation. That callback
then leaves old transient state behind. The executable early-cleanup control
reproduces both schedules.

### Capture recovery does not grant source authority

The gate holds separate current-process counters for keyboard tickets and native
observations. Every loss advances the observation revision and discards any
usable result, even while already suspended. A worker captures that revision
before its read. Its success must still match when delivered and when recovery
is attempted. Thus a positive read crossed by another observed loss cannot
restore capture. Counter exhaustion fails closed. Nothing is persisted or
carried across process restart.

Capture resumes only with a current usable result, a consumed tap cleanup request
and canonical cleanup acknowledgement. Neither trust alone nor elapsed time is
enough. This grants keyboard capture only: source readiness, pre-loss pending
listings, refused rows and held publication callbacks receive no authority.
One fresh post-loss listing may remain pending while prior work drains; every
further loss clears it. Acquisition uses that intent only after the old source
worker returns, and selection remains a new explicit action. Runtime qualification must demonstrate
those distinctions; these memory checks do not substitute for it.

Every buffered replay and modal callback retains its original keyboard ticket.
The second review finding extends that rule to armed double-tap cancellation:
dispatch passes the original event's permission check into the default Escape
poster, which rechecks immediately before **each** native post. A post already
admitted at that boundary cannot be canceled atomically with the OS. Restoration
does not make an old ticket valid again.

## Checked evidence

The [review dispositions](custom-permission-access-evidence/review.json) retain
both findings and their limits. One reviewer was used; no second review ran.

| Check | Candidate result | Deliberately broken control |
| --- | --- | --- |
| [Gate and serial worker](custom-permission-access-evidence/access-check.json) | Pass: one entered read, retained owner, stop, unknown verdict, reentrant denial, stale success and cleanup ordering | Five variants fail: trust-only recovery, stale success relabeled current, forgotten pending call, stopped success and unknown-as-success |
| [Tap cleanup](custom-permission-access-evidence/tap-cleanup-check.json) | Pass: exact tap/hotkey methods and complete registry | Off-tap cleanup leaves both a late arm and late buffer |
| [Default Escape poster](custom-permission-access-evidence/escape-check.json) | Five admission schedules pass with inert CGEvents | Removing the post fence fails four stale-post schedules |
| [Buffered replay](custom-permission-access-evidence/replay-check.json) | Six inherited schedules pass with actual recovery of the new gate | Removing the final fence sends stale keys in four schedules |
| [Source arbitration](custom-permission-access-evidence/arbitration-check.json) | Existing cleanup-loss, repeated-loss and explicit-retry schedules pass | Extracted-intent and repeated-loss variants both fail |

The [initial red check](custom-permission-access-evidence/access-gate-red.json)
failed the inherited gate's trust-only recovery before gate implementation.
The [development exclusions](custom-permission-access-evidence/development-exclusions.json)
record a mutation that initially removed only one of two redundant stale-result
checks; it did not break recovery and was not credited as a failing control.

The final [temporary build](custom-permission-access-evidence/candidate-build.json)
succeeds with compiled SHA-256
`ae4ab3006b5f4b87a8fb498b4a0d56f96309da9998d03e4e15df9165486b39c3`.
The build checks immutable source/dependency inputs during compilation and
restores original production inputs afterward. The executable was **not deployed**
to the guest. The [verification record](custom-permission-access-evidence/verification.json)
binds the final checks to complete before/after host inputs. It contains no
native runtime acceptance.

Run the bounded verification from the repository root:

```sh
DEVELOPER_DIR=/Library/Developer/CommandLineTools node docs/research/custom-permission-access-evidence/coordination-verify.mjs
```

Tests use real candidate sources with controlled read, posting and Scheme seams.
They make no host AX call, post no host key, and do not measure OS permission
propagation. Test deadlines fail a stalled test; they never simulate successful
native cancellation. The source controller differs from k171 only at three
observation call sites, now routed to both capture and source. Its four inherited
arbitration/initial-focus/notice corrections remain present, with native
qualification still owed.

## Guest setup and provenance limits

The fresh owned `custom-permission-k172` clone ran the inherited k168 binary
only during setup. A real Settings helper on action reported the Accessibility
toggle changing to on, but Modaliser's startup gate still reported ungranted,
including after one setup relaunch. The [setup receipt and exclusion](custom-permission-access-evidence/setup-exclusion.json),
[dialog screenshot](custom-permission-access-evidence/setup-k172-modaliser-dialog.png)
and [actions](custom-permission-access-evidence/actions.jsonl) preserve those facts.
No runtime baseline or repaired-candidate measurement began. This does not
diagnose the OS mechanism or demonstrate live recovery.

The [stop receipt](custom-permission-access-evidence/vm-stop.json) confirms clone
teardown. No independent Input Monitoring grant was requested. The local
runtime-sys/profile copies are inherited k171 inputs, **not verified copies from
this clone**. Prospective authority/cohort/image drivers are preserved for the
next experiment and have not passed this candidate. A driver file's presence is
not an acceptance result.

[Graph evidence](custom-permission-access-evidence/graph-evidence.json) records
Tier 2 discovery and coverage at generation `2026-09-15T02:24:48Z`. Changed/new
source was read directly where metadata was stale or untracked. Heuristic edges
into other source copies and a missing Procedure callback edge were resolved
against exact source; no graph completeness claim is made.

## Remaining native acceptance

The subsequent k175 result is bounded by false-trust observations and instrument
gaps; see its report above for current evidence and exclusions. k176 must supply
the native verdict witness, and k177 must close the remaining authority/runtime
conditions and original rollup. The obligations below remain k174's charter.

k174 must qualify or revise the trial probe on a fresh owned guest, preserving
the inherited actual-denial failing ready control before accepting repair. Its
unchanged-process interval must cover real trust/API disagreement, ready and
acquiring source loss, exact queued publication rejection, held source-read and
real source-return ownership, permission-first retained subscriptions, repeated
loss with pending preparation, old/refused rows, and common-mode notice expiry.
The source-read gate is after the actual C return; source-return is before the
wrapper/observation releases; publication holds the already queued closure.

That interval must also preserve settled granted/denied/restored q/Down/x/Up and
finish with a painted overlay, fresh image selection and discriminating trusted
image keyboard effect in the same app/editor processes. Complete immutable host
and guest inputs must include the actual runtime sys/profile, helpers and process
start identities. The old oracle's false-trust assumptions and stale menu
coordinates must be reconciled before freezing the new run.

k170 continues to own independent selected image/prepared/focus-return/parked/
disposal/no-origin feedback and the complete outer retention rollup. The
[live-transition input limitation](../adr/live-permission-changes-may-lose-input.md)
and [live-state design](../adr/editor-actions-use-live-state.md) remain unchanged.
Production integration, numeric product limits and final acceptance retain their
existing owners. This slice makes no new ADR or adoption decision.
