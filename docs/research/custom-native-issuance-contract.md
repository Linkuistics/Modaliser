# Ordered host admission for native image focus

Put admission in Modaliser before starting asynchronous connection or native
work. Keep one active invocation and one replaceable waiting selection across
the editor rows issued by that Modaliser instance. The
[inert prototype](custom-native-issuance-evidence/coordinator.ts) exercises this
host contract; it is not a production transport or an automatic-focus trial.
The [current handoff design](../specs/vscode-native-editor-transaction.md)
records the resulting constraints and the remaining adoption boundary.

The completed [causal controls](custom-native-validation-control.md) justify
retaining explicit native focus as the candidate effect. This investigation
does not repeat that comparison, choose native traversal limits, or claim wider
group/window acceptance. No GUI, installed extension or application was changed.

## Source boundary and alternatives

The current Scheme `focus-editor-tab!` calls `notify-part!` with the originating
peer and token. `current-vscode-notify-runner` is already replaceable and the
host installs outward reach. The serial experiment intercepts this notification
and calls `run-shell-async`; the shell library starts each process from a separate
global-queue closure. Only after that launch and socket connection does the
companion's activation worker acquire the request. Its one-active/latest-waiting
rule therefore orders arrivals, not earlier user issuance.

The existing `editorActivationAdapter` retains pending navigation commands,
cancels superseded active requests, replaces waiting requests and observes focus
loss from enqueue. Its post-command 100 ms observation is not a command timeout.
That behavior remains the companion-side basis. Its current interface has no
native handoff, external cancellation parameter or disposal method; these host
prototype capabilities must not be attributed to the current companion source.

| Alternative | What it buys | What remains wrong or costs more |
| --- | --- | --- |
| Admit synchronously at the host notification seam, then start one worker | Orders before connection and bounds active launches plus waiting work | The live worker must still prove its completion; native/transport adapters remain to be integrated |
| Add sequence numbers to independently launched helpers | Could reject an older arrival at a receiver | Does not bound pre-connection processes or retire cancelled work; still needs host admission |
| Rely only on the companion's existing queue | Reuses its command sequencing | Cannot order requests that arrived in reverse order or bound host launches |

Use the first shape. A native host runner may replace the experiment's helper
or retain a single owned helper behind the active slot; this evidence does not
select the production carrier. No helper or connection is created for a waiting
request. All editor rows, including non-image rows, must cross admission so a
later ordinary editor selection supersedes an earlier image operation.

## Host contract

Submission copies the row's peer/token value and creates a distinct local
invocation. Repeated submissions of the same row are still distinct. The saved
group/slot/name remains with the originating companion; the host never rereads
the focused-peer pointer to retarget an action.

Submission publishes the new waiting slot before it invokes cancellation
callbacks. It completes the displaced waiting ticket without starting its
worker, and cancels the active invocation without releasing it. This publication
order matters even without threads: AbortSignal listeners can synchronously
submit another selection. The retained test first produced starts `[1, 2]`
instead of `[1, 3]`; publishing before notification corrected it.

One worker starts only when the active slot is empty. It owns connection,
navigation, observation and completion for that invocation. A waiting ticket
can be cancelled, including by a focus-loss subscription installed at admission;
later focus gain does not revive it. A fresh explicit selection is distinct.
Subscriptions and callbacks belonging to a displaced or completed ticket must
be released by the integrating adapter. The prototype exposes cancellation;
it does not attach native window notifications itself.

After live selector and native target revalidation, the native worker claims
the one focus dispatch and immediately calls the native adapter in the same
synchronous extent. Cancellation observed by that claim prevents dispatch.
Cancellation after it can prevent later work but cannot retract the call.
There is no queue or await between the claim and call entry. A Swift adapter
must serialize admission, cancellation and the claim with an appropriate short
critical section; the JavaScript prototype establishes no Swift thread-safety
property. Neither the Scheme evaluation lock nor that critical section may be
held across blocking I/O.

Remote cancellation is effective at the host when the host observes it. A
companion cancellation message still in transit is not a local cancellation
fact. The actual carrier must make this observation boundary explicit, maintain
the accepted best-effort selector contract, and revalidate before further
effects. A disappearing marker is neither cancellation delivery nor permission.

The native dispatch is consumed even if the setter fails. A repeated, delayed
or stale callback cannot issue a second call; retry requires a new explicit
selection. A setter return only establishes return, not trusted keyboard focus.

## Return ownership and the open transport question

The prototype's runner promise has a strong contract: it settles only when the
invocation's actual work has returned, including the companion worker's live
navigation/completion where applicable. The coordinator also retains a started
native-call promise independently, so a runner error or an omitted await cannot
release that native call. It closes the old scope before allowing the next
worker to start. Closing dispatch permission does not end cancellation delivery
to the still-active worker. Native failures are returned as values so an
abandoned caller await cannot produce an unhandled rejection. Cancellation and
disposal disable further dispatch, drop waiting work, and retain the active
worker until these returns arrive.

This promise is an adapter obligation, **not an implementation of remote
retirement**. EOF, a frame timeout, a missing result and disappearance of a
status marker cannot resolve it. The retained EOF test cancels the invocation,
checks that the next worker has not started, and then supplies a separate actual
return. It does not simulate obtaining that return after a broken socket.

The existing serial bridge waits indefinitely for `done` on disconnect. Its
helper's process return, the peer's pending navigation and its hook's return are
different facts. The production carrier still needs to resolve this live
completion/liveness problem, including the case where calls return but the
result is lost. Until it does, this prototype intentionally holds the active
slot; bounded memory is not a completed availability design. A timer must not
hide the gap by freeing the slot. No reconnect dialog, receipt history or
recovery protocol is adopted here. Process replacement retains the scope of
[Editor actions use live state](../adr/editor-actions-use-live-state.md).

## Executable evidence

The [tests](custom-native-issuance-evidence/coordinator.test.ts) drive the actual
prototype through its submission, cancellation and focus interfaces. Deferred
runner/native promises stand for external calls; no live peer, AX object or
keyboard event is fabricated as native acceptance. Assertions cover:

- connection delayed behind synchronous admission, replacement across peers,
  and a burst that starts only its first and final selected workers;
- cancellation before dispatch, after dispatch, while waiting, and under
  synchronous callback re-entry;
- a single inline native call, pending-call ownership despite runner failure,
  native rejection and synchronous throw without retry;
- lost observations without false settlement, disposal, same-target distinct
  invocations, completed-scope callbacks and copied target values.

The initial unbounded runner failed the ordering, focus and lifetime assertions.
Two cancellation/disposal tests stalled because the deliberately incomplete
runner never resolved their tickets. An initial unbounded test run was stopped;
the retained checker uses a test-harness timeout. That timeout is not part of the
operation design or evidence of worker return.

Run `node docs/research/custom-native-issuance-evidence/check.mjs` for strict
compilation, named prototype cases, mutation controls, and the existing inert
companion activation tests. The checker builds into an owned temporary directory,
compares named inputs before/after and records each result in
[verification.json](custom-native-issuance-evidence/verification.json).
Mutation controls alter only scratch copies and must fail the intended assertion
while an independent control remains green. The companion tests exercise the
current adapter separately; they do not prove integration with this prototype.
The [review record](custom-native-issuance-evidence/review.md) classifies the two
reproduced lifecycle findings, their fixes and the test-observation correction.

Graph `list_projects` could not start because a pre-coordination or unverified
generation is active. No graph project, generation or coverage was established.
The bounded source reads were the Scheme notification/row path, shell async
launch, companion server/actions/activation, and the retained serial bridge and
fixture. This report makes no exhaustive codebase claim.

## What remains before adoption

The actual carrier must connect this host admission to the real companion
worker, establish trustworthy live completion after disconnect, and reject
stale frames without adding crash recovery. It must exercise observed focus
loss, cancellation and disposal on both sides of native dispatch using the
real seams, not substitute the prototype's deferred promises for that evidence.

The wider native matrix still includes duplicate resources, moved/nested groups,
other windows, replacement, hidden status UI, auxiliary/layout mismatch and
missing/stale observations. The two-group refusal needs fresh terminal input.
Native bounds must be measured, and final experiment bytes must repeat actual
overlay trusted Space/scroll/zoom/terminal checks, including hidden/recreated
content, in an owned TestAnyware clone. Production planning follows those checks
and review of the earned design. Browser reading, notebook scope, provider
loading and final versioned installation retain their separate owners.
