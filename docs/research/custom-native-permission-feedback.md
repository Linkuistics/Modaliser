# Native image selection: permission feedback without an AX window

The separate permission-feedback candidate explains actual Accessibility denial with fixed native text, even when it cannot acquire an AX window. Its application-only notice expires during menu tracking, clears on departure or idle disposal, and grants no source or image authority. Restoring permission permits a later explicit image selection in the same app processes.

This closes `custom-native-permission-feedback-k159`, the first child of `custom-native-permission-retry-k158`. Actual permission-first revocation during ready, selected and held work remains with `custom-native-permission-revocation-k160`. Inconsistent physical input while permission is denied also remains unqualified. The enclosing permission/limits work and final native adoption stay open.

## Subject and evidence boundary

The owned `custom-permission-feedback-k159` TestAnyware clone ran macOS 26.5 (25F71), arm64, at 1920 × 1080; the fixture reported VS Code 1.137.0. Modaliser PID 1280 and Code PID 747 remained unchanged throughout the final cohorts. All installation, permission changes and GUI input occurred in that guest. See the [environment](custom-permission-feedback-evidence/environment.txt), [processes before](custom-permission-feedback-evidence/processes-before.txt), [processes after](custom-permission-feedback-evidence/processes-after.txt) and [stop confirmation](custom-permission-feedback-evidence/vm-stop.json).

The [subject manifest](custom-permission-feedback-evidence/subject.json) preserves the k157/k149 baseline and identifies ten injected Swift sources, the final compiled executable, archives and inherited companion build. The [build record](custom-permission-feedback-evidence/final-build.json) inventories 2,442 original production/dependency inputs, records compilation inputs and verifies restoration after the experiment build. Production source remains unchanged. All 40 emitted companion files match both the installed extension and bundled copy; companion behavior did not change.

The final compiled executable is SHA-256 `9ce5f0c86306b70ed2934fdbc8d533794138ec130539487a25f847c8413e8ce3`. Its guest-signed executable is `4ed6fe70b47e072281e7b55d00c74167bf9b995129e7402e59f9326c7c9b7e96`. The [binary comparison](custom-permission-feedback-evidence/final-binary-identity.json) matches all 22,658,240 bytes preceding the signature after normalizing only the two signature-length fields. The inherited binary has a [separate comparison](custom-permission-feedback-evidence/inherited-binary-identity.json).

The [before](custom-permission-feedback-evidence/final-before-identity.txt) and [after](custom-permission-feedback-evidence/final-after-identity.txt) inventories match 3,263 guest files, including both apps, the installed extensions, all 93 runtime `sys` files and the declared configuration/fixtures. The main cohort freezes [37 host measurement inputs](custom-permission-feedback-evidence/measurement-before.json). The painted-list supplement freezes those inputs plus [its own driver](custom-permission-feedback-evidence/painted-measurement-before.json). Mutable journals and editor state are observations, not input identities.

The image is the existing 400 × 2400 `focus.svg`: saved peer, token 2, live group reference 1, column 1, strip slot 0. The terminal is token 1 and `alpha.txt` is token 3. Physical scrolling establishes zero at 100% zoom before keyboard qualification. Selection continues to use the saved group, slot and exact name through the inherited validation; this adds no layout, hidden-editor or name-search behavior.

## Failure and repair

The [inherited runtime assertion](custom-permission-feedback-evidence/red-denial-check.json) fails at the intended requirement: actual AX observer registration returns `apiDisabled` (`-25211`), the displayed image row refuses, and feedback is null. Fresh terminal marker/Down, unchanged group/strip, same process and absence of admission/native entry all pass before that assertion. The failing subject is preserved rather than rebuilt in place.

The new [controller](custom-permission-feedback-evidence/FocusExperiment.swift) establishes workspace departure observation before native acquisition. It then calls the promptless `AXIsProcessTrusted()` outside Scheme admission. A false result or permission-denied acquisition error revokes source authority and records one permission notice. Other native acquisition failures can use the same weaker lifetime for generic unavailability. The saved initial-focus trust value is never treated as a fresh denial observation.

The notice says **Accessibility permission is required**, followed by instructions to enable Modaliser in System Settings → Privacy & Security → Accessibility and explicitly open the editor list and select again. It uses the existing nonactivating native text panel, ignores mouse events and does not require a web-content process. Application identity scopes only this panel; no binding worker, native window claim or selected invocation follows from it. Scheme preparation and row admission retain their bounded in-memory behavior.

An application-only lease uses an eight-second monotonic experimental guard. It is cancelled on successful window acquisition or replacement and cleared on departure/disposal. The one in-session adversarial review found that the first candidate's default-mode timer could suspend expiry during menu tracking. The [pre-review source/build](custom-permission-feedback-evidence/pre-review/FocusExperiment.swift) and [held-menu failure](custom-permission-feedback-evidence/red-tracking-expiry.png) preserve that counterexample.

Only notice cleanup now uses a common-mode timer, with a weak owner and generation check. Acquisition, Scheme evaluation and command processing keep their existing scheduling. Apple's [run-loop documentation](https://developer.apple.com/library/archive/documentation/Cocoa/Conceptual/Multithreading/RunLoopManagement/RunLoopManagement.html) explains the relevant distinction: timers run only in supported modes and are not real-time mechanisms. This guard chooses neither a product display duration nor a deadline for entered native work; a blocked main thread can still delay its next eligible cleanup turn.

## Qualified runtime behavior

| Stimulus | Observed result |
| --- | --- |
| Actual Settings toggle off, return to Code, F6 → h | Fresh trust false; saved image row refused; no admission, readiness publication, native entry, AX observer or binding worker. Actionable application-scoped text is visible. |
| Fresh physical q while the notice is visible | The original terminal receives q. This establishes retained keyboard focus for that control. |
| Hold Modaliser's real status menu open | The notice disappears while the menu remains painted. Cleanup runs in `NSEventTrackingRunLoopMode`, 8.0077 seconds after the fresh trust observation. Feedback and workspace watchers are cleared. |
| Show another denial notice, then activate Finder | Actual application-departure observation clears the panel and watcher lease. |
| Show another denial notice, then dispose idle state | Ready, retained work, binding worker, AX watcher, workspace watchers and feedback are empty. Releasing the registration retires the controller. |
| Restore the Accessibility toggle and wait | No refused row is replayed, no readiness is published and no native focus begins. |
| Fresh terminal input, a visibly painted list, h, then Space | The saved image receives one native claim/return and a trusted unmodified Space; scroll changes from 0 to 441 at 100% zoom and terminal bytes remain unchanged. |

The main denial, menu, departure and disposal records are linked from [the verifier](custom-permission-feedback-evidence/verify.mjs). The [menu expiry screenshot](custom-permission-feedback-evidence/final-tracking-expiry.png) and OCR records independently show the menu remains open after the notice disappears. The [disposal record](custom-permission-feedback-evidence/final-disposed-state.json) precedes [registration retirement](custom-permission-feedback-evidence/final-owner-released.json); no native work is held in this disposal case.

The first keyboard retry passed its native/runtime assertions, but its screenshot was taken before the list painted. It proves keyboard transfer only. The separate [painted-list driver](custom-permission-feedback-evidence/painted-control/retry.mjs) repeats actual denial and restoration, waits for both editor-row labels inside the overlay, then selects h. Its [overlay](custom-permission-feedback-evidence/painted-explicit-retry-overlay.png), [OCR](custom-permission-feedback-evidence/painted-explicit-retry-overlay-ocr.json), [before](custom-permission-feedback-evidence/painted-explicit-retry-before-state.json), [after](custom-permission-feedback-evidence/painted-explicit-retry-after-state.json) and [result](custom-permission-feedback-evidence/painted-explicit-retry.json) establish the complete visual/keyboard case. After the main disposal test, a new test controller was acquired in PID 1280; neither app restarted and all declared deployed bytes stayed fixed.

## Limits and handoff

Denied-permission input is not generally qualified. In the [failed input cohort](custom-permission-feedback-evidence/excluded-input/final-denied-input-state.json), q arrived but the following Down did not. A later Down arrived but its following x did not; both controls arrived after restoration. The [baseline](custom-native-permission-baseline.md) already recorded inconsistent post-revocation input. The cause is not assigned to Modaliser or the driver. k160 must resolve this before claiming normal keyboard availability under permission loss.

k160 also owns actual loss during acquisition, ready and selected state; held source reads/return; image reads, prepared target and focus return; queued readiness/stale callbacks; parked cleanup and disposal. A Settings visit can cause application departure before permission changes, so these acquisition-denial cases do not prove permission-first cancellation of outstanding work. Preserve actual-return ownership and native subscriptions through such work. The new notice lease does not relax those contracts.

k156 retains numerical policy, marker/acquisition failures and peer/process replacement; k151 retains final acceptance. Browser, notebook, loading and versioning scope is unchanged. The [live-state ADR](../adr/editor-actions-use-live-state.md) remains consistent: no persistence, crash recovery, automatic replay or restart remedy was added. This experiment does not earn a new production plan or architecture decision.

## Verification and exclusions

Run the retained checks without a VM:

```sh
node docs/research/custom-permission-feedback-evidence/verify.mjs
node docs/research/custom-permission-feedback-evidence/painted-control/retry.mjs
```

The [verification result](custom-permission-feedback-evidence/verification.json) records the build/evidence checks, inherited failure, four actual denial trials across the two cohorts, painted image retry, resource cleanup and fixed identities. Five corruptions of the denial evidence are rejected: missing feedback, false readiness, replayed admission, wrong saved token and input leakage. Those mutations challenge the oracle; the inherited missing-feedback and pre-review menu failures were real runtime controls.

The [graph coverage](custom-permission-feedback-evidence/coverage.json), generation `2026-09-14T15:45:04Z`, and [supplement coverage](custom-permission-feedback-evidence/supplement-coverage.json), generation `2026-09-14T15:53:21Z`, report matching metadata with no recorded gaps for the material controller, helpers and shared source. This is best-effort coverage. Some heuristic call edges resolved duplicate research methods incorrectly; exact source, rather than those edges, establishes the relationships.

The complete [action log](custom-permission-feedback-evidence/actions.jsonl) retains setup and failed attempts. Exclusions remain explicit:

- `pilot-*`, `red-menu-*`, `image-setup-*` and `clock-control-restored*` are setup or diagnostics, not replacement acceptance records.
- `pre-review/` and `red-tracking-*` identify the actual menu-expiry failure before the common-mode cleanup change.
- `excluded-input/` preserves the failed two-key denied-input assertion and its exact driver/input identities. The accepted printable-key control makes the narrower claim stated above.
- `excluded-menu-oracle/` preserves an incorrect accessibility-tree menu assertion. The menu was painted but absent from that tree; the accepted check uses visible menu text and screenshots.
- `excluded-clock-origin/` preserves a 7.999944-second interval measured from the trust observation, slightly after lease creation. The corrected oracle checks bounded expiry and does not invent a minimum display duration.
- `excluded-stale-control/` preserves the supplement's first attempt: a recreated test controller consumed the prior fixture `release-owner` command. The stale fixture command was removed before establishing the accepted new controller; no candidate code changed.
- Installing a differently signed executable required a fresh guest permission entry and startup relaunch before measurement. An upload initially lacked executable mode. Semantic press returned HTTP 400, so permission actions used inspected VNC coordinates. The early onboarding input pilot and stale prior-process journal were excluded. These setup steps are not live recovery remedies.

The clone is stopped. A subsequent session must create and pin its own VM and preserve these baseline and candidate records.
