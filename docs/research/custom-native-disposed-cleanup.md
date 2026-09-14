# Explicit cleanup after image-selection disposal

Opening the editor list now requests one bounded retirement attempt for a
previously disposed image selection. The experiment shows native finishing
feedback while the original application/window remains observable. It retains
pending work and removes its watchers only after the tested calls return.
This is an unshipped design experiment; the complete source-lifetime and
cancellation charter remains open under `custom-native-retained-lifetime-k148`.

## Mechanism

The candidate preserves the [explicit readiness retry](custom-native-selection-readiness.md),
[disposal carrier](custom-native-disposal-retirement.md) and
[prepared image composition](custom-native-image-composition.md). Its only
behavior changes are in
[FocusExperiment.swift](custom-retained-lifetime-evidence/FocusExperiment.swift):

- The actual listing's preparation entry calls `retryRetirement()` before
  admission can refuse it. The selected-row refusal keeps its existing retry.
  The carrier schedules only an already parked invocation and publishes that
  scheduled state under its mutex. A running observation or native wait receives
  no additional drain.
- Disposal with retained selection work keeps the existing origin lease for
  one fixed-text notice: “Editor selection is still finishing” and “Open the
  editor list to check again.” Rendering occurs on the main loop outside Scheme
  admission, using the inherited nonactivating native panel.
- Actual selection retirement clears that notice and origin lease. Observed
  departure clears them while pending work remains retained. Idle disposal
  clears them without creating a carrier operation.

Disposal still closes admission. Listing and refused-row cleanup create no new
selection, and neither repeats the old navigation nor dispatches native focus.
If observation fails again, another explicit request is necessary. No timer
retries cleanup or interprets timeout, EOF or missing state as actual return.

## Controlled results

The owned `custom-retained-lifetime-k148` VM ran macOS 26.5 (25F71), arm64,
Code 1.137.0, one window and one editor group. The experiment uses the actual
Scheme editor list, Swift controller/carrier, companion activation adapter and
native image preparation. [Environment](custom-retained-lifetime-evidence/environment.json)
and [guest actions](custom-retained-lifetime-evidence/actions.jsonl) identify the run.

| Case | Observed result |
| --- | --- |
| [Inherited controller](custom-retained-lifetime-evidence/inherited-cleanup.json) | Navigation remains held through disposal and a failed drain. Listing schedules no retry and shows no cleanup notice. After navigation returns, another listing still leaves the operation and watchers retained. The existing refused-row path then retires it. |
| [Candidate cleanup](custom-retained-lifetime-evidence/candidate-cleanup.json) | Disposal cancels before transport observation. A later listing schedules one drain while navigation remains held; it parks again. A refused row schedules one more bounded drain. Return alone does not retire parked observation. A subsequent listing retires it and clears the watchers/notice. Exactly one navigation occurs, with no image hook or native focus dispatch. |
| [Pending native return](custom-retained-lifetime-evidence/candidate-native-return.json) | Disposal cancels an entered focus closure. The peer retires first, but the controller retains the operation and watchers while the closure is held. Another listing adds no drain. Actual application departure clears the notice. Releasing the closure produces one native return, a disposed result and then watcher teardown. |
| [Idle disposal](custom-retained-lifetime-evidence/candidate-idle.json) | The source worker returns and watchers retire; no connection, drain or native task is created. |

The [visible finishing notice](custom-retained-lifetime-evidence/candidate-cleanup-refused.png)
appears over Code without activating Modaliser. It is one latest status value,
not a list of abandoned operations.

The command gate is after the real workbench command returns but before the
adapter's `executeCommand` wrapper returns. The native gate is after the actual
AXFocused setter returns but before its focus closure returns. These controlled
boundaries test the surrounding ownership contract; they do not claim that an
OS call itself stalled. The source read/return and other prepared gates in the
retained files were not exercised here and supply no additional coverage.

Host command-launch delays can exceed the experiment's one-second observation
interval. For the final cohort a
[guest-local trigger](custom-retained-lifetime-evidence/fixture/dispose-trigger.mjs)
observes the held boundary and writes the existing disposal control. Its return
is established by the matching in-app command record. This fixture changes no
application or companion call and performs no focus action.

After those lifecycle trials, both actual-overlay keyboard regressions pass:

| Image state | Trusted Space | Zoom | Terminal input |
| --- | --- | --- | --- |
| [Hidden behind text](custom-retained-lifetime-evidence/final-hidden.json) | 0 → 441 pixels | 100% unchanged | Unchanged |
| [Already selected](custom-retained-lifetime-evidence/final-selected.json) | 0 → 441 pixels | 100% unchanged | Unchanged |

Each trial first supplies a fresh terminal marker and Down-arrow bytes. Passive
CDP observation then identifies trusted Space down/up in the selected image
document; it injects no input or focus. Both native focus reads were already
true before the setter, so these are regressions of the complete path, not new
evidence that the setter is necessary. Image preparation took approximately
384 and 409 ms; these observations establish no product deadline.

## Subject identity and verification

The [inherited build](custom-retained-lifetime-evidence/inherited-build.json)
and [candidate build](custom-retained-lifetime-evidence/final-build.json) capture
Swift compilation inputs. Temporary shipping-source injections are restored
after compilation. The [inherited source copy](custom-retained-lifetime-evidence/inherited/FocusExperiment.swift)
preserves the failing subject. Companion inputs and compiled outputs are in
[companion-build.json](custom-retained-lifetime-evidence/companion-build.json);
the companion is identical across both controller arms.

All 3,258 inventoried guest inputs match before/after the inherited control.
All 3,259 match before/after the final candidate cohort, including the added
disposal trigger and the per-user Scheme cache. Its 91 Scheme/asset files also
match the installed bundle. Both copies of the companion's emitted files match
their build hashes. These inventories include Code, Modaliser, extensions,
configuration and input/observation fixtures.

[Candidate binary comparison](custom-retained-lifetime-evidence/final-binary-identity.json)
matches the compiled and deployed executable before the trailing signature,
normalizing only two signature-length fields. After the candidate cohort ended,
the inherited binary was restored and signed without launching it. Its full
hash matches the original control inventory; its
[compiled-byte comparison](custom-retained-lifetime-evidence/inherited-binary-identity.json)
also passes. [Archive inputs](custom-retained-lifetime-evidence/archive-inputs.json)
identify the external app shells and assembled resources.

The [offline verifier](custom-retained-lifetime-evidence/verify.mjs) checks the
actual inherited counterexample, the candidate lifecycle results, both keyboard
trials and input identities. It also rejects thirteen mutations of recorded
evidence, including premature release, early teardown, missing feedback,
duplicate drain, replayed navigation, untrusted Space and missing hook return.
Those mutations test the evidence checker; they are distinct from the inherited
controller's executable failure. [Verification results](custom-retained-lifetime-evidence/verification.json)
retain the checks.

The [Tier 2 graph record](custom-retained-lifetime-evidence/graph-coverage.json)
includes coverage metadata and source fallbacks. Exact source resolves heuristic
call edges into other retained copies; clean recorded coverage alone does not
establish completeness.

## Qualifications and remaining work

The [single review and dispositions](custom-retained-lifetime-evidence/review.md)
identified the cleanup issue and two separate source-lifetime gaps. They remain
explicit design work: releasing the library/controller owner with retained work,
and a source-bind reply returning after cancellation before accessibility is
enabled. `custom-native-source-retirement-k153` owns those questions, held source
reads, callback lifetime and replacement. `custom-native-cancellation-matrix-k154`
owns the remaining independent supersession, departure, dropped-reply and
disconnect cases. This cohort's application departure clears a notice after
disposal; it does not establish departure as the first cancellation cause.

Three harness failures are retained: an
[incorrect post-disposal transport assertion](custom-retained-lifetime-evidence/qualified-cleanup-harness.json),
[late disposal after host launch delay](custom-retained-lifetime-evidence/qualified-cleanup-late-dispose.json),
and an [incorrect expected result name](custom-retained-lifetime-evidence/qualified-native-outcome-name.json).
The corrected tests require cancellation ordering and disposal's existing
outcome precedence. Early GUI setup also demonstrated the inherited readiness
refusal followed by successful explicit retry; those exploratory image samples
precede the controlled inventories and are not part of the final cohort.

There is no guarantee of eventual cleanup while the peer or a call remains
unavailable. Feedback here requires the retained observable origin; feedback
without such an origin remains in the wider acceptance work. No permission-loss,
broader group/window support, crash recovery, persistence or production adoption
is inferred. The live-state ADR, Integrated Browser and notebook decisions,
provider-loading work and final versioned-install owner remain unchanged.

The [stop record](custom-retained-lifetime-evidence/vm-stop.json) records teardown
of the owned VM after all tested retained calls had returned. No GUI application
was installed or launched on the host.

## Reproduction

Use the retained sources at this commit and the repository's pinned dependencies.
`build.mjs final` builds the candidate; `build.mjs inherited` uses the Swift files
under `inherited/`. Preserve each arm's build record and binary before switching. Do
not run the initial copy generators over the committed evidence directory.
Use a fresh evidence location with consistently updated VM/staging paths for a
new run, so its samples cannot overwrite this committed cohort.

Stage the companion with `companion.mjs`, archive its `package.json`, `README.md`
and `out/src`, and use `setup.mjs` in a newly owned VM. The archive prerequisites
and guest layout are the same as the
[image composition setup](custom-native-image-composition.md#reproduction-and-verification).
Point every driver call at the new owned VM; do not reuse another session's VM.
Upload `fixture/request.mjs` as `/tmp/k148-request.mjs` and
`fixture/dispose-trigger.mjs` as `/tmp/k148-dispose-trigger.mjs`.

Grant guest Accessibility and Screen Recording, confirm the experiment's boot
record after relaunch, open `focus.svg` then `alpha.txt`, set image zoom to 100%
through Code's status item, and start the visible terminal input probe. The
retained GUI coordinates are for the observed 1920×1080 window at (240, 90);
re-observe geometry before using them elsewhere. Open F6 explicitly and wait for
the source-ready record before each controlled selection.

Run an identity inventory before and after each arm. Run `cleanup-trial.mjs`
with `inherited` or `candidate`. Between disposed-controller cases, use
`restart.mjs` only after retained work and the binding worker have returned.
For the candidate, run `native-return-trial.mjs`, return focus to Code, restart,
then run `trial.mjs final-hidden hidden candidate` and
`trial.mjs final-selected selected candidate`. Run `idle-trial.mjs`, compare
deployed executable bytes, and stop the owned VM. The idle helper preserves the
same body executed directly during this cohort.

```sh
node docs/research/custom-retained-lifetime-evidence/verify.mjs
```
