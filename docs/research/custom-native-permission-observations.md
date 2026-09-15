# Native permission observations and queued readiness

## Decision

**Reject the attempted source-authority repair.** A fresh `AXIsProcessTrusted()`
result can be true while a native AX read in that same process returns
`apiDisabled` (`-25211`). In the retained candidate, that disagreement leaves
acquisition authority live and allows an already queued callback to publish
readiness. Ordinary keys also disappear after passing through the enabled tap.
The native reads and ordinary input recover after a real Settings restoration
without restarting either application.

The [current spec](../specs/vscode-native-editor-transaction.md) now distinguishes
trust status from usable native access. Observed native denial must revoke
source, pending-preparation and admission authority at the existing memory
arbitration and coordinate capture suspension. Positive trust alone cannot
erase that failure or qualify capture recovery. The observation and recovery
mechanism remains to be designed and qualified in k172; no new polling/native
probe architecture is selected here.

This is the independently verifiable observation slice
`custom-native-permission-observations-k171`. The original authority acceptance
remains in k169, with k172 next. k170 retains the independent selected/native/
parked return cases and complete k163/k160/k158/k155 reconciliation. Production
adoption, product limits, final layout acceptance, browser/notebook scope,
provider loading and versioned installation keep their existing owners.

## Frozen counterexample

The final diagnostic used macOS 26.5 (25F71), Code 1.137.0, Modaliser PID **1476**
and Code PID **763** in the owned `custom-permission-authority-k169` guest.
Code remained the foreground target during the denied and restored samples.
The same terminal element and terminal token were observed across restoration.
The [oracle result](custom-permission-authority-evidence/observation-check.json)
and [driver record](custom-permission-authority-evidence/final-observation.json)
bind the following observations to fresh in-app journal entries and passive
CDP publications:

| Sample | Trust before / after AX read | AX result | Source ready | Acquisition wanted |
| --- | --- | --- | --- | --- |
| Denied, before input | true / true | apiDisabled | false | true |
| Denied, after input | true / true | apiDisabled | false | true |
| Queued callback released | true / true | apiDisabled | **true** | true |
| Restored, before input | true / true | success | true | true |
| Restored, after input | true / true | success | true | true |

The held callback came from an actual completed source observation and queued
main-loop publication. Releasing it invokes that exact callback. Between the
first denied sample and the bad publication there is one `binding-ready`, no
new acquisition, no permission revocation, no row admission and no selected
native operation. The source generation stays the same, and the source AX-read
counter does not advance. The diagnostic AX samples deliberately record facts
without changing authority; they do not stand in for a product loss route.

The denied physical cohort was `q`, Down, `x`, Up. All eight down/up events
entered the tap and took its pass branch. **No key event reached the observed
DOM terminal and no bytes reached the terminal probe.** Following the real
background Settings on action, the same cohort produced exactly
`q\x1b[Bx\x1b[A`, with one trusted down/up pair per key in the same terminal.
This is a further denied-access state that the earlier trust-false input
acceptance did not cover. It does not change the
[accepted live-transition limitation](../adr/live-permission-changes-may-lose-input.md).
It establishes neither an OS transition deadline nor the internal reason the
two native observations disagree.

The [denied state](custom-permission-authority-evidence/final-observation-denied-after-state.json),
[bad publication](custom-permission-authority-evidence/final-observation-stale-ready-state.json)
and [restored state](custom-permission-authority-evidence/final-observation-restored-after-state.json)
retain the full journals, terminal bytes, passive DOM observations, tab/peer
identity and capture receipts. Screenshots accompany each state.

### Initial state and cleanup boundaries

The frozen diagnostic **starts in an already denied state**, with the source
publication held. That state was reached by the preliminary real Settings off
action in `preflight-authority.json`; the off action itself precedes the final
freeze. The frozen run does not repeat or synthesize denial. It measures the
persisting disagreement, callback release, real restoration, input and cleanup.
Its five AX reads are fresh observations, not reuse of the preflight verdict.

After restoration, actual application departure cancels the source. The source
worker then reaches the `source-return` gate. While held there, `bindingRunning`
and both subscriptions remain live, with readiness false. Releasing that gate
allows the real wrapper to return, its local observation to deinitialize, and
the watchers to stop. This is **departure cleanup**, not permission-first
retention qualification. No selected image/prepared/focus-return work is
exercised in the frozen diagnostic.

The source-read gate used in preflight is after the actual AX call returns.
The source-return gate is before `bind` returns and releases its observation.
The publication gate stores an already queued closure without blocking main.
None of these controls interrupts or manufactures the return of an OS call.

## Inherited failure and attempted repair

The inherited k168 candidate was first tested in this guest. A fresh false-trust,
`apiDisabled` sample left source readiness true. Running
[`baseline-check.mjs`](custom-permission-authority-evidence/baseline-check.mjs)
fails the required false-readiness assertion; its
[failure log](custom-permission-authority-evidence/baseline-check.log) is retained.
`inherited-final-cohort.json` and its six state/screenshot pairs contain that
control. The inherited compiled binary is identified by the original
[k168 build manifest](custom-permission-acceptance-evidence/candidate-build.json),
SHA-256 `e1da78ba7b2cf4175d92a2325ec4231682a619ced3fc5dead36cc14b6706d664`.
The full pre-baseline and post-baseline guest inventories match.

The temporary candidate adds one weak permission-loss recipient route, uses the
existing source/admission lock for loss, connects capture/source observations,
and samples trust in the controller outside Scheme. The source worker still
observes only socket silence after acquisition; the periodic trust samples
therefore miss the demonstrated usable-access failure.

One bounded source review found four real defects in the first delta:

1. Extracting pending intent before watcher cleanup let loss miss it.
2. Ignoring repeated loss preserved a newer listing while an older worker drained.
3. Initial-focus trust denial was recorded without cancellation.
4. Replacing the notice timer only from default-mode work could defer expiry
   indefinitely during menu tracking.

The retained candidate corrects those source defects: intent stays shared
through native cleanup and transfers under admission arbitration; every loss
clears pending intent; initial-focus false trust cancels; and the weak
common-mode notice timer remains installed throughout its origin lease. The
[review dispositions](custom-permission-authority-evidence/review.json) distinguish
these corrections from still-unearned runtime claims.

[`arbitration-check.mjs`](custom-permission-authority-evidence/arbitration-check.mjs)
compiles the exact candidate arbitration methods against inert OS seams. Loss
during cleanup, repeated loss and later explicit retry pass. Deliberately broken
extraction and repeated-loss variants both fail. This verifies those memory
schedules; it does not qualify the native observation/recovery mechanism.

The temporary Swift build succeeds. Its compiled SHA-256 is
`a813743c621a8485b1151e4e9836b117c019810a554100c5c40cf51b08adb615`.
The [binary comparison](custom-permission-authority-evidence/candidate-binary-identity.json)
matches 22,722,752 prefix bytes between compiled and deployed executables after
normalizing only the two code-signature length fields and excluding the trailing
ad hoc signature. The deployed binary is in both guest inventories. Original
production sources and dependency inputs were restored after temporary
compilation; this commit changes research evidence, the spec and the task tree.

## Provenance and exclusions

- [Host freeze before](custom-permission-authority-evidence/measurement-before.json)
  and [after](custom-permission-authority-evidence/measurement-after.json) match
  **2,600** input hashes: experiment sources/drivers/oracles, fixtures, manifests,
  retained runtime sys/profile and the 2,442 original source/dependency/build
  inputs. There were no edits to those subjects during the diagnostic.
- [Guest inventory before](custom-permission-authority-evidence/final-before-identity.txt)
  and [after](custom-permission-authority-evidence/final-after-identity.txt) match
  **3,264** files across Code, Modaliser, extensions, helper/config/fixture inputs
  and all **93 runtime sys files**. The retained sys/profile copies match their
  guest inventory paths. Both application PID/start-command records are unchanged.
- [Actions](custom-permission-authority-evidence/actions.jsonl) record host receipt
  times, exact pinned-VM commands and launcher outcomes. In-app/Settings/CDP
  timestamps are guest-clock observations; lifetime records use guest uptime.
  Ordering checks stay within each clock domain. A launch timeout is not evidence
  of an OS call returning or a process exiting. Complete helper JSON proves its
  recorded action/read returns only.
- The first clone failed 1920×1080 display setup when the default host Xcode
  selection required its licence. It was stopped; the replacement clone used
  Command Line Tools and the requested display. The same default-toolchain error
  during a candidate build is retained and excluded; the corrected build passed.
- New ad hoc signing required guest setup relaunches, actual removal/re-addition
  of the Accessibility row, and Screen Recording toggles with Quit & Reopen.
  These precede the frozen diagnostic and are not live recovery remedies. No
  independent Input Monitoring consent was requested.
- An initial inherited cohort stopped before its first input because the terminal
  log did not yet exist. The later complete inherited cohort is the baseline.
  Its post-inventory command used a mismatched label and failed the automatic
  filename comparison; direct comparison against `inherited-before-identity.txt`
  passes for the complete final inventory.
- The preliminary authority driver reached ready-source and held-read cases,
  then stopped when queued-publication loss was not observed. Those traces are
  not a frozen authority qualification. A stale setup PID initially suggested a
  process change; preflight itself used PID 1476. A live stack showed that
  process still running its control timer. Fresh probes established actual
  `apiDisabled` with true trust, rather than a demonstrated deadlock. The
  preliminary zoom-menu/setup overlap is also excluded from acceptance.
- The final diagnostic starts with image zoom at Whole Image. It makes no image
  keyboard-retry claim. The painted-overlay image retry, all original k169
  authority acceptance, and the broader independent return cases remain live.
- [Graph coverage](custom-permission-authority-evidence/graph-evidence.json) uses
  generation `2026-09-15T01:42:43Z` at Tier 2. The candidate source paths have no
  recorded gaps and matching metadata. The two new observation scripts were
  not yet tracked by that generation and were read directly. Earlier heuristic
  trace edges into predecessor copies were resolved against exact source.
  Coverage is best effort, not proof of completeness.

The [owned-VM stop receipt](custom-permission-authority-evidence/vm-stop.json)
confirms teardown. The subsequent VM list contains only golden images. The
[verification record](custom-permission-authority-evidence/verification.json)
also confirms current frozen input hashes, deployed identities, process start
records, artifact links and restoration of production inputs.

## Verification and next acceptance

Run from the repository root:

```sh
node docs/research/custom-permission-authority-evidence/observation-check.mjs
node docs/research/custom-permission-authority-evidence/arbitration-check.mjs
```

The observation oracle checks the contradictory native samples, exact held
publication, bad readiness grant, physical input/DOM/terminal correspondence,
same process/window/terminal, restoration and actual-departure drain. Six
deliberate corruptions are rejected: stale trust, successful AX read substituted
for denial, missing held publication, missing bad grant, missing native key and
missing restored input. A passing diagnostic oracle means the **counterexample
is established**, not that the candidate passes the authority requirement.

Five [additional controls](custom-permission-authority-evidence/coherent-controls.json)
change repeated journal entries consistently, so sample freshness and journal
prefix checks still pass. The diagnostic then rejects removed trust/API
disagreement, a missing native callback, premature subscription teardown and
missing restored input. These distinguish the substantive checks from a failure
caused solely by inconsistent copies of an event.

`authority.mjs`, `authority-check.mjs`, `cohort-check.mjs` and the retained image
lifecycle tools are prospective qualification instruments. Their complete
authority/cohort/tracking/image suites did not run to acceptance in this leaf.
Do not infer a pass from their presence or from the separate diagnostic oracle.

k172 must choose a usable-access observation/recovery mechanism, coordinate
capture with source/admission cancellation, reject old and queued authority,
and complete k169's same-process input/painted-image retry and retained-source
controls on a fresh owned guest. k170 then covers independently held selected
image/prepared/focus-return work, parked cleanup/disposal, no-origin notices and
the full parent rollup. The accepted transition-loss ADR and live-state/no-
recovery ADR remain unchanged.
