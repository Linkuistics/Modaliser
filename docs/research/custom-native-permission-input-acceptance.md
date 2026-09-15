# Input acceptance across live permission changes

The final evidence passes input acceptance for the keyboard suspension candidate
against the
[accepted live-transition limitation](../adr/live-permission-changes-may-lose-input.md).
Its scope is ordinary input, stale modal input, explicit image retry, native
notice lifetime and normal actual-return ownership. Source authority and work
held across revocation remain separate obligations before adoption.

Task: `custom-native-permission-input-acceptance-k168`. Exact source, observations,
build manifests and verifier are in
[custom-permission-acceptance-evidence](custom-permission-acceptance-evidence/).
The candidate remains experimental; no shipping capture source changes.

## Candidate and accepted behavior

The active session event tap retains its ordinary modal suppression contract.
Promptless calling-process AX observation runs on its dedicated thread, at
callback entry and between run-loop turns. Observed loss disables capture and
invalidates the keyboard generation. Canonical modal cleanup runs through the
existing evaluation fence. Capture resumes only after cleanup and a fresh grant;
old buffered input and row selections do not regain their generation.

The accepted exception permits ordinary input loss during a live permission
change. It permits no duplication or stale replay. Settled granted, denied and
restored input must remain loss-free. Restoring permission requires a fresh
explicit listing and selection. No additional Input Monitoring grant, lost-key
bound, polling deadline or automatic restart remedy is adopted. The experiment's
250 ms run-loop interval is an instrument setting, not a product guarantee.

The candidate inherits the source, carrier, image preparation and notice work
from the predecessor experiments. The current source-ready flag can remain true
under actual denial; keyboard suspension does not repair that known authority
defect. See the [input-path diagnosis](custom-native-permission-input.md),
[tap comparison](custom-native-permission-transition.md) and
[independent consent comparison](custom-native-permission-listen-consent.md).

## Evidence contract

Every ordinary-input phase observes the actual terminal element and token before
and after physical q, Down, x and Up, including releases. Exact terminal bytes
and trusted keydown/keyup events must agree, without duplicates, inside their
guest snapshot interval. The uninterrupted settled cohort keeps the same terminal,
editor groups, native source generation and app/Code processes. Fresh in-process
trust and actual AX window reads distinguish denial from focus departure.

Native event identity and ordered callback stages distinguish a denial-observing
callback from earlier suspension. A successful callback return alone does not
prove downstream key delivery. Host receipt timestamps are compared with host
timestamps; native, terminal and CDP observations use the guest clock. Moving the
guest clock twelve hours in either direction must preserve the verdict.

Lifecycle observations use unique named publications, ordered complete host
journals and actual switch receipts. The stale-list control paints both rows
before denial, observes suspension and cleanup, delivers q/Down while denied,
then delivers ordinary h after restoration without selecting the old row.
A later explicit F6/h selection must paint a fresh list and deliver trusted
Space to the selected image, scrolling from zero at unchanged 100% zoom while
leaving terminal bytes unchanged.

No-origin notice controls use the existing prepare/admit fixture while capture
is suspended. They establish an application-scoped native notice without an AX
origin, preserve terminal input, and check actual departure and expiry during
menu tracking. They do not claim that denied F6 works or that capture loss
automatically presents the notice. The eight-second notice lease remains an
experimental guard, not the product display duration.

Normal image return checks match the admission token, mapped image invocation,
preparation return, native entry and actual return, host receipt, peer retirement
and result return. The peer's ordered hook/adapter/activation returns and
opened/ready/returned/released transport must match the same invocation.
Outstanding work under revocation is not exercised by that normal-return pass.

## Final observations

All final phases keep Modaliser PID 958 and Code PID 712, including unchanged
process start times. The independent listen-consent entry remains absent.

| Case | Calling-process AX result | Native keyboard path | Terminal result |
| --- | --- | --- | --- |
| Granted | trusted, success | 8 ordinary callbacks | q, Down, x, Up, once each |
| Settled denied | untrusted, `apiDisabled` (-25211) | capture disabled, no key callbacks | all four, once each |
| Restored | trusted, success | 8 ordinary callbacks | all four, once each |
| `edge-final-b` | untrusted, `apiDisabled` | suspension before physical q; helper launcher delayed input | all four, once each |
| `edge-final-c` | untrusted, `apiDisabled` | q-down passes; q-up observes denial and suspends capture | Down, x, Up; q absent |

The last case establishes input before observed-loss suspension. Its q-down
enters and receives `dispatch-pass` about 15 ms after the real switch action
returns. The q-up callback then encloses `permission-suspended` and its matching
unchanged `permission-pass`, at about 147 ms after switch return. Both phases of
q are absent at the target; the later three keys arrive exactly once. This is
release-observed denial, not an assertion that q-down already observed it.
The early-suspension case delivers its first terminal key about 4.98 seconds
after suspension and is retained as a different timing control. These intervals
establish neither a lost-key bound nor a detection deadline.

Nineteen fresh lifecycle snapshots establish old-list dismissal, ordinary h after
restoration, notice departure/expiry and explicit retry. The
[fresh painted list](custom-permission-acceptance-evidence/final-retry-overlay.png)
shows the actual image and text rows before h is pressed. Trusted Space scrolls
the selected image from 0 to 441 at 100% zoom, with no terminal delivery.
The [return proof](custom-permission-acceptance-evidence/verification.json)
matches admission token 2 to one image invocation, all actual host/peer returns
and transport release; retained ownership is zero afterward.

## Provenance and exclusions

The owned guest is explicitly pinned as `custom-permission-acceptance-k168`:
macOS 26.5 (25F71), arm64, Code 1.137.0 and a 1920×1080 display. Setup grants
Accessibility and the existing Screen Recording permission. Read-only records
confirm the independent Input Monitoring entry is absent; no extra grant is
requested. Guest permissions and GUI actions do not change the host.

The successful candidate and helper builds use Command Line Tools, Swift 6.3.2.
The selected Xcode's unaccepted license is left alone. All 2,442 original build
inputs are restored after temporary injection. The compiled and guest executables
match across 22,694,224 bytes after excluding only the trailing ad hoc signature
and zeroing its two length fields. Full deployed app, extension, helper, fixture
and profile hashes accompany all 93 retained per-user sys files. The deployed
profile records the explicit setup response disabling screen-reader optimization.

[Exclusions](custom-permission-acceptance-evidence/exclusions.json) retain two
discarded setup clones, the license failure, partial helper pilots and image
pilots rejected for nonzero starting scroll. The helper's discovery now skips
only invalid AX descendants, then requires one exactly identified and freshly
validated Modaliser switch. It never retries a permission action. A complete
helper/version result following a launcher timeout establishes those returned
reads, not process exit.

The [first measured interval](custom-permission-acceptance-evidence/initial-interval/provenance.json)
is retained with its original verifier and source-freeze record. Its q callback
is logged 54 microseconds after suspension and returns the unchanged event, but
q is absent downstream. It is a separate transition observation and does not
qualify callback-first acceptance. Its original verifier also crossed host and
guest clocks. Corrected host receipt bracketing was verified against the retained
k167 callback-first control and independent clock offsets before collecting a
fresh final interval. The overall limit remains three timing attempts.

The final release-observed case exposed a second assumption in the inherited
offline checker: it required denial in q-down. The
[separate acceptance oracle](custom-permission-acceptance-oracle/manifest.json)
was added after that observation. It identifies the actual callback enclosing
suspension, matches its native event identity and phase to its return, and checks
the earlier ordinary down when denial is observed on release. It rejects a
wrong-phase return. The original checker remains among the unchanged frozen
inputs. This is an explicit offline interpretation correction; no measured
driver, helper, application, fixture or runtime input changed.

One fresh-context reviewer challenged the offline oracle before measurement.
[Findings and disposition](custom-permission-acceptance-evidence/review.json)
cover lifecycle freshness/completeness, future input, terminal identity,
mapping/return matching and exhaustive attempt accounting. Deliberate corruptions
exercise the repaired checks. No second reviewer was used.

## Verification

[Final verification](custom-permission-acceptance-evidence/verification.json)
passes with 2,600 identical host input hashes and 3,264 identical guest input
hashes before and after the final interval, including all 93 sys files. The three
separate offline oracle sources also match their own retained hash manifest.
Both final timing attempts are accounted for, with no exclusions within that
interval; the earlier `edge-final-a` is separately bound to its retained original
attempt and hashes. No fourth timing attempt ran.

The verifier rejects 62 corruptions: 10 settled, 17 early-suspension, 22
release-observed denial, 10 lifecycle and 3 attempt-accounting cases. The original
five controls remain: missing input, incomplete key, stale focus, reused after
snapshot and contradictory journal trust. Four independent-clock controls also
pass. Six detached-buffer/native-admission schedules pass on the exact candidate
method bodies; removing the last posting fence reproduces stale replay. The
permission generation check preserves cleanup-before-resume and rejects old
generations after repeated loss.

From the repository root:

```sh
node docs/research/custom-permission-acceptance-oracle/verify.mjs
DEVELOPER_DIR=/Library/Developer/CommandLineTools node docs/research/custom-permission-acceptance-evidence/replay-check.mjs
DEVELOPER_DIR=/Library/Developer/CommandLineTools swiftc docs/research/custom-permission-acceptance-evidence/KeyboardPermissionGate.swift docs/research/custom-permission-acceptance-evidence/gate-check.swift -o /tmp/k168-gate-check
/tmp/k168-gate-check
```

The older verifier inside the evidence directory is retained for provenance;
the separate oracle above is the acceptance command. Graph discovery used Tier 2
verification. The newly separated offline oracle was not yet indexed and was
read in full; recorded clean coverage elsewhere is best-effort evidence only.

The [owned VM stop receipt](custom-permission-acceptance-evidence/vm-stop.json)
confirms shutdown. The [subsequent inventory](custom-permission-acceptance-evidence/vm-list-after.json)
contains only the three stopped golden images and no running guest.

## Parent acceptance reconciliation

| Brief condition | Evidence and disposition |
| --- | --- |
| k162: discriminate capture/dispatch, reinjection, guest transport and target focus | k164's exact active-tap/stop comparison and replay controls establish the input path; current nonce terminal identity, trusted event pairs and native stages preserve that discrimination. |
| k162: bounded remedy/refusal, settled input, no duplicate/stale effects, live-state contract | The accepted transition exception plus final granted/denied/restored input, stale-list lifecycle and generation/posting controls satisfy the input boundary. Authority repair remains k163. |
| k162: fresh painted image retry, notice departure/expiry, retained-return ownership | Final lifecycle and matched normal native/peer returns pass; held work under revocation remains k163. |
| k162: owned stopped guest, frozen sys/build/runtime, controls, verifier and handoff | Complete immutable identities, exclusions, offline oracle, VM stop receipt and this report/spec update supply the handoff. |
| k165: precise supported design or refusal, real timing, suspension/cleanup, explicit retry, no extra grant/restart | k166/k167 rejected placement and extra-consent remedies; the human accepted the bounded limitation. Final release-observed denial and settled/lifecycle controls qualify it. |
| k165: resolve the default-tap/product conflict explicitly | The live-transition ADR permits loss solely at that boundary; settled loss, duplication and stale replay remain forbidden. |
| k165: every k162 acceptance condition | The four k162 rows above are satisfied under the explicit exception. |
| k165: new pinned stopped guest, frozen inputs, nonce samples, original five controls and first-event evidence | Final evidence, retained initial interval, original predecessor controls and the separately identified release callback preserve these obligations. |
| k165: update report/spec, close k162 only on complete input acceptance, pass source/held work to k163 | k162 and k165 can close. Their qualified experimental candidate passes to k163 with the authority defect and every held-return obligation intact. |

## Handoff boundary

The next retention work must connect observed denial to source authority outside
Scheme admission, reject queued readiness and stale callbacks, and independently
hold acquisition, image reads, prepared targets, focus calls and cleanup until
their actual returns. Permission loss, disconnection and timeouts are not returns.
It must preserve the notice and explicit-retry behavior when composing those
changes. The accepted input limitation waives none of those obligations.

No recovery subsystem, production adoption, broader layout acceptance, provider
loading or versioned installation is established by this experiment.
