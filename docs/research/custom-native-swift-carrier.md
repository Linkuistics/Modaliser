# Swift admission through the live socket carrier

The actual Scheme editor-row operation now reaches the companion activation
adapter through synchronous Swift admission and real local sockets in a
headless experiment. Lost replies, pending commands and pending native work
retain their distinct ownership. This establishes the cross-runtime carrier
boundary with controlled command and native services. The shipping Modaliser
bridge, native event-source binding and keyboard delivery remain unbuilt at
this boundary.

The [current design](../specs/vscode-native-editor-transaction.md) keeps those
adoption conditions. This experiment consumes the
[Swift owner](custom-native-host-admission.md) and
[retained peer exchange](custom-native-live-completion.md). It does not repeat
the native focus, event-delivery or callback-lifetime controls. State remains
in memory under [Editor actions use live state](../adr/editor-actions-use-live-state.md);
there is no selection replay, persistent receipt or restart-recovery protocol.

## The boundary exercised

The [Swift tests](custom-swift-carrier-evidence/SwiftCarrierTests.swift) load
the real `SchemeEngine` and `(modaliser apps vscode)` library. A test-installed
native library connects that library's notification seam to
[`SwiftCarrier.submit`](custom-swift-carrier-evidence/SwiftCarrier.swift).
The calls use `focus-editor-tab!` with a saved peer/token, the same operation
used by editor-row closures. They do not open the overlay or install a shipping
Scheme/native bridge.

Submission enters the existing `HostAdmission` owner synchronously. That owner
serializes admission and the native dispatch claim, retains one active
invocation, and replaces one waiting value. Only the active invocation receives
carrier work. Waiting rows own no connection, helper process or native job.
The captured peer/token stays attached to the admitted invocation.

One Node fixture process represents the already-running companion for each
test. It owns unique temporary action and administration socket paths. The
fixture runs the retained peer protocol with the real token registry, focus
action and a scratch-extended copy of the actual activation adapter. The
[existing generator](custom-native-completion-evidence/prepare.mjs) supplies
the abort signal and native-handoff seam. Workbench commands and image
eligibility come from fixtures; the first token follows the ordinary-editor
path and the other tokens request the controlled native hook. These token
fixtures establish no public API for recognizing custom editors.

The experiment chooses a direct Swift socket worker for this boundary:

| Candidate | Consequence at this boundary |
| --- | --- |
| Direct Swift carrier | Reuses the native admission owner and keeps sockets, cancellation and native return in one process; requires an explicit frame reader. This is the candidate tested. |
| A helper for each selection | Adds a process whose return must be owned independently and cannot belong to a waiting value. No measured need for it remains in this slice. |
| An external Node host coordinator | Reuses more prototype code but moves synchronous Scheme admission across another boundary and still needs a native owner. The Node process here is only the peer fixture. |

An additional abstract model would not answer whether this actual Scheme,
Swift and TypeScript composition carries the right return. Executable controls
at those seams, deliberate mutations and one independent source review are the
instruments used here. This experiment does not establish general scheduling
fairness or exhaustive interleavings.

## Ownership and cancellation

The Swift carrier uses a serial I/O queue and a separate native queue. Admission
and cancellation callbacks only change bounded in-memory state; they do not
close sockets, perform AX work or await a worker. Those callbacks and capture
cleanup can still run inside the Scheme evaluation fence even though they run
outside the owner's mutex. Injected observers and schedulers have the same
bounded callback contract; the scheduler must enqueue and return.

The worker opens the saved peer, receives a key, and only then sends start.
An opening lost before the host obtains the key cannot start navigation. After
start, loss or invalid transport closes the original connection and cancels
local dispatch; the worker consults the retained invocation on a replacement
connection. That drain seals the old connection before awaiting the companion's
actual activation return. Returned work is released explicitly. Reading a lost
return never sends another start.

The native-ready hook schedules one native job. The job makes its synchronous
dispatch claim immediately before calling the effect, with no queued hop
between claim and call. While the effect is pending, the I/O worker can observe
remote cancellation, EOF and the peer hook's return. Remote cancellation takes
effect at the host when the worker observes it. Cancellation in transit does
not retroactively prevent a claim that has already succeeded.

The peer hook can return while the native effect is still entered. Its return
does not release native ownership. A queued native job also retains the active
runner until that job returns, even if cancellation causes its later claim to
refuse. Before the claim, the owner's entered-native-call count does not cover
the queued job. Releasing the runner then would permit cancelled jobs to
accumulate. The carrier therefore waits for the scheduled job independently
of the peer, in addition to the owner's independent entered-call retention.

Native failure consumes the one dispatch. A transport cancellation can coexist
with an effect that already happened. Similarly, the companion's void action
can return after refusing a stale selector. A ticket's returned outcome means
settlement; it does not assert selection, focus or keyboard delivery.

If one drain fails, the cancelled active invocation stays parked. A later
explicit selection can schedule one retry for that active invocation while
remaining the latest waiting value. Publishing the scheduled retry under the
state lock prevents simultaneous submissions from queuing duplicate retries.
There is no periodic retry or timer that promotes waiting work. If the command
never returns or completion remains unavailable, later work can remain parked.
Disposal rejects new admissions immediately; it does not fabricate a return or
recover an unavailable peer.

An absent-key reply is accepted only under the retained exchange's same-live-peer
invariant: started work disappears only after actual return and release. The
tests own one stable process and unique socket path for each scenario. This
does not qualify path reuse by a replacement process, authentication, another
peer's reply, or cross-restart settlement. The live native integration must
establish its peer/process/window binding within the existing no-recovery scope.

## Bounds and evidence

The worker uses a nonblocking Unix socket. A pending connect is followed by
writable readiness and an `SO_ERROR` check, following the platform's
[connect contract](https://developer.apple.com/library/archive/documentation/System/Conceptual/ManPages_iPhoneOS/man2/connect.2.html).
The experiment gives each connect, send or awaited frame one second, polls in
10 ms slices, and limits buffered frame bytes to 4096 and a decoded key to 64
UTF-8 bytes. These are finite experiment guards, not measured product budgets.
Their expiration stops observation and initiates cancellation/drain; it never
settles a pending command or native effect. The native queue can remain blocked
on the actual call. No fixed readiness delay is introduced.

The parser rejects the tested incomplete, oversized and wrong-invocation
returns. It is not a proposed closed production schema: Swift's decoder permits
unknown fields, and this suite is not a fuzzing or security assessment. The
administration listener and finite test trace are instrumentation and carry no
production input-validation or memory-bound claim.

The final [verification record](custom-swift-carrier-evidence/verification.json)
and [baseline output](custom-swift-carrier-evidence/baseline.log) record these
ten checks:

| Check | Observable boundary |
| --- | --- |
| Scheme row reaches the peer | The ordinary token enters the actual activation adapter and issues one command. |
| Supersession retains native return | The peer hook returns while native work is held; intermediate waiting work never connects, and only the latest row starts after native return. Scheme evaluation remains usable. |
| Pending navigation parks | A held command remains unreturned after cancellation and a failed drain. Explicit retry observes its later return without replay. |
| Lost opening | No start or activation occurs before the host has an invocation key. |
| Lost return twice | One retained invocation is read again by explicit retry; the action is not replayed. |
| Lost release reply | Same-live-peer absence permits retirement after the peer has already released returned work. |
| Native failure and stale selector | Failure receives no second focus call; a changed saved name refuses without another command or native entry. |
| Peer focus loss and disposal | Focus gain does not revive the hook; host cancellation is observed while the native call remains owned, and disposal rejects new work. |
| Queued native job | A cancelled job held before its claim still owns the runner; its refused claim never enters native focus. |
| Invalid return frames | Partial, oversized and mismatched-key returns consult the retained invocation before retirement. |

The [red control](custom-swift-carrier-evidence/red.json) substitutes an empty
carrier and must fail the actual-peer assertion. Three isolated mutations each
run their target and the ordinary Scheme-row control. The checker requires the
target's named behavioral assertion to fail, the independent control to pass,
and no harness timeout:

| Mutation | Expected failing assertion | Record |
| --- | --- | --- |
| Finish without draining a known invocation | Observation expiry is not navigation return. | [early-peer-return](custom-swift-carrier-evidence/early-peer-return.json) |
| Omit host cancellation after a peer/transport failure | Peer cancellation reaches the host. | [lost-remote-cancellation](custom-swift-carrier-evidence/lost-remote-cancellation.json) |
| Remove the queued-native wait call | Queued native work retains the active invocation. | [unowned-native-queue](custom-swift-carrier-evidence/unowned-native-queue.json) |

One fresh-context reviewer found two test-oracle problems, both corrected before
final measurement. The queued-job test previously sampled zero results after a
pre-wait event; the worker could be preempted before the erroneous early return.
It now waits for entry into the retained wait function or the result callback,
and requires the former before releasing the held job. Its mutation removes
that whole function call. This is a control for that specific mutation, not
proof against every possible edit to the wait function. The early-retirement
test now stops at the missing parked-state assertion instead of continuing to
an unrelated later selection that cannot succeed. The reviewer reported no
remaining bounded-source findings after those changes. See the
[review record](custom-swift-carrier-evidence/review.md) for scope and limits.

Run the modes sequentially from the repository root:

```sh
node docs/research/custom-swift-carrier-evidence/check.mjs --red
node docs/research/custom-swift-carrier-evidence/check.mjs
node docs/research/custom-swift-carrier-evidence/check.mjs --mutation=early-peer-return
node docs/research/custom-swift-carrier-evidence/check.mjs --mutation=lost-remote-cancellation
node docs/research/custom-swift-carrier-evidence/check.mjs --mutation=unowned-native-queue
```

The checker compiles scratch TypeScript inputs and temporarily adds three owned
Swift files to the existing test target. It refuses pre-existing files at those
paths, hashes the generated sources, removes only its unchanged copies, and
compares repository, dependency, compiler-input and emitted-JavaScript identities.
Each JSON record includes the before inventory and matching before/after hashes;
the red and mutant generated Swift identities deliberately differ. The Swift
test filter must execute the exact expected set. Failed compilation, a killed
process or a missing test cannot count as behavioral evidence. Existing tests
outside the selected carrier suite are not claimed to have run.
All five final modes use the same 2,801 recorded input files, unchanged before
and after each run and checked again against the retained files. The
[evidence manifest](custom-swift-carrier-evidence/manifest.json) binds the final
sources, records and reports and records the local toolchain. These runs used
Apple Swift 6.3.3, Node 26.8.2 and macOS 26.6.2 on arm64, with macOS SDK 26.5.
The three new Swift sources pass strict `swift format lint` with four-space
indentation and a 120-column limit. TypeScript compiles in each checker mode;
the JavaScript checker also passes `node --check`.

Graph discovery and candidate coverage could not establish a project or
generation. Initial calls failed at the active incompatible generation; a later
discovery attempt failed to start the daemon. No graph completeness is claimed.
Exact source reads covered the Scheme notification/row path, Swift socket and
engine seams, companion activation/actions/registry and fixtures, and the
retained owner/carrier generators. No daemon was stopped to obtain evidence.

## Remaining adoption work

The next design integrates the shipping native bridge, watcher ownership and
peer/process/window binding, including acquisition failure, permission loss,
replacement and bounded refusal feedback. It must connect the actual native
target and focus action, measure transport/native observation limits, and finish
the duplicate-resource, reordered/nested-group, other-window, hidden-status,
auxiliary/layout-mismatch and incomplete/stale-native-observation controls.

Final experiment bytes still need repeated actual-overlay hidden/shown,
already-selected and recreated-content trials in a new owned pinned TestAnyware
clone, with freshly verified terminal input and trusted Space/scroll/zoom
controls. Original-byte and separately invoked native controls remain required.
This session used no GUI or VM and changed no production or installed sources.
Browser reading, notebook scope, provider loading and final versioned
installation keep their existing owners. Production planning follows the full
live acceptance and its earned review.
