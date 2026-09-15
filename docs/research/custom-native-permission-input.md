# Ordinary input after Accessibility denial

The active event tap is implicated in the denied-input failure. Ordinary keys
reach Modaliser's callback and are returned unchanged, yet never reach the
focused Code terminal. Stopping that tap restores input while the same
Modaliser process still reports Accessibility denial. A suspension candidate
restores input after loss is observed, clears the old modal, and permits a
fresh image selection after restoration. It does **not** close the transition:
the first key can be lost when that key is what makes the callback observe
denial. Forwarding that current event through the callback proxy also fails.

This is the deliverable of `custom-native-permission-suspension-k164`, the first
child of `custom-native-permission-input-k162`. The later
[input acceptance report](custom-native-permission-input-acceptance.md) reconciles
the complete parent contract under the human-accepted live-transition limitation
and closes k162/k165. `custom-native-permission-retention-k163` still qualifies
source authority and held native work. Nothing here ships a capture change or
grants adoption of the image handoff.

## Exact subjects and scope

The [subject manifest](custom-permission-input-evidence/subject.json) identifies
three separately compiled/deployed experiments: passive diagnostic capture,
suspension with generation fences, and a callback-proxy forwarding control.
The final cohort uses the suspension candidate in Modaliser PID 1672 and Code
PID 777, with unchanged process start times throughout. The
[build driver](custom-permission-input-evidence/build.mjs) temporarily injects
the experiment and restores the original `Sources` bytes after compilation.
Build manifests enumerate source, package and dependency checkout inputs.
Executable comparison retains every byte before the trailing signature except
two signature-length fields; it does not exclude executable sections to make
the comparison pass.

All GUI, installation and permission activity belongs to the new pinned
`custom-permission-input-k162` TestAnyware guest. The guest runs macOS 26.5
(25F71), Code 1.137.0 and the same fixture companion/resources as k161.
The host compiler is Swift 6.3.3; [environment details](custom-permission-input-evidence/environment.json)
and [all driver receipts](custom-permission-input-evidence/actions.jsonl) are
retained. The three arms use separate Modaliser launches during setup. No
measured cohort uses restart as a remedy.
The [owned guest was stopped](custom-permission-input-evidence/vm-stop.json)
after both complete inventories and all final runtime observations returned.

The controller inherits k161's observation-only permission sample and k159's
native notice lifetime. Its only additional controls snapshot the bounded
keyboard probe and stop capture explicitly for diagnosis. The source-binding,
carrier, image preparation and retained-return helpers remain byte-identical.
[The provenance check](custom-permission-input-evidence/subject.mjs) verifies
that inheritance, every replacement's compiled hash and restoration of the
ordinary source inputs. It does not re-qualify held native work under denial.

## Capture-path discrimination

The [diagnostic cohort](custom-permission-input-evidence/diagnostic-cohort.json)
uses k161's background Settings AX checkbox action. Code is already foreground
and its actual terminal textarea is observed before the permission change.
Each phase sends `q`, Down, `x`, Up with completed physical down/up receipts,
fresh nonce-bound passive runtime samples and fresh calling-process AX reads.
No requested F8 is accepted as proof of focus. Host receipt times and guest
AX/CDP times are compared only within their own clock domains.

| Diagnostic phase | In-process trust / AX read | Tap key callbacks | Terminal bytes |
| --- | --- | ---: | --- |
| Granted | true / success | 8, all passed | `q`, Down, `x`, Up |
| Denied, active tap | false / `apiDisabled` | 8, all passed | none |
| Denied, explicit tap stop | false / `apiDisabled` | 0 | all four |
| Restored, tap still stopped | true / success | 0 | all four |

All four phases keep Modaliser PID 891 and Code PID 777. The
[bounded probe](custom-permission-input-evidence/InputProbe.swift) records entry,
dispatch disposition, reinjection attempts and tap enablement in memory. Each
measured sequence interval is complete even though older setup events have
fallen out of its 512-record ring. No denied diagnostic key is suppressed by
the registry or synthetically reinjected. The before/after terminal focus and
tab/group observations agree.

These observations rule out missing guest transmission to the tap, registry
suppression, buffered reinjection and an unfocused terminal for this failure.
They implicate the active tap's downstream delivery under permission denial;
they do not identify an undocumented WindowServer/TCC implementation detail.
Apple documents the normal callback contract as returning an event to the
event system, with a null return deleting it. This experiment shows why returning
the original event cannot by itself establish delivery under denial.
[CGEventTapCallBack](https://developer.apple.com/documentation/coregraphics/cgeventtapcallback)

## Suspension candidate

The experimental [capture](custom-permission-input-evidence/KeyboardCapture.swift)
checks promptless `AXIsProcessTrusted()` on its dedicated tap thread, both at
callback entry and between run-loop turns. On observed loss it disables the
tap, invalidates the keyboard generation and discards transient capture state.
The [library](custom-permission-input-evidence/KeyboardLibrary.swift) queues
canonical modal cleanup through the existing evaluation fence, discards any
transient state installed by an already entered handler, and only then marks
cleanup complete. A later fresh granted observation can re-enable capture.
No process restart or old selection replay is used to resume shortcuts.

Queued hotkey and modal callbacks retain their original generation. Detached
buffers retain that generation through each later dispatch/posting boundary.
The one [adversarial source review](custom-permission-input-evidence/review.md)
found the missing detached-buffer fence; the retained red case and executable
counter-control verify the correction. The generation check also covers repeat
loss and refuses resumption before cleanup. These checks do not retract an
already admitted synchronous call or arbitrary Scheme work already executing.

The 0.25-second polling cadence is an experiment setting, not a guaranteed
detection deadline. A busy main loop can delay Scheme cleanup; capture remains
suspended until that cleanup completes. Denied shortcuts are unavailable.
Ordinary-input success below is qualified **after suspension**, not throughout
every permission-transition schedule.

## First-event counterexamples

The [immediate-transition driver](custom-permission-input-evidence/edge.mjs)
places no deliberate settling delay between the background switch returning
and the first key. The terminal is observed before changing permission and
the bounded probe identifies the callback that sees denial.

| Arm | First `q` | Later Down, `x`, Up | Loss observed after switch return |
| --- | --- | --- | ---: |
| [Suspension](custom-permission-input-evidence/pilot-edge-check.json) | lost | delivered | 63 ms |
| [Callback proxy](custom-permission-input-evidence/proxy-edge-check.json) | lost | delivered | 81 ms |

In the second arm the current original key event is synchronously posted through
`event.tapPostEvent(proxy)` and the callback returns nil. Apple describes that
API as inserting the event where a callback return would enter the stream.
[tapPostEvent](https://developer.apple.com/documentation/coregraphics/cgevent/tappostevent(_:))
The [exact alternate capture](custom-permission-input-evidence/proxy-KeyboardCapture.swift),
build/deployed identities and native forwarding record are retained. The
result rejects this specific repair; it does not establish that every native
capture strategy must fail. The final candidate returns to the simpler
suspension behavior. Faster polling or later settled successes cannot erase
either first-key counterexample.

The [frozen final immediate sample](custom-permission-input-evidence/final-edge-check.json)
delivers all four keys: its probe records suspension before any ordinary key
callback, with only a later disabled-tap notification. The same source therefore
has both a successful transition schedule and a demonstrated first-key failure.

## Final qualification and preservation controls

The [final verifier](custom-permission-input-evidence/verify.mjs) passes with
3,264 unchanged guest input identities covering both app bundles, installed
extensions, all 93 runtime `sys` files, config, fixtures and helpers. Its 71 host
measurement inputs are fixed before input measurement and unchanged afterward,
including the source
replacements, drivers, oracle and build/deployment identities. Runtime
observations are nonce-bound; reused snapshots cannot pass as fresh focus.

The [retained result](custom-permission-input-evidence/verification.json)
establishes:

- Settled granted/denied/restored `q`, Down, `x`, Up with actual process trust,
  AX error, terminal focus, native tap disposition and completed input receipts.
- A painted old editor list dismissed on denial, ordinary `q` and Down during
  denial, and ordinary `h` after restoration with no old row admission or native
  image focus. A later list requires a new explicit selection.
- No-origin native permission feedback, expiry while the actual Modaliser menu
  remains open, and cleanup after real Finder departure. The two denied input
  keys still reach the terminal. These preservation controls explicitly use the
  existing controller's prepare/admit fixture seam while the keyboard route is
  suspended; they do not claim that denied F6 is available or that suspension
  already drives product feedback automatically.
- The common-mode notice expiry occurs after 8.003 seconds in
  `NSEventTrackingRunLoopMode`; the [retained screenshot](custom-permission-input-evidence/final-tracking-expired.png)
  and OCR still show the open menu after the notice has disappeared.
- An actual painted fresh list after restoration, selection of its saved image
  row, and one trusted unmodified Space delivered to that image. The selected
  image scrolls from 0 to 441 at unchanged 100% zoom; the terminal gets neither
  the selection nor Space. This is separate from a screenshot taken merely
  after requesting the overlay.
  The [painted list](custom-permission-input-evidence/final-retry-overlay.png),
  [selected image](custom-permission-input-evidence/final-retry-before-state.json)
  and [keyboard effect](custom-permission-input-evidence/final-retry-after-state.json)
  are independently inspectable.

The inherited source can still report ready after the fresh denial sample.
The ordinary-input cohort preserves that counterexample rather than changing
source authority to make the input test pass. k163 still owes actual loss during
acquisition, ready/selected and independently held native work; retained work
and subscriptions must survive until actual return. The later transition ADR
and input acceptance explicitly permit live-transition loss while preserving
settled input, no duplication and no stale replay. The no-restart and live-state
contracts remain unchanged.

## Verification and exclusions

Run the offline evidence checks from the repository root:

```sh
node docs/research/custom-permission-input-evidence/subject.mjs
node docs/research/custom-permission-input-evidence/verify.mjs diagnostic
node docs/research/custom-permission-input-evidence/replay-check.mjs reviewed
node docs/research/custom-permission-input-evidence/replay-check.mjs
node docs/research/custom-permission-input-evidence/verify.mjs final
```

The final verifier rejects the five inherited counterexamples: missing input,
an uncompleted key, stale focus, a reused after snapshot and contradictory trust
in the exact journal. It also rejects a lost native interval and false terminal
input success. A passing verifier means these bounded evidence assertions hold;
it does not mean the unresolved first-event requirement passes. The standalone
Swift gate check exercises stale generations, cleanup ordering and repeated
loss. No production feature test or held-native-work acceptance is claimed.

- `diagnostic-*` and `pilot-*` precede the final full runtime inventory. Their
  exact compiled/deployed subjects and observations are retained, but they are
  not retroactively called a fully frozen runtime cohort.
- `pilot-stale-*` stops on an OCR false negative before permission changes.
  Its screenshot actually shows both rows; OCR reads the bold `g` in
  `focus.svg` as `e`. The corrected bounded row predicate accepts that observed
  ambiguity, with the retained screenshot, exact saved token and native image
  mapping as separate evidence. `pilot-two-*` is the complete pilot using it.
- Permission resets and launches are setup only. `tccutil reset` does not prove
  running-process denial; every measured loss uses the real background Settings
  switch and fresh in-process observation. An initial reset using the wrong
  bundle identifier, unsupported semantic press calls, a screenshot option
  error, and early setup grants of a superseded binary are excluded setup
  attempts, retained in the action log. A close click on a disappearing Code
  toast opened a microphone prompt; that prompt was denied before measurement.
- Guest setup establishes 100% image zoom and actual zero scroll before the
  final freeze. No observation rewrites the page, fixture image or terminal log
  to manufacture a key effect.
- A launcher timeout with complete helper JSON proves those returned native
  reads, not helper process exit. Unique atomic publications establish runtime
  and inventory completion. No timeout is treated as cancellation or an
  outstanding native operation's return.
- The callback-proxy build is a retained failed control, not the final remedy.
  The immediate-switch failures remain first-class exclusions from full input
  qualification. The final settled result cannot close k162 by itself.

Graph discovery used Tier 2 verification for the production capture/dispatch
path and exact source for material closure bodies. The graph does not establish
all closure call edges. [Coverage](custom-permission-input-evidence/graph-coverage.json)
records the checked paths; the untracked Scheme recovery was read directly.
No recorded gap is a best-effort signal, not proof of complete concurrency
coverage. All predecessor evidence remains unchanged.
