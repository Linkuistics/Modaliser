# Cold native source acquisition

Spacing unsuccessful native scans lets the automatic listing observe the source
marker in two fresh editor processes where immediate rescanning exhausted the
same read budget. This establishes a useful acquisition policy for the
[unshipped handoff](../specs/vscode-native-editor-transaction.md), not reliable
first-selection availability. Selecting a row during acquisition still refuses
it and cancels that acquisition.

The experiment retains the complete [image composition](custom-native-image-composition.md).
It changes only source-scan cadence and diagnostics. The warmed hidden-image
control still delivers trusted Space scrolling through the actual overlay.
Production source and predecessor evidence remain unchanged.

## Comparison

All GUI activity used the owned macOS TestAnyware clone
`custom-source-readiness-k145`, explicitly pinned in the driver, at 1920×1080.
“Cold” means the first source listing in a newly launched Code process, with the
image and text tabs opened through the GUI and no separate native Code probe.
It does not assert that the operating system has never inspected that process.
The Code archive, companion, fixture and app resources are the retained k141
subjects identified in [subjects.json](custom-source-readiness-evidence/subjects.json).

The inherited binary first fails its readiness assertion. An explicit later
listing succeeds in the same Code process. A new binary then supplies both
comparison modes: immediate repeat or a 20 ms requested interval after each
complete pass that found no marker. Both modes retain the 12,000-read, three-second,
1,500-node and depth-50 experimental guards. Every repeat still checks current
source intent, foreground process and captured native window. A successful scan
must find one exact marker, verify its native window, obtain live-peer validation
and pass the existing checks before publishing readiness.

| Observation | Code PID | Attempts begun | Largest completed tree | Reads | Elapsed seconds | Outcome |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Inherited first listing | 936 | 454 | 13 | 12,000 | 0.466 | Observation-bound refusal |
| Inherited later listing | 936 | 1 | 381 | 766 | 0.050 | Ready |
| Candidate immediate, final comparison | 1175 | 453 | 13 | 12,000 | 0.453 | Observation-bound refusal |
| Candidate paced, first listing A | 1244 | 75 | 378 | 2,748 | 2.093 | Ready |
| Candidate paced, first listing E | 1411 | 79 | 378 | 2,858 | 2.090 | Ready |
| Candidate paced, early row | 1487 | 6 | 13 | 154 | 0.162 | Row refused; acquisition returned |
| Candidate paced, later listing | 1487 | 1 | 444 | 892 | 0.095 | Ready |

Reads count the guarded attribute-copy calls, excluding the exposure request and
workspace observations. Elapsed time is the observation object's monotonic age, including surrounding
source setup/validation until the recorded event. It is not a native-call return
deadline. Failed scans can consume reads without completing a pass: the final
immediate comparison has 452 complete passes and a partial 453rd. The candidate
records at most 512 completed passes; that limit does not truncate these trials.

In each paced cold success, the trace begins with 12-node passes, continues with
13-node passes, and then records exactly one marker in a 378-node pass. The
marker appears only after approximately two seconds. The immediate arm has
already spent all its reads by then. The same-binary comparison supports pacing
unsuccessful observations rather than enlarging the read budget. These two
successes do not determine the best interval or establish a success rate across
machines, Code versions or layouts. Native notification-driven acquisition
would need its own event evidence and was not tested here.

## Admission and keyboard behavior

[early-a.json](custom-source-readiness-evidence/early-a.json) records the source
as acquiring and unready immediately before the real `h` row key. The host
records `refused-unavailable`, then `source-cancelled` and actual
`binding-worker-return`. The final state is unready, not acquiring, with zero
retained selections. No admission or readiness publication occurs in that
interval. A later explicit listing acquires fresh source state. This is evidence
that acquisition pacing preserves refusal, not a design for queuing early rows
or providing user-visible feedback.

After later acquisition, the [hidden-image control](custom-source-readiness-evidence/warm-hidden.json)
starts from fresh terminal marker and arrow bytes. The actual overlay selects
the existing image. Native preparation returns before the focus call, the focus
call returns, and the host result and companion activation return are recorded.
The subsequent Space keydown and keyup are trusted events in the image document;
its scroll position changes from 0 to 441 pixels at unchanged 100% zoom. Terminal
bytes remain unchanged across selection and Space. Passive runtime capture does
not navigate, focus, scroll or synthesize input. This is one warmed regression
control; it does not replace the final hidden/shown, selected/recreated and
original/native matrix owed by the complete design.

The interval runs on the existing source worker. It neither creates another
owner nor releases pending native work. The existing exposure request still sets
`AXManualAccessibility`; the inherited “Reads only” comment must not be read as
claiming that acquisition has no native side effect. No focus-policy comparison
was reopened.

## Subjects and verification

The [build record](custom-source-readiness-evidence/final-build.json) identifies
the temporary experiment sources and all 2,442 restored build inputs. The
[binary comparison](custom-source-readiness-evidence/final-binary-identity.json)
matches compiled and deployed bytes before the trailing signature, normalizing
only the two documented signature-length fields. The deployed hash appears in
the guest inventories. All 158 files in the inherited k141 evidence inventory
still match their recorded hashes.

The inherited before/after inventory contains 3,217 regular files. Both candidate
mode inventories contain 3,218, adding the mode file. They cover the Code and
Modaliser app bundles, installed companion and observer, runtime Scheme cache
(`sys`), configuration, fixture resources, scripts, settings and keybindings.
Each pair is identical. Between the candidate pairs, only the mode file's hash
differs. These are regular-file inventories of the declared subjects, not a hash
of the operating system or mutable editor workspace storage. Listing records
also retain hashes of their local driver inputs; the keyboard driver inputs
match before and after that control.

Run from the repository root:

```sh
node docs/research/custom-source-readiness-evidence/verify.mjs
```

The [verification result](custom-source-readiness-evidence/verification.json)
checks source/publication correlation, observed marker evidence, actual worker
return, fresh-process separation, keyboard/terminal observations, input hashes
and restoration. Five counterexamples are rejected: a missing marker, wrong
published peer, missing worker-return event, synthetic Space and terminal input
leakage. This offline checker consumes retained observations; it is not a fresh
runtime test. The current dependency checkouts are needed for its build-input
restoration check.

A [bounded fresh-context review](custom-source-readiness-evidence/review.md)
found no contract-breaking issue in the cadence/instrumentation delta. Its
static result does not establish timing or wider lifecycle behavior.

## Exclusions and remaining design

The preliminary `immediate-a` trial also refuses after 12,000 reads, but its
before-inventory collection overlapped the trial. It is excluded from the final
same-binary comparison. `paced-b` is invalid: Code had actually quit after a
launcher timeout, and the subsequent key opened the global overlay without a
source-preparation request. `paced-c` and `paced-d` stop in restart setup; they
are not listing outcomes. Their raw tool results remain in
[actions.jsonl](custom-source-readiness-evidence/actions.jsonl).

The verified restart driver waits for an atomically published process observation
showing the previous Code process absent before launch, then observes the new
PID. Launcher timeout, output silence and elapsed waiting never establish native
completion. Accessibility had to be refreshed after changing the ad hoc signed
executable; the changed binary's boot journal records trusted status before its
trials. Setup-only launch/permission failures are not acquisition outcomes.

The requested 20 ms interval may sleep longer. The three-second guard refuses
new reads when checked; it cannot interrupt an AX call already entered. This
cohort measures the immediate read-bound refusal and early cancellation return,
not a paced missing-marker timeout or hung native-call lifetime. Product limits,
permission loss, replacement, wider binding, visible feedback, disposal and
independently delayed/lost returns remain open. The existing live-state ADR
already governs the decision; this experiment adds no persistent recovery or
new architectural seam.

Grove's remaining `custom-native-image-completion-k146` retains the complete
acceptance charter. The source worker was explicitly revoked and observed
returned with zero retained selections before the owned clone was
[stopped](custom-source-readiness-evidence/vm-stop.json). No production planning
or adoption follows from this narrow result.
