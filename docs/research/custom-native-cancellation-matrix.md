# Composed image cancellation and actual return

This design experiment extends the [source-retirement candidate](custom-native-source-retirement.md)
and [disposed-cleanup candidate](custom-native-disposed-cleanup.md). It remains
unshipped. The final frozen cohort passes 20 runtime checks and preserves two
executable ownership counterexamples. The saved peer/group/slot/exact-name selector and
[live-state contract](../adr/editor-actions-use-live-state.md) remain authoritative.

## Ownership correction

The inherited companion detached its image preparation response with `void
respond()`. Cancellation could return the image hook and activation while the
response still awaited the public `vscode.getEditorLayout` call wrapper. The
Swift carrier correctly joined its own native worker, but had no way to know
that the peer's reported return omitted this work.

The final [companion candidate](custom-cancellation-evidence/peer.ts) gives the
current image invocation one pending response promise. The existing `reading`
guard permits one response at a time. Hook cleanup synchronously closes image
request admission, then joins that promise before removing the marker and
returning. Cancellation still rejects use of the response immediately; it does
not settle the call. A response error is caught into the same owned promise.
Socket EOF does not resolve it.

Closing request admission is also necessary on normal completion. The one fresh
adversarial review found that simply joining the current promise left a gap:
normal `native-return` resumes the hook without aborting its signal, so a late
matching request could replace the already-joined promise. Closing admission
before the join prevents that request from starting. This state belongs only to
the current invocation and is discarded with it; it adds no recovery history.

Two executable counterexamples establish these distinct failures:

- [Detached layout response](custom-cancellation-evidence/detached-layout-counterexample.json):
  the layout wrapper remains held after cancellation, peer activation return and
  host `retained = 0`. Releasing the wrapper later produces its actual return.
- [Late request during normal return](custom-cancellation-evidence/late-layout-open.json):
  hold normal hook return, submit a matching validation request with its layout
  wrapper held, then release the hook. The joined-but-open candidate retires with
  that new wrapper still pending. The
  [final refusal control](custom-cancellation-evidence/late-layout-sealed.json)
  receives `refused` before any new layout call starts.

The latter request is an adversarial peer-protocol stimulus. The ordinary Swift
worker makes exactly two sequential image exchanges; it does not itself issue
that third request. Keeping the admission boundary closed makes the finite
response ownership explicit rather than depending on that scheduling accident.

## Runtime boundaries

The experiment uses the real Swift host, existing admission owner, real local
socket carrier, actual companion activation adapter, public workbench navigation
and layout commands, native AX observation, and the AXFocused setter. The native
and I/O workers are independent. The
[trial driver](custom-cancellation-evidence/matrix-trial.mjs) holds each wrapper
independently and records host and peer state before cancellation, while held,
after release, after explicit listing and after disposal.

The gates delay wrapper return after real work has reached the indicated point.
They do not claim that macOS or VS Code was forced to hang inside its API.
`native-queue` pauses the scheduled native job before preparation; `prepared-return`
pauses after preparation returned its target-owning closure but before the focus
claim. `focus-return` pauses after the actual AX setter and before its closure
returns. Separate companion gates hold navigation, first preparation layout,
second validation layout, hook return and outer activation return.

No per-selection helper process exists in this composition:
[ImagePreparation.swift](custom-cancellation-evidence/ImagePreparation.swift)
runs in the retained native worker and returns a closure owning the final AX
target. Thus helper-return is inapplicable to this candidate, rather than an
untested helper being counted as complete. Electron processes used by the test
driver are measurement controls, outside the selection operation.

The fixed experiment transport interval is one second. A failed drain parks the
same cancelled invocation. Holding a wrapper through both that observation and
an additional delay must preserve ownership. These values are test inputs,
not a promise that a native call returns within one second or an adopted product
budget. EOF, expiry, absent markers and successful launcher exit supply no call
return evidence.

## Final matrix

The [cohort record](custom-cancellation-evidence/cohort.json) covers the unchanged
final subject from 13:07:18 to 13:10:07 UTC on 14 September 2026. The
[offline results](custom-cancellation-evidence/verification.json) derive the
counts below from the complete raw samples. Each held-call row keeps one active
invocation and its watchers through transport stop and a further 1.2-second hold.
Supersession additionally retains one latest waiting value.

| Boundary or fault | Observed result |
| --- | --- |
| Navigation wrapper, disconnected | One activation stays retained; no native preparation or replay |
| First companion layout read, cancelled | Hook and activation wait for that response; no native focus |
| Second validation layout read, cancelled | First response has returned; the independently held second response stays owned |
| Native AX preparation read, cancelled | Observation and source references stay owned; no further image reads after cancellation |
| Queued native job, disconnected | Peer can retire first; the host waits for the job to refuse preparation and return |
| Prepared target closure, cancelled | Target-owning closure stays pending; the eventual focus claim refuses |
| Entered native setter wrapper, disconnected | One prior setter call; host ownership outlives peer return and ends only after wrapper return |
| Hook return and outer activation return, independently disconnected | Each gate prevents peer return until released; one prior native call, no replay |
| Lost opening reply | No activation or native call; later work can use the same peer |
| Lost initial and first-drain return replies | Already-returned work stays parked until an explicit listing observes it |
| Lost release reply | Same live peer reports `absent` to the drain; one activation and one native call |
| Three superseding selections while the first job is queued | Two displaced waiting values return cancelled without work; only the final saved text value starts after retirement |
| Wrong-key return while native preparation is held | Host cancels and drains its original key; pending read stays owned, no native focus |
| Native application and window departure | Actual notification precedes cancellation and carrier stop; focus regain does not revive work |
| Retired raw callback cookie during a successor's queued job | Cookie is rejected; successor remains current and completes its single native call |
| Late image request during normal hook cleanup | `refused` before a new layout call begins |
| Actual F6/h overlay row path, hidden and already-selected image | Trusted Space scrolls 0 → 441 px in each case; zoom remains 100%, terminal bytes unchanged |

The native departure controls hold the companion's competing source-close
reaction. Cancellation arrives 69.058 ms after connect for application departure
and 186.564 ms for window departure, both before the one-second observation
deadline. These are observations in this cohort, not latency bounds. The
[natural application run](custom-cancellation-evidence/application-source-eof-first.json)
instead receives source EOF about 4 ms before the native notification. Its
cancellation is safe, but it supplies no native-first evidence. The
[source-close gate](custom-cancellation-evidence/source-binding.ts) isolates the
native cause without invoking host invalidation itself.

Both final image trials enter through the real Scheme listing and selected row.
Their [hidden](custom-cancellation-evidence/final-hidden-after.png) and
[selected](custom-cancellation-evidence/final-selected-after.png) screenshots are
supported by fresh terminal markers, trusted DOM key events, native entry/return,
peer activation return, tab snapshots and unchanged zoom; the screenshots alone
are not the keyboard oracle.

The frames named `final-*-overlay.png` show Code without a painted overlay panel.
The operation evidence is the actual F6/h Scheme provider/listing/row path and its
native/peer/keyboard records, not visible-panel proof. This cohort therefore does
not qualify panel paint or cold presentation; loading remains k32 and complete
final acceptance k151 must include an actually visible panel. The cause of the
missing painted panel is not established here.

## Retention and predecessor reconciliation

The Swift carrier joins every scheduled native job, including a job cancelled
before preparation and a preparation that fails after cancellation. It can
observe peer retirement while a native wrapper remains held; it cannot publish
the host result until that wrapper returns. The image observation owns its
application/window references during reads. Its returned focus closure owns the
final target through the setter's return. Watchers stay installed while selection
work is retained, even after readiness and the binding worker have been revoked.

The k153 process owner, synchronous registration cancellation, source-read checks,
source-worker completion ordering and numeric callback route are inherited. The
independent k153 source-read and source-return controls still establish those
boundaries; they are not relabelled as image-preparation tests. The k152
disposal-before-transport and held entered-focus controls remain independent
evidence. Its later listing still retries a parked invocation even when disposal
or readiness refuses a row. Actual return alone does not schedule that retry.

The additional companion join extends this accounting to public layout reads.
It retains one current response, not a list of cancelled promises. Waiting host
selections contain the saved target and bounded cancellation/result state; they
create no connection, native preparation or companion activation until the old
invocation retires. A newer waiting value replaces the previous one.

## Evidence and limits

The owned TestAnyware clone is `custom-cancellation-k154`, a new macOS 26.5
(25F71), arm64 clone at 1920 × 1080, running VS Code 1.137.0. All GUI and native
actions occur there. No host GUI, host install,
shipping source change or production companion deployment belongs to this work.
The sources and drivers are in [custom-cancellation-evidence](custom-cancellation-evidence).
Build records include the actual Swift compilation inputs and companion input
and output hashes. Before/after guest inventories cover the complete two app
bundles, installed extensions, Scheme `sys` tree, config and fixture inputs.
The binary comparison checks the compiled and deployed executable bytes,
normalizing only the trailing ad hoc signature and its two size fields. The
final cohort compares 3,262 guest file identities and 47 measurement-source and
fixture identities before and after, with no changes. Compiled and deployed
executables match over 22,584,240 normalized prefix bytes. The offline
[provenance check](custom-cancellation-evidence/provenance.json) also connects
all four retained companion variants to all 40 compiled output files in both
deployed copies for their respective cohorts. Archive hashes are retained in
[archives.json](custom-cancellation-evidence/archives.json).

The detached and joined-but-open subjects, their inventories and their raw
counterexamples are preserved separately. The earlier joined-layout cohort is
diagnostic evidence; final acceptance uses the closed-admission candidate.

The intermediate causal preflight has no completed after-inventory and is not
acceptance evidence. Earlier incomplete measurements include VM-agent request
timeouts and a supersession oracle that incorrectly expected a distinct
`superseded` outcome; the actual owner correctly reports displaced waiting values
as `cancelled`. Those records remain labelled separately. The final request
fixture publishes a complete peer reply atomically to a unique file; launching
it once and polling that file avoids relying on the agent's process-exit report
without retrying a mutating request. The final cohort finishes every edit before
measurement and checks every step's exit and every before/after identity.

Tier 2 graph evidence used the project `Users-antony-Development-Modaliser`.
[Coverage](custom-cancellation-evidence/graph-coverage.json) at full generation
2026-09-14T13:06:57Z checked 71 source and fixture paths. The SVG was excluded by
suffix and fixture settings had untracked freshness; both were read directly.
Graph traces sometimes resolve into predecessor copies, so exact source and
build inventories establish the actual composition. No recorded gap is only a
best-effort signal, not a completeness proof.

The review's admission finding was valid and actionable; its requested second-read
control was also applied. Both are covered by executable seams, so no additional
review round was needed for this leaf. The
[predecessor verifiers](custom-cancellation-evidence/predecessor-verification.json)
pass unchanged. The new verifier rejects seven deliberately corrupted evidence
records, including early retirement, early teardown, post-cancellation focus,
transport-first departure, replay, untrusted keyboard input and changed identity.
These checker controls are separate from the two executable broken subjects.

The [final teardown](custom-cancellation-evidence/cohort.json) records no retained
selection, source worker, watcher or image hook. The
[owned clone was stopped](custom-cancellation-evidence/vm-stop.json) before task
retirement. The k148 parent completion check combines this matrix with k152's
disposed cleanup and k153's source/registration lifetime; its obligations are
satisfied within the stated wrapper and live-process limits.

Runtime qualification is bounded to the recorded single-group image composition.
Synthetic retired-cookie delivery does not establish an actual queued OS callback
after notification removal. Departure observations do not establish a worst-case
notification latency. No test proves forced interruption of an entered AX call,
VS Code command or process-loss recovery. Wider binding remains k149;
acquisition, permission loss, unavailable-origin feedback and product limits
remain k150; complete immutable acceptance and earned design review remain k151.
Browser/notebook behavior, loading k32 and fresh versioned installation k25 retain
their existing scope. No custom-focus waiver or production planning is earned.

Replay the saved evidence without a VM:

```sh
node docs/research/custom-cancellation-evidence/verify.mjs
node docs/research/custom-cancellation-evidence/provenance.mjs
```

For a new owned guest, `build.mjs final` temporarily injects the Swift sources and
restores the production tree; `companion.mjs final-causal` builds the final peer.
The compiler staging directory must be absent. Package its `package.json`,
`README.md` and `out/src` as `/tmp/modaliser-k154-companion.tgz` for setup.
Prime the new guest's `/tmp/k141-modaliser.zip` and `/tmp/k141-vscode.zip` from
the listed app archives before running `setup.mjs final`. It consumes those
archives, the current-resource archive and the fixtures. Complete guest permissions, open the two single-group
tabs, run the terminal fixture and set image zoom to 100% before `cohort.mjs`.
`deploy-companion.mjs` changes only an already idle owned guest. The corresponding
`detached-layout`, `joined-layout` and `sealed` build variants select the retained
counterexample sources. Test drivers are pinned to this experiment's VM id; a
new reproduction must deliberately repin that owned id and create its own records.
