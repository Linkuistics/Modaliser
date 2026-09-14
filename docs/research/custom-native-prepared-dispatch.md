# Native preparation precedes focus dispatch

The experimental Swift carrier now completes native preparation before claiming
its one focus call. Cancellation during preparation prevents that call, while
the preparation remains owned until it actually returns. A preparation error
reports failure without entering focus. This closes a composition gap between
the retained carrier and the image resolver; native image delivery remains
unshipped under the [current handoff contract](../specs/vscode-native-editor-transaction.md).

## The boundary

The [disposal carrier](custom-native-disposal-retirement.md) accepted a controlled
effect inside its synchronous dispatch claim. The [image resolver](custom-native-validation-control.md)
performs native reads and an additional companion validation before its setter.
Putting that whole resolver into the effect slot would claim focus before those
observations finish. Cancellation during them could then arrive before the setter
but after its authority had already been granted.

The retained [early-claim control](custom-prepared-dispatch-evidence/early-claim.swift)
demonstrates that composition. It adapts the predecessor to accept preparation
returning a focus closure, but runs both inside the old claim. It is an explicit
composition control, not an unchanged predecessor or a shipping failure report.
While preparation is held, a newer selection cancels the invocation. Releasing
preparation still executes its focus closure. The ordinary Scheme-row control
passes in the same run.

The [candidate](custom-prepared-dispatch-evidence/SwiftCarrier.swift) replaces the
effect parameter with preparation that receives the saved peer/token and a
current-invocation predicate. Preparation runs on the existing dedicated native
worker. It may check that predicate before another observation, and returns one
closure owning the prepared target. The carrier then calls the existing owner's
synchronous focus entry with that closure. The closure must contain only the
focus call; validation, waits and queued work belong before it. The native
implementation must still establish and revalidate the target it captures.

| Interface considered | Consequence |
| --- | --- |
| Put the entire resolver inside the claimed effect | Cancellation during preparation cannot prevent the later setter; the early-claim control demonstrates it. |
| Give preparation the whole dispatch scope | Each preparer must place the claim correctly and gets access to more lifecycle operations than it needs. |
| Return a prepared focus closure | The carrier owns the claim and preparation owns the target; cancellation is checked again at the final call boundary. |

The last option is the tested candidate. It changes a reversible experimental
seam, so the existing [live-state decision](../adr/editor-actions-use-live-state.md)
remains sufficient. No new persistent state or protocol operation is introduced.

## Ownership and outcomes

A queued native job checks cancellation before entering preparation. Once a
preparation call is pending, cancellation cannot pretend it returned. The
existing job-retention path holds the invocation through preparation and any
entered focus call, even when the companion hook has already returned. Waiting
selections still own no socket or worker. The separate I/O worker can observe
peer cancellation while preparation blocks.

After preparation returns, the owner's claim decides whether focus can start.
The preparer does not have to cooperate with cancellation for that final refusal
to work: the held control deliberately returns a focus closure despite observing
that its invocation is no longer current. Disposal closes admission and cancels
the invocation on the same terms, preserving the predecessor's explicit cleanup.
Cancellation after a successful claim cannot retract the entered focus call.

Preparation errors are recorded before the native job signals completion and
carried into the host result after peer retirement and job return. Cancellation
and disposal retain their existing precedence over failure. A preparation error
does not produce a native focus entry or retry.

The inherited wire name `native-return` now acknowledges the native worker's
completed attempt, which may have failed in preparation without calling focus.
It releases the companion hook; it is not an assertion that focus occurred or
succeeded. The separate host result and focus-entry/return observations retain
that distinction. This remains an experimental exchange, not a chosen production
message schema.

## Executable evidence

[PreparationTests.swift](custom-prepared-dispatch-evidence/PreparationTests.swift)
extends the retained real-socket tests. The real Scheme editor operation enters
the real Swift admission owner and reaches the companion's actual actions and
activation adapter, extended in scratch with the existing handoff hook. Code's
command services, image eligibility, native preparation and focus are controlled.
These checks exercise the existing seams without a GUI or VM.

The seven added checks cover held preparation with latest-waiting supersession,
preparation failure, disposal during preparation, cancellation reentering exactly
at preparation return, cancellation before queued preparation starts, peer focus
loss during preparation, and one successful prepared call for the saved target.
The held cases separately observe peer-hook return, retained host work and later
preparation return. Scheme arithmetic remains executable while preparation is
held. The fourteen inherited checks retain navigation, lost replies, native
failure, queued/entered native work and disposal cleanup coverage.

The [candidate record](custom-prepared-dispatch-evidence/verification.json) and
[log](custom-prepared-dispatch-evidence/baseline.log) name the selected checks.
The [early-claim record](custom-prepared-dispatch-evidence/red.json) and
[log](custom-prepared-dispatch-evidence/red.log) retain the failing composition.
The checker also injects faults in preparation failure propagation, pending-job
retention, queued cancellation and the final focus claim. Two further controls
remove peer focus loss or suppress its cancellation frame. Each fault must fail
its specific behavioral assertion while ordinary row selection passes. Build
failure, missing tests and harness expiry cannot qualify a fault.

The [bounded review](custom-prepared-dispatch-evidence/review.md) found that the
original peer-cancellation check could pass through local transport expiry. That
counterexample reproduced. The corrected check requires a matching cancellation
frame while preparation is still held; both missing-signal controls contest it.
The retained pre-correction record is identified separately from final evidence.

The final [manifest](custom-prepared-dispatch-evidence/manifest.json) verifies
all 21 candidate checks and seven discriminating controls: the early-claim
composition and six mutations. All eight run records have the same 2,805 named
input digests, unchanged before/after and matching the final files. Each records
36 generated TypeScript/config inputs, 35 emitted JavaScript files and three
assembled Swift inputs. Per-file comparisons confirm only the intended mutant
subjects differ. The [environment record](custom-prepared-dispatch-evidence/environment.json)
identifies macOS 26.6.2 arm64, Swift 6.3.3 and Node 26.8.2; Swift format lint and
JavaScript syntax checking pass. This pins the named experimental subjects, not
a hermetic operating-system or toolchain image.

## Reproduction and limits

Run [check.mjs](custom-prepared-dispatch-evidence/check.mjs) from the repository
root. It assembles isolated TypeScript inputs and temporarily injects owned Swift
test sources, refusing existing destinations and removing only unchanged copies.
Every run records its named input digests before and after, generated compiler
inputs/outputs and the exact tests started, passed and failed. No installed app
or host window is a test subject.

```sh
node docs/research/custom-prepared-dispatch-evidence/check.mjs
node docs/research/custom-prepared-dispatch-evidence/check.mjs --red
node docs/research/custom-prepared-dispatch-evidence/check.mjs --mutation=lost-preparation-failure
node docs/research/custom-prepared-dispatch-evidence/check.mjs --mutation=unowned-preparation
node docs/research/custom-prepared-dispatch-evidence/check.mjs --mutation=cancelled-preparation-entry
node docs/research/custom-prepared-dispatch-evidence/check.mjs --mutation=unguarded-focus
node docs/research/custom-prepared-dispatch-evidence/check.mjs --mutation=missing-peer-focus-loss
node docs/research/custom-prepared-dispatch-evidence/check.mjs --mutation=suppressed-peer-cancellation
swift format lint --strict --configuration docs/research/custom-prepared-dispatch-evidence/swift-format.json docs/research/custom-prepared-dispatch-evidence/SwiftCarrier.swift docs/research/custom-prepared-dispatch-evidence/PreparationTests.swift docs/research/custom-prepared-dispatch-evidence/early-claim.swift
node --check docs/research/custom-prepared-dispatch-evidence/check.mjs
```

The tests establish these bounded execution cases, not all possible thread
interleavings. They do not exercise an actual native preparation, its observation
budget, the peer's layout/marker validation exchange, target replacement, native
source teardown, permission loss or trusted image keyboard delivery. The one-
second socket observation, frame cap and key limits remain experiment guards;
expiry cancels further work but cannot settle a pending preparation. First-listing
readiness, refusal feedback and the lifecycle trigger for further disposal
cleanup remain with complete image integration.

The [graph record](custom-prepared-dispatch-evidence/graph-coverage.json) retains
Tier 2 coverage and source-discovery evidence. The relevant paths have no
recorded gaps. Some heuristic call edges resolve into other research copies,
including a Node coordinator; exact current Swift source establishes those
relationships instead. Scheme freshness is not tracked, so its notification
and row definitions were read directly. Coverage is a best-effort signal.

The complete native-image design still needs its actual-overlay binding and
keyboard matrix before production planning. Browser/notebook scope, provider
loading and final versioned installation retain their existing owners.
