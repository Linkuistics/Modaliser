# Disposal of a parked native editor invocation

The experimental Swift carrier now requests retirement when disposed with a
parked invocation, and keeps explicit cleanup available after admission closes.
The unchanged predecessor reproduced the failure: its command had returned, but
disposal left the invocation retained indefinitely. The ordinary Scheme-row
control passed in the same run. This result updates the
[live handoff contract](../specs/vscode-native-editor-transaction.md); native
image integration remains unshipped.

## Contract and trade-off

Disposal first closes admission through the existing owner, cancelling active
and waiting selections. It then requests one bounded retirement attempt if an
invocation is already parked. The owner continues to reject new submissions and
native dispatch claims. The carrier no longer has a second disposed flag that
also prevents cleanup. Its existing explicit retirement entry is valid before
and after disposal.

Only the retained invocation can be scheduled. The carrier marks it scheduled
under its mutex before enqueuing the attempt, so repeated or concurrent cleanup
requests share one attempt while it is scheduled or running. An idle request
creates no task. Synchronous callbacks and capture cleanup retain the existing
bounded memory-only contract; socket and native work stay on their workers.

If observation fails, the invocation remains cancelled and retained. Another
explicit request can observe its later return. If disposal occurs while an
attempt is running, it does not enqueue a second attempt behind it; an attempt
that parks afterward also needs another explicit request. No automatic retry
loop or eventual-retirement guarantee is introduced. A command returning after
the final observation expired does not notify this parked host automatically.
The complete image integration must supply its lifecycle trigger and feedback.

| Alternative | Consequence |
| --- | --- |
| Disable all cleanup on disposal | Keeps ownership but prevents observation even when the live peer can supply the actual return. The predecessor exhibits this failure. |
| Release the active slot on disposal or timeout | Discards ownership of an actual pending command or native job. |
| Reconnect periodically until success | Adds an automatic retry lifecycle outside the existing explicit-request contract. |
| One bounded attempt plus later explicit cleanup | Preserves ownership and the existing availability limit, while allowing the retained invocation to retire. This is the chosen candidate. |

The change adds no protocol message, effect replay, persistent state or crash
recovery. It is reversible internal lifetime behavior, so the existing
[live-state decision](../adr/editor-actions-use-live-state.md) remains sufficient.

## Executable boundary

[SwiftCarrier.swift](custom-disposal-retirement-evidence/SwiftCarrier.swift)
copies the final [automatic carrier](custom-native-automatic-carrier.md) and
changes only disposal/retirement gating plus a scheduling observation used by
the experiment. The earlier evidence subjects stay unchanged.
[DisposalTests.swift](custom-disposal-retirement-evidence/DisposalTests.swift)
extends the retained [Swift carrier tests](custom-native-swift-carrier.md).
The real Scheme editor-row operation enters the real Swift admission owner and
reaches the actual companion activation adapter over owned local Unix sockets.
Workbench commands and native effects remain controlled services.

The fixture retains the k135 adjacent `.c` carrier address while preserving the
saved peer value. It holds a command at its existing return seam. Its command
counter and activation record establish actual adapter execution and return;
host result, native-entry and peer-retirement events establish the other side.
The retained peer seals its original connection before answering drain, keeps
started work until actual activation return, and explicitly releases returned
work. An absent key is meaningful only in that same live peer under this
retention rule. No path-reuse or replacement-process guarantee is inferred.

The four new checks cover:

- Disposing already parked work after its command returns, dropping a waiting
  value and rejecting later admission without another selection or focus call.
- A disposal drain expiring while the command remains held, then explicit
  cleanup after actual return. Separate runs lose the return and release reply;
  subsequent cleanup observes retirement without replay.
- A one-shot scheduling observer synchronously reentering disposal and cleanup
  before the original request enqueues its worker, then sixteen concurrent
  callers sharing the running attempt. Idle cleanup schedules no task.
- Disposal while a native job is queued before its claim: the peer hook returns,
  the host retains the job, and its eventual claim refuses without entering focus.

The inherited ten checks retain the ordinary-row control, entered native-call
ownership, supersession, pending navigation, lost opening/return/release replies,
selector refusal, native errors, peer focus loss and invalid-frame handling.
These are bounded executable cases, not an exhaustive interleaving proof.

## Recorded result

The final candidate passes all fourteen selected checks. The unchanged
predecessor and all four mutations fail their intended assertion while the
ordinary Scheme-row control passes. All six accepted runs use the same recorded
input inventory; each verifies its before/after identity and the generated
compiler inputs. The full application test suite was not rerun.

| Subject | Evidence | Result |
| --- | --- | --- |
| Unchanged k135 carrier | [red record](custom-disposal-retirement-evidence/red.json), [log](custom-disposal-retirement-evidence/red.log) | Already returned parked work does not retire on disposal; ordinary row passes. |
| Candidate | [verification record](custom-disposal-retirement-evidence/verification.json), [log](custom-disposal-retirement-evidence/baseline.log) | All 14 selected checks pass. |
| No disposal cleanup request | [record](custom-disposal-retirement-evidence/missing-disposal-request.json), [log](custom-disposal-retirement-evidence/missing-disposal-request.log) | Disposal-return assertion fails; ordinary row passes. |
| No retirement claim | [record](custom-disposal-retirement-evidence/unclaimed-retirement.json), [log](custom-disposal-retirement-evidence/unclaimed-retirement.log) | Shared-attempt assertion fails; ordinary row passes. |
| Claim delayed until worker entry | [record](custom-disposal-retirement-evidence/late-retirement-claim.json), [log](custom-disposal-retirement-evidence/late-retirement-claim.log) | Reentry-before-enqueue assertion fails; ordinary row passes. |
| Queued native ownership removed | [record](custom-disposal-retirement-evidence/unowned-native-queue.json), [log](custom-disposal-retirement-evidence/unowned-native-queue.log) | Retained-native-job assertion fails; ordinary row passes. |

The [fresh-context review](custom-disposal-retirement-evidence/review.md) found
that the original concurrent check missed the interval before worker entry.
The added synchronous reentry case and late-claim mutation resolve that coverage
gap without changing the candidate. This uses the session's one-review allowance.

Execution used Apple Swift 6.3.3, Node 26.8.2 and macOS 26.6.2 (25G83), arm64.
The [manifest](custom-disposal-retirement-evidence/manifest.json) binds the final
subjects, records and logs. Each accepted record inventories 2,802 inputs and
records 35 generated TypeScript sources, their compiler configuration, 35
outputs and three Swift subject digests. Swift formatting lint and JavaScript
syntax checks pass.

[Tier 2 graph coverage](custom-disposal-retirement-evidence/graph-coverage.json)
supports the bounded source inquiry. A predecessor disposal trace resolved a
callee to unrelated research code; exact source establishes `HostAdmission.dispose()`.
Coverage is a best-effort signal, not a completeness guarantee. The untracked
package-resolution file was read directly and is included in the input inventory.

## Reproduction and limits

Run [check.mjs](custom-disposal-retirement-evidence/check.mjs) from the repository
root. It assembles scratch TypeScript inputs and temporarily injects owned Swift
test files, refusing existing destinations and removing only unchanged copies.
It records each input's digest before and after execution, checks generated
compiler inputs and outputs, and requires the exact selected test set. No GUI
or VM is used; installed applications and their windows are not test subjects.

```sh
node docs/research/custom-disposal-retirement-evidence/check.mjs --red
node docs/research/custom-disposal-retirement-evidence/check.mjs
node docs/research/custom-disposal-retirement-evidence/check.mjs --mutation=missing-disposal-request
node docs/research/custom-disposal-retirement-evidence/check.mjs --mutation=unclaimed-retirement
node docs/research/custom-disposal-retirement-evidence/check.mjs --mutation=late-retirement-claim
node docs/research/custom-disposal-retirement-evidence/check.mjs --mutation=unowned-native-queue
```

The red run uses the unchanged k135 carrier. Each mutation must fail its named
behavioral assertion while the independent ordinary-row control passes. A build
error, killed process, missing test or generic harness expiry cannot count.
The initial [address-mismatch run](custom-disposal-retirement-evidence/setup-address-mismatch.log)
failed its positive control because it used k131's unsuffixed listener. It is
excluded from disposal evidence and retained with its original inputs.

The inherited one-second socket observations, 4096-byte frame cap and 64-byte
key limit remain experiment guards, not measured product budgets. Expiry stops
observation; it never settles the underlying invocation. Native source lifetime,
actual permission loss, first-listing readiness, image target binding and trusted
Space/scroll/zoom acceptance remain with the complete carrier integration.
Browser, notebook, provider-loading and final-installation scopes are unchanged.
