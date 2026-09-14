# Native image selection: permission loss without application departure

The permission-feedback candidate can retain a ready source after confirmed
Accessibility denial while VS Code remains foreground. In the fixed diagnostic
cohort, Modaliser's fresh trust checks return false and an actual AX read returns
`apiDisabled`; the controller still reports ready. Four terminal printable/arrow
controls arrive before denial, none arrive during denial, and all four arrive
after restoration in the same processes.

This closes the stimulus and failing-baseline child
`custom-native-permission-stimulus-k161`. Its parent
`custom-native-permission-revocation-k160` remains open:
`custom-native-permission-input-k162` owns ordinary input qualification and
`custom-native-permission-retention-k163` owns the complete permission-loss
lifecycle. The experiment does not provide either remedy.

## Subject and boundary

The [subject manifest](custom-permission-revocation-evidence/subject.json)
identifies the inherited [permission-feedback candidate](custom-native-permission-feedback.md),
ten injected Swift sources, the diagnostic executable and the guest stimulus.
Removing one explicit `permission-sample` fixture case from the diagnostic
controller yields byte-identical k159 controller source. The other candidate
Swift inputs are unchanged. The new case runs on a later main-loop tick outside
Scheme admission, samples calling-process trust before and after a real
focused-window AX read, and records the returned value/error and saved-window
comparison. It deliberately leaves authority and feedback unchanged.

The compiled diagnostic executable is SHA-256
`977bc562a60fe898e5ec30a2b4c155ca37fba0861b9ffa3986f2c80fb4c5c1b5`.
The guest-signed executable is
`2639b13b1517f67e8d249d8e64073a71214e548ecdc10dc1f32539ce81782ddd`.
The [binary comparison](custom-permission-revocation-evidence/diagnostic-binary-identity.json)
matches all 22,658,976 bytes before the signature after normalizing only the two
signature-length fields. The [build record](custom-permission-revocation-evidence/diagnostic-build.json)
and [restoration check](custom-permission-revocation-evidence/production-input-verification.json)
cover 2,442 original production/dependency inputs. No production source change
ships from this experiment.

The owned `custom-permission-revocation-k160` TestAnyware guest ran
[macOS 26.5 (25F71), arm64](custom-permission-revocation-evidence/environment.txt)
at 1920 × 1080, with VS Code 1.137.0. Modaliser PID 1234 and Code PID 757 have
matching identities and start times in the
[before](custom-permission-revocation-evidence/processes-before.txt) and
[after](custom-permission-revocation-evidence/processes-after.txt) records.
The guest is [stopped](custom-permission-revocation-evidence/vm-stop.json).
All GUI, installation and permission actions occurred there.

## The real stimulus

[PermissionStimulus.swift](custom-permission-revocation-evidence/PermissionStimulus.swift)
walks only the open Accessibility Settings window, bounded by node and depth
guards. It requires exactly one checkbox with identifier `Modaliser_Toggle`,
requires Code foreground before changing it, and performs one AX press. It
records the native return separately from readback of the checkbox state.
Apple defines [AX press](https://developer.apple.com/documentation/applicationservices/kaxpressaction)
as a click-like action and documents the
[native action's return](https://developer.apple.com/documentation/applicationservices/1462091-axuielementperformaction).
The experiment relies on observed state and actual Modaliser AX results as well.

A successful press can return before Settings publishes the new value. The
helper therefore repeats only readback, with a 100-read cap and a two-second
between-call guard. The guard cannot interrupt an entered AX call and is not a
product limit. The complete emitted JSON follows the actual press and readback
returns. The final restoration launcher reported a timeout despite that complete
output; subsequent Modaliser trust/AX success establishes restoration, not helper
process exit. No ambiguous response causes another blind toggle.

Helper trust proves only the helper's access. Separate Modaliser samples prove
its permission state: Apple identifies
[`apiDisabled`](https://developer.apple.com/documentation/applicationservices/axerror)
as disabled accessibility access. Both native subscriptions and the companion
window remain observed; the journal records no application departure, source
invalidation or new binding generation during the measured interval. Code PID
757 is foreground before and after each switch action and each diagnostic read.
This is a bounded correlation across those observations, not an assertion about
every unobserved instant.

## Fixed cohort

The [cohort record](custom-permission-revocation-evidence/final-cohort.json)
brackets each input interval with fresh in-process permission samples and unique
passive runtime captures. F8 establishes terminal focus while permission is
granted. The driver then sends q, Down, x and Up as explicit key-down/key-up
pairs in each phase. It does not issue another focus command during denial or
restoration.

| Phase | Fresh Modaliser trust | Actual AX return | Ready / generation | Terminal controls received |
| --- | --- | --- | --- | --- |
| Granted | true before and after input | success | true / 1 | q, Down, x, Up |
| Denied | false before and after input | apiDisabled (-25211) | true / 1 | none |
| Restored | true before and after input | success | true / 1 | q, Down, x, Up |

The granted and restored AX values identify the same saved source window.
Terminal focus is present in each fresh runtime capture; positive keyboard
events are trusted and unmodified. The group/strip is unchanged. Source work
and both watcher classes remain present, with no selected invocation or native
focus entry. See the denied
[before](custom-permission-revocation-evidence/final-denied-before-state.json) and
[after](custom-permission-revocation-evidence/final-denied-after-state.json),
[screenshot](custom-permission-revocation-evidence/final-denied-after.png), and
[restored control](custom-permission-revocation-evidence/final-restored-after-state.json).
The missing bytes establish an input failure in this cohort; they do not assign
its cause to the event tap, dispatch, reinjection or the guest input transport.

The [before](custom-permission-revocation-evidence/final-before-identity.txt) and
[after](custom-permission-revocation-evidence/final-after-identity.txt) inventories
match 3,264 guest input files: both apps, installed extensions, all 93 runtime
`sys` files, configuration, fixtures and the stimulus executable.
[Thirty-nine host inputs](custom-permission-revocation-evidence/measurement-before.json)
are unchanged through the
[final cohort](custom-permission-revocation-evidence/measurement-after.json).
Mutable journals and editor state are observations. Host receipt times and guest
AX/CDP times are compared within their own clock domains.

## Verification and exclusions

Run the offline evidence verifier from the repository root:

```sh
node docs/research/custom-permission-revocation-evidence/verify.mjs
```

The [verification result](custom-permission-revocation-evidence/verification.json)
records the failing-baseline assertions, process and input identity checks, and
five rejected corruptions. The one
[fresh-context review](custom-permission-revocation-evidence/review.md)
found missing input-attempt validation, stale captures and disagreement between
reported permission fields and their journal evidence. Completed input receipts,
unique publications, clock-domain ordering and full journal comparisons address
those defects; the counterexamples are executable verifier checks.

The [complete action log](custom-permission-revocation-evidence/actions.jsonl)
retains unsuccessful setup and pilots. Exclusions are explicit:

- The early denied F8 request did not establish terminal focus. Its subsequent
  absent keys cannot qualify terminal input. A later pilot established focus
  before revocation, and the final cohort repeats that stronger control.
- Semantic Settings press returned HTTP 400. A malformed modifier-key request
  was rejected. Neither establishes a permission transition.
- The first diagnostic compile used optional binding on a nonoptional PID and
  failed; original source restoration still ran. The retained build fixes that
  diagnostic-only compile error.
- A newly signed executable initially encountered the previous permission entry.
  Setup included a startup relaunch and removal/re-addition of that entry.
  Stale journals from the previous process are excluded. These are setup actions,
  not a live recovery remedy.
- The [immediate-read pilot](custom-permission-revocation-evidence/diagnostic-pilot-cohort.json)
  stopped when the switch had not yet published its changed value.
  A [later sample](custom-permission-revocation-evidence/pilot-delayed-off.json)
  confirmed actual denial. The
  [earlier stimulus](custom-permission-revocation-evidence/pre-stable-stimulus/PermissionStimulus.swift)
  is retained.
- The [rejected clock-ordering cohort](custom-permission-revocation-evidence/excluded-clock-ordering/final-cohort.json)
  compared host receipt times directly with the guest clock. Its inventory walk
  also overlapped cohort startup. It is excluded from the fixed final
  qualification; the later cohort starts after the complete before inventory.
- The Code screen-reader suggestion and macOS Tips notification remain visible
  in final screenshots. Neither was acted on; fresh runtime focus and the
  granted/restored controls establish the measured terminal state.

Graph-first discovery used Tier 2 verification. The retained
[coverage record](custom-permission-revocation-evidence/coverage.json) is a
best-effort index signal. Exact source supplements new or changed files and
heuristic traces that resolved duplicate research copies incorrectly.
The final generation is `2026-09-14T16:41:05Z`: 43 checked paths have matching
metadata with no recorded issue; the SVG is excluded by suffix and the fixture
settings file is untracked by the index. Both fixtures were read directly.

## Remaining design work

The ready-state diagnostic is independently useful, but it closes none of the
original k160/k158/k155 lifecycle conditions. The rollup remains:

| Original obligation | Current evidence / owner |
| --- | --- |
| Actual acquisition denial, no-origin notice, departure and expiry | k157/k159 retain those controls; k162/k163 must preserve and rerun them on their final candidate. |
| Ordinary input during actual denial | k161 supplies a reproducible failure; k162 must determine the cause and qualify a remedy or supported refusal. |
| Immediate authority revocation, stale readiness/callback refusal, acquisition and selected work | k163; this diagnostic intentionally leaves the inherited failure visible. |
| Held source/read/return, image/prepared/focus-return, parked cleanup/disposal and subscriptions | k163; no held-work experiment was performed here. |
| Fresh explicit painted-overlay image retry on final fixed inputs | k159 remains the predecessor control; k162/k163 must rerun it. This terminal restoration is not that image control. |
| Numeric/acquisition/peer-replacement policy and final acceptance | k156 and k151 respectively, after the permission subtree's full rollup. |

The live-state ADR remains unchanged: restoration alone grants no new selection
authority and cannot replay a refused row. No new ADR or production planning is
earned by this diagnostic.
