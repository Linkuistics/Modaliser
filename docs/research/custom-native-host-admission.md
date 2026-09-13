# Synchronous admission at the native host seam

The editor-row operation can enter a Swift owner synchronously through the
existing notification seam. The experiment uses the real Scheme engine and
VSCode library with a scratch native library. It keeps one active invocation
and the latest waiting selection, and independently retains an entered native
function after the surrounding runner reports return. Its native function is a
controlled test closure: no socket, AX call, helper, editor or overlay is driven.

The [handoff design](../specs/vscode-native-editor-transaction.md) remains
unshipped. The [socket completion experiment](custom-native-live-completion.md)
and this host port have not yet been connected in a live app. Native target
binding, macOS focus notifications, transport observation bounds, refusal
feedback and keyboard acceptance remain necessary. The
[live-state decision](../adr/editor-actions-use-live-state.md) is unchanged.

## Interface and placement

The [experiment owner](custom-native-host-evidence/HostAdmission.swift) accepts
the originating peer and token as a value. The
[native-library fixture](custom-native-host-evidence/HostAdmissionTests.swift)
installs it behind the actual notification parameter and invokes the actual
editor-row operation. Every `focus-editor` invocation takes that path; the host
does not choose by editor kind or consult the last-focused pointer again. Other
notification methods continue through the original runner.

| Candidate | Consequence | Choice |
| --- | --- | --- |
| Queue the entire admission onto an actor or worker | Ownership depends on the asynchronous scheduling order unless the caller adds an earlier synchronous gate. | Do not use as the admission boundary. |
| Keep admission in Scheme and claim focus elsewhere | The engine fence protects Scheme state but cannot also arbitrate a later native claim without another owner and cross-thread handoff. | Avoid splitting this ownership. |
| A synchronous native entry with a short mutex | Admission, cancellation and dispatch use one state owner; blocking work runs on its worker. | Use for the port experiment. |

The scheduling adapter enqueues only the active invocation and returns. Waiting
selections contain values and completion callbacks, with no work item, socket
or process. The default adapter uses a private serial dispatch queue because
the eventual native calls can block. It does not put blocking native work on
Swift's cooperative executor. The test adapter can hold scheduled work to
challenge admission before any worker has started.

The owner publishes the latest waiting value before invoking cancellation or
completion callbacks. A callback can submit a newer selection without an older
submission overwriting it afterward. Cancelled active work stays active until
its runner and any entered native function have returned. A cancelled active
work item that has not started retires without entering its runner.

## The two locks have different scopes

The owner mutex protects only its in-memory request state. Neither the runner,
native function, callbacks nor the final release of callback captures runs
under that mutex. Native dispatch claims its single call under the mutex, then
enters that call synchronously on the claiming thread, with no queued hop and
no mutex held during the call. Cancellation before the claim refuses it;
cancellation after the claim cannot retract it. Failure consumes the same call.

The Scheme evaluation fence is separate. A native primitive invoked during
Scheme evaluation inherits that fence, including synchronous cancellation and
result callbacks run by admission. Moving callbacks outside the owner mutex
does not release the Scheme fence. Such callbacks must therefore perform only
bounded in-memory signaling. Socket work, native observation and feedback must
be deferred; a callback may not wait for the worker or perform blocking I/O.
The same bound applies to destruction of captures released on that path. This
is an adapter contract, not a property the Swift closure type enforces.

A dedicated characterization test attempts the engine fence from another thread
during cancellation caused by the real row operation. It observes the fence
held. Another test holds the worker's native function open while a second Scheme
evaluation, later admission, focus loss and disposal all return. Together they
distinguish the synchronous signal path from the blocking worker path.

## Lifetime and focus-loss consumption

The runner receives a current-invocation scope and reports its actual return
through one callback. That callback must represent actual carrier retirement,
not EOF or a timeout. The port cannot establish that fact for a transport it
does not implement; the concrete exchange remains the socket experiment's job.

Runner return closes dispatch immediately. If a native call remains entered,
the active slot and its cancellation callback remain available until the call
returns or cancellation is delivered. Only full retirement releases an undelivered
cancellation capture. A stale scope cannot focus a successor, and a repeated
runner-return callback cannot release it. Error, cancellation and disposal are
local outcomes; none asserts keyboard delivery or proposes a wire result.

The host's focus-loss input cancels both active and waiting selections. A later
gain does not revive them; a later explicit selection is a fresh request. The
event source must cover admission onward, including same-application window
changes and waiting time. This experiment injects that input and tests its
consumption. It supplies no macOS observer or subscription-installation proof.
The existing application-activation caches do not establish that window-level
contract. The live integration must install its observer before accepting work
and preserve it while active calls drain.

## Evidence

Run `node docs/research/custom-native-host-evidence/check.mjs`. The checker
temporarily adds uniquely named test sources to the existing Swift test target,
refuses to overwrite existing files, and removes its own generated files after
execution. It never changes production source or installs host wiring. Its
input inventories name the production sources and resources, original tests,
package pins and SwiftPM workspace state, resolved dependency files (excluding
their `.git`/`.build` directories), and experiment files. The checker compares
all 2,554 entries before and after each measurement. The generated compilation
subjects are compared separately; no input changed in the retained runs.

The initial empty owner failed the synchronous admission assertion through the
actual Scheme row operation. Reproduce that control with
`node docs/research/custom-native-host-evidence/check.mjs --red`, using the
[empty-owner fixture](custom-native-host-evidence/empty-owner.swift); the
[failing run](custom-native-host-evidence/red.log) and
[input record](custom-native-host-evidence/red.json) retain its result. A
preceding fixture compiler error is not credited as a behavioral failure.
All ten [baseline checks](custom-native-host-evidence/baseline.log) pass. They
cover queued admission, peer/token
preservation, reentrant supersession, cancellation before and after dispatch,
waiting focus loss, independent native return, one-shot failure, stale callbacks,
repeated selection of the same row, disposal, capture release and the
engine-fence distinction. Test semaphore
timeouts are harness guards, not transport or native observation budgets.

The checker also runs seven isolated source mutations. Each fails its intended
behavioral test while its named independent control passes. It rejects a
compiler failure, timeout, killed process, missing test or changed input as
mutation evidence.

| Removed safeguard | Observed failure | Retained run |
| --- | --- | --- |
| Only active work receives a queued item | Waiting rows allocate queued workers. | [Unbounded work](custom-native-host-evidence/unbounded-active-work.log) |
| Native return independently retains the slot | A successor is scheduled while native work remains entered. | [Early retirement](custom-native-host-evidence/early-native-retirement.log) |
| Cancellation remains live after runner return | Cancellation is lost while a closed scope drains. | [Closed scope](custom-native-host-evidence/cancel-closed-drain.log) |
| Focus loss cancels the waiting selection | Waiting work survives the loss. | [Waiting focus loss](custom-native-host-evidence/ignore-waiting-focus-loss.log) |
| The native claim is consumed once | A second native function enters. | [Second call](custom-native-host-evidence/permit-second-native-call.log) |
| Late cancellation registration observes the cancelled state | The new subscriber misses cancellation. | [Late registration](custom-native-host-evidence/lose-late-cancellation.log) |
| Full retirement releases the cancellation capture | A retired request retains that capture. | [Capture retention](custom-native-host-evidence/hold-capture-after-return.log) |

The [verification record](custom-native-host-evidence/verification.json) carries
the actual test results, Swift 6.3.3/Node 26.8.2 toolchains and subject identities.
Strict Swift formatting lint passes for the owner, tests and empty fixture.
One [fresh bounded review](custom-native-host-evidence/review.md) reported no
contract violation in the owner, native wrapper or lock/lifetime documentation.
This evidence establishes the inert host port only. It does not connect the
scratch owner to the shipping companion server or establish the runner's live
completion truth.

Graph startup and the candidate-path coverage call both failed because an active
pre-coordination or unverified generation prevented the CLI from starting. No
project, generation or clean index coverage was established. Bounded source
fallback covered the notification and row operations, engine fence and native
library registration, async shell runner, application-activation observers,
companion adapter/carrier and the retained native experiment. There are no
exhaustive graph claims. No VM was created and no GUI or installation ran.
