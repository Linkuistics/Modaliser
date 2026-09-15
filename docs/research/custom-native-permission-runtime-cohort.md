# Native permission runtime cohort

## Result

**The k173 candidate passes the measured false-trust input, source-authority and
final image checks in unchanged processes. It remains unqualified for
true-trust / `apiDisabled` disagreement.** This is the bounded observation slice
`custom-native-permission-runtime-cohort-k175`, under k174.

The mandatory cohort oracle still **fails** because its native worker never
observed `apiDisabled` with both trust reads true. Every denied diagnostic in
this guest had false trust. That does not refute the candidate's behavior in the
missing state, and it does not satisfy that state by substitution. In particular,
the probe's false-trust branch returns before reading `AXRole`; these trials
cannot establish that the trial attribute discriminates the inherited failure.

The [verification record](custom-permission-runtime-evidence/verification.json)
reports `fullQualification: false`. k176 owns the native verdict witness; k177
owns the remaining authority acceptance and original k174/k172/k169 rollup.
Those ancestors remain live. k170 retains independent selected-image,
prepared/focus-return, parked/disposal/no-origin cases and the outer rollup.

## Subject and measurement boundary

The fresh owned guest was `custom-permission-k174`, running macOS 26.5 (25F71).
Setup completed before the declared host interval
**2026-09-15 03:28:19.037–04:09:32.395 UTC**. Native observations and Settings
receipts use guest time; physical input and capture receipts use host time.
The checks compare ordering within each clock domain.

| Process | PID | Start identity, unchanged before/after |
| --- | --- | --- |
| Modaliser | 956 | Tue Sep 15 03:00:29 2026 |
| Code | 736 | Tue Sep 15 02:57:02 2026 |

The compiled k173 source was copied without native-code changes into
[separate evidence](custom-permission-runtime-evidence/subject.json). Its
compiled SHA-256 is
`ae4ab3006b5f4b87a8fb498b4a0d56f96309da9998d03e4e15df9165486b39c3`.
The deployed executable has SHA-256
`7399085a5d053bb68d2274f60a3f13eb4e88aeb87e2ac725e5af5842b75d6983`.
[Binary comparison](custom-permission-runtime-evidence/candidate-binary-identity.json)
matches all 22,766,832 prefix bytes after zeroing only
`LC_CODE_SIGNATURE.datasize` and `__LINKEDIT.filesize`; the differing trailing
signature is excluded. The shared normalized SHA-256 is
`7ccc86531072152ad936cf638c3a732328815057a05b00b6bcbf4068d48011d4`.

Both inventories match: **2,612 host inputs** and **3,264 guest inputs**. They
cover the candidate, drivers/oracles, build dependencies, app bundles, helper,
companion, fixtures, profile settings/keybindings and the actual guest runtime
`sys`. The verifier also matches copied runtime-sys/profile bytes to the guest
inventory. The old k171 failing ready control is preserved and reverified against
all **2,600** original frozen inputs. Its readiness assertion still fails and
its separate true-trust/API-denied counterexample still passes its diagnostic
oracle; no new baseline run in this guest is claimed.

Setup required replacing an incompatible old helper, re-adding the signed
Accessibility row and completing Screen Recording's Quit & Reopen. All precede
the measurement boundary. No independent Input Monitoring grant was added.
[Exclusions](custom-permission-runtime-evidence/exclusions.json) retain those
facts and the rejected tool calls. The
[stop receipt](custom-permission-runtime-evidence/vm-stop.json) confirms teardown.
No guest is handed to the next task.

## Settled input and source authority

Each phase supplied physical `q`, Down, `x`, Up. The same terminal element and
token received exactly `q\x1b[Bx\x1b[A`, with one trusted DOM down/up pair per
key. No terminal bytes or DOM key events arrived in either intervening
permission-transition gap. Two deliberate replay controls are rejected by the
new gap checks. This is a settled-input result; it imposes no deadline or lost-key
budget on the accepted live-transition limitation.

| Phase | Fresh trust before/after | Diagnostic AX result | Source ready | Tap callbacks for eight physical events |
| --- | --- | --- | --- | --- |
| Granted | true / true | success | true | 8 |
| Denied | false / false | `apiDisabled` (`-25211`) | false | 0 |
| Restored | true / true | success | false | 8 |

On denial, capture suspension precedes canonical cleanup. After the Settings on
action, a successful remote probe record precedes resumption. Source readiness
stays revoked; restoration starts no acquisition or selection in this cohort.
The gate's current-revision and application-role conditions are present in the
frozen source and deterministic k173 checks, but the runtime record does not
expose the role value or revision. The ordering above alone cannot close that
runtime observation gap.

The four-case [authority checker](custom-permission-runtime-evidence/authority-check.json)
passes for this same pair of processes:

| Case | Observed boundary |
| --- | --- |
| Ready source | Real denial revokes readiness, retains the old source worker/subscriptions, and a second loss clears a newer pending listing |
| Acquiring, held source read | One native AX read has actually returned before the gate holds; denial permits no next source read and the early refused row stays unavailable |
| Queued publication | An actual completed source observation's queued closure is held, then released after loss; no new readiness appears |
| Native menu tracking | Loss is recorded off main, while notice expiry occurs in `NSEventTrackingRunLoopMode` with the menu still visible |

All four retain source ownership through the real wrapper return and observation
deinitialization. Every recorded subscription removal follows the worker return;
no removal/reinstallation gap is accepted. The source-read gate follows the C
call's actual return, and the source-return gate precedes wrapper return. Neither
is an interrupted OS call.

In the tracking case, permission loss is journal sequence 197; notice expiry is
198, about **8.029 seconds** later. OCR sees `Quit Modaliser` both before and
after the held interval. The expired permission notice is absent from the final
UI snapshot. The measured time and oracle bound are experiment evidence, not a
product timing promise.

These cases challenge only one saved token each. Tracking is idle with respect
to newly queued acquisition work. Loss during watcher cleanup and initial-focus
false-trust cancellation are not separately scheduled at their precise runtime
seams. Those limitations prevent the four-case checker from closing the whole
k171 correction/authority contract.

### Exact publication evidence

`LifetimeProbe.enqueuePublication` stores the already queued body when its gate
is armed. `release("source-publication")` takes that stored body, clears the slot,
unlocks and invokes it synchronously. `FocusEventExperiment` calls this release
from its diagnostic command path before recording command return. These are the
frozen source semantics; [control receipts](custom-permission-runtime-evidence/control-receipts.json)
retain the actual commands and IDs.

The generic authority oracle currently checks the held/released state and lack
of readiness; it does not bind that exact release command receipt to a completed
callback execution. The source and receipts support the observed boundary, but
the checker still needs that binding before final acceptance. A synthetic
evidence record with a dropped callback can otherwise pass. Do not reinterpret
release-state disappearance alone as callback execution.

## Final painted image retry

The accepted [final frame](custom-permission-runtime-evidence/final-painted-image-overlay.png)
visibly shows the Code editor panel with `h → focus.svg` and `j → alpha.txt`.
The [visual review](custom-permission-runtime-evidence/painted-frame-review.json)
binds this observation to its screenshot hash. It is a direct image inspection,
not a programmatic painter assertion.

After a fresh terminal marker and Down, F6 builds a fresh listing. Selecting h
performs one completed native image mapping in live group reference 1, column 1.
The transaction returns with no retained operation or feedback. One trusted
unmodified Space down/up pair reaches the selected image; its scroll moves
**0 → 441** at unchanged zoom 1. The terminal receives neither selection keys nor
Space. [The result](custom-permission-runtime-evidence/final-painted-image.json)
records 4,833 native reads and approximately 0.258 seconds for mapping, without
turning either value into a product budget.

Two earlier attempts remain invalid. The first overlay frame is blank and its
image starts at scroll 812. The second frame is painted but starts at 1253.
Home did not reset it. Ordinary Cmd+Up resets the already focused image to zero,
confirmed by a fresh passive capture before the final attempt. No image-body
click, permission change or restart intervenes. A later painted retry does not
establish reliable painting on the first attempt; the original blank frame is
preserved.

## Review, packaging and reproduction

One bounded read-only review found nine instrument gaps. The
[frozen dispositions](custom-permission-runtime-evidence/runtime-review.json)
record them separately from inherited k173 `review.json`. Before measurement,
the checks gained exact transition-gap input checks, one Code PID across cases,
all-removal subscription ordering, separate permission-diagnostic filtering,
independent trust/native expectations and the mandatory stale-true worker
witness. Native role/revision evidence, callback receipt binding, all-row coverage
and queued work during tracking remain open. No second review ran.

Large result JSON is stored losslessly as `.json.gz`; the
[archive manifest](custom-permission-runtime-evidence/result-archives.json)
records both original and compressed hashes. Ignored raw working copies are
restored for the frozen readers. The archive preserves all bytes, including
repeated journal prefixes and failed trials.

Run from the repository root:

```sh
node docs/research/custom-native-permission-runtime-check.mjs
```

This post-measurement analysis script sits outside the frozen input directory.
It verifies current inputs against both freezes, restores/verifies the archived
bytes, rechecks the inherited counterexample, runs the frozen authority and
image checks, and requires the strict cohort oracle's specific missing-witness
failure. Its successful exit means **the bounded report is consistent**, while
`fullQualification` remains false. The original strict check remains available:

```sh
node docs/research/custom-permission-runtime-evidence/cohort-check.mjs final
```

It exits nonzero. No subject or oracle changed inside the measured interval.
[Graph evidence](custom-permission-runtime-evidence/graph-evidence.json) records
Tier 2 coverage and the direct-source fallback for new/changed files. Heuristic
cross-copy graph edges supplied no completeness claim.

## Remaining design work

k176 must establish a trustworthy native verdict witness and qualify or revise
the trial remote observation against actual true-trust/API-denied access, linking
usable recovery to its role/verdict/revision and tap-ordered cleanup. It must
retain actual-return ownership and keep missing/self/unknown outcomes from
qualifying recovery.

k177 then completes every original k174/k172/k169 requirement, including the
remaining review gaps and four-correction runtime schedules, with settled input
and a fresh painted image retry in the same final processes. Neither a prior
false-trust pass nor a deterministic verdict test substitutes for missing native
acceptance. The existing live-state/input-transition ADRs, production owners,
browser/notebook scope and product-limit work remain unchanged.
