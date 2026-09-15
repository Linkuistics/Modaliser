# Independent permission-experiment lifecycle evidence

This is k220's built native collector, streaming archive adapter and offline
consumer. It composes k219's unchanged phase archives and strict worker checks.
All retained controls are synthetic. No guest was allocated and native callback
delivery, actual setup controls and native feasibility have not been exercised.

## Reproduce

From the repository root:

```sh
node docs/research/custom-permission-row-evidence/tools/lifecycle/controls.mjs --verify docs/research/custom-permission-row-evidence/tools/lifecycle-k220
node docs/research/custom-permission-row-evidence/tools/lifecycle/controls.mjs /tmp/new-lifecycle-controls
node docs/research/custom-permission-row-evidence/tools/lifecycle/check.mjs docs/research/custom-permission-row-evidence/tools/lifecycle-k220/positive/input.json
```

Generation builds `Monitor.swift` with the resolved Swift compiler and SDK,
warnings as errors, then invokes only `--help` and `--replay`. Replay consumes
synthetic sensor records and exercises the same JSON encoder as native recording,
assigning its own session and contiguous sequence. It forcibly labels starts
synthetic; it never instantiates the native observer. The controls then stream the
actual executable output into `LifecycleRecorder`, and read the resulting
compressed phase archives alongside independent raw/causal archives.

Existing output directories refuse. A failed generation preserves its files;
choose a new directory after a source correction. Verification checks every named
input/output digest, compares each retained case's current offline result, and
revalidates k219, which in turn revalidates k203's exact-method/strict-oracle
instrument. It does not rewrite receipts or claim to rerun native callbacks.

## Native collector contract

Only in a subsequently authorized, owned TestAnyware guest, start the built
binary **before the first candidate or Code launch**:

```text
monitor --record SECONDS CODE_BUNDLE CANDIDATE_BUNDLE
```

The bundle IDs must come from the frozen subjects; the command's help examples
are illustrative. stdout is a continuous version-1 JSONL stream, stderr contains
structured fatal errors. The process ends after the supplied duration (1–3600
seconds). The final `end` event is distinct from an exit receipt; the consuming
launcher must await the process and retain its status and complete stdout/stderr.
Exit 0 alone does not mean that the stream has no `error` records.

The collector uses AppKit workspace activation/deactivation notifications and
observes `runningApplications`, supplementing launch/termination notifications
with list reconciliation and 100 ms samples. Apple's documentation explicitly
says ordinary launch notifications omit background/LSUIElement applications:
[NSWorkspace launch notifications](https://developer.apple.com/documentation/appkit/nsworkspace/didlaunchapplicationnotification).
The initial application baseline, observed additions/removals and sampled
frontmost/Code/candidate identities carry PID plus kernel start seconds and
microseconds from `proc_pidinfo(PROC_PIDTBSDINFO)`. Reusing a PID does not preserve
identity. There is no wall-clock start-date fallback.

AX observers subscribe to Code's focused/main-window changes and window creation;
every sampled focused window receives a destruction subscription. Window tokens
refer to retained AX elements compared with `CFEqual`, scoped to this monitor
session, not titles or rectangles. A token is never recycled in that session.
The collector reports unsupported/failed subscriptions and identity/read errors.
An app with no focused window (`AXError.noValue`) can be normal in setup; its
null window cannot satisfy a protected interval. The installed SDK headers and
Swift dependency scan are part of the build receipt, including the native API
definitions used to compile this collector.

Each row carries sequence, session, elapsed monotonic milliseconds and wall time.
Samples additionally carry whole-acquisition start and frontmost-read start/end.
The timer requests 100 ms intervals with zero tolerance. Actual acquisition
bounds, not timer intent or archive timestamps, determine offline coverage.
The reader conservatively requires no acquisition-bound gap over 100 ms and no
whole sample taking over 100 ms. Jitter or slow AX work can therefore reject a
run; no control success proves that the guest will sustain this cadence.

The observer never requests permission, sets an AX attribute, activates an app,
sends input, talks to the candidate, or changes verdict/source authority.
Granting the observer required access and binding its responsible process remain
setup obligations of the consuming instrument.

### Observation limits

This is application-process observation through NSWorkspace, not a kernel audit
of every Unix child or an Endpoint Security entitlement. Use a predeclared
harmless **application process** for the launch/exit setup control. The consuming
launcher still owns child/launcher completion receipts and startup accounting.
Very short-lived apps, delayed/coalesced workspace updates or native AX events
may escape observation. Polling plus notifications is evidence with that limit,
never a proof that macOS cannot omit an event. Missing identities, events,
sequences, subscriptions or intervals cannot be interpreted as stable authority.

## Archive adapter and reader

`LifecycleRecorder(newRoot, plan)` consumes three contiguous declared phases:
`[{phase:'setup',startMs:0,capMs:...}, {phase:'measurement',...},
{phase:'cleanup',...}]`. Bounds are on the collector's elapsed clock and must be
fixed before recording. It writes each event immediately as its own exclusive
gzip snapshot using k219 `PhaseWriter`; it never copies the accumulated journal
into later snapshots. Events on a phase boundary belong to the following phase.
Source sequence remains continuous across all three archives.

`append(row)` retains the event, advances phase seals when needed, and never
extends a cap. `finish()` requires a final `end` and no trailing rows, publishes
`receipts.json` once, and refuses a second finish. Any failure poisons the writer.
An interrupted/malformed/over-cap stream keeps its partial files without a
successful external receipt root. Preserve any raw launcher journal separately.
The streaming CLI accepts a JSONL filename or `-` for stdin:

```text
node record.mjs STREAM_OR_MINUS NEW_OUTPUT_ROOT PLAN.json
```

Backpressure from synchronous compression can delay collection; a resulting
sample gap fails the offline check. The full driver must await both collector
and recorder and bind their receipts; a shell pipeline's last exit code alone
is insufficient. k215/k217 own clock correspondence, readiness, phase admission
and the full serialized native schedule. This module does not launch a guest.

`read.mjs` accepts externally anchored lifecycle phases and an immutable protected
interval, including exact Code/candidate identities and the session window token.
It checks all phase bytes with `readPhase`, contiguous event sequence, session,
event time, subscription/readiness/start-before-launch evidence, acquisition
coverage through the interval, stable process/window/frontmost identity and
native events between samples. A departure followed by a return between samples
still fails. Cleanup cannot supply observations beyond the measurement cap.
No interval is inferred by searching for a qualifying prefix.

`check.mjs` additionally consumes the independent measurement worker archive via
unchanged `inspectArchive`. Raw idle alone cannot conceal raw-first/causal-second
export skew: k219 requires every delivery's finish and actual return, even after
an earlier qualifying pair. Strict witness and causal qualification retain their
separate original results. Setup and cleanup never supply a missing worker tail.
All these tools return `nativeQualification:false`; the composed checker also
returns `nativeAdmission:false` unconditionally.

The composed checker identifies setup departure/return and harmless-process
launch/exit shapes separately from the protected interval. Its `native` field
only describes the recorded mode, not authenticated native evidence. Synthetic
archives, caller-supplied labels or matching hashes cannot authenticate sensor
origin. Later native admission must bind actual invocations, frozen executable
identity, guest ownership, independent stimulus/launcher receipts and observed
setup controls. No fixture satisfies that prerequisite.

## Receipts and original k214 obligations

`lifecycle-k220/result.json` is the external retained control root. It binds all
case archives/results, executable, build/command logs, test logs, replay input and
output, source inventories and before/after digests. `build-receipt.json` binds
the binary, resolved compiler/SDK and all existing file paths extracted from the
compiler's transitive dependency scan. The compressed scan and linked-library
listing are retained. Generated module paths are listed separately. Node imports
are local lifecycle/archive files or Node built-ins, all inventoried.

These are this increment's immutable build/dependency receipts. They are not
k215's full host/build/toolchain/guest runtime freeze: linker/runtime dylib
closure, deployed identity, signing, actual guest SDK/OS correspondence and the
full input-root receipt still belong to that later leaf. Hashes anchor a trusted
root's bytes; an actor able to replace the whole root can replace the evidence.

| Original k214 condition | Delivered evidence / retained owner |
| --- | --- |
| Independent activation/window/process collector, PID/start, 100 ms samples, sequence/errors | Built `Monitor.swift`; acquired-time checks in `read.mjs`; native delivery still requires actual setup controls. |
| Offline departure/return, launch/exit, missing interval and replacement controls | Built encoder replay, independent phase archives and composed checker; retained named cases plus Node regressions. |
| Immutable compressed snapshots, unique references, lengths/digests, both 512-row overlaps | Unchanged k219 writer/reader and revalidation; independent lifecycle/raw roots for setup, measurement, cleanup. |
| Complete worker intervals including occupied/unmatched/export-skew tails | Unchanged k219 completeness checks and rejecting controls; composed `worker-export-skew` case. No trimming, extra cap or cleanup join. |
| Strict oracle/exact-method preservation | k219 revalidation invokes unchanged k203 revalidation; no predecessor source or receipt edited. |
| Executable controls, build receipts and dependency inventory | `controls.mjs`, `lifecycle-k220/result.json`, dependency scan and build receipt. |
| No guest; actual setup positives before native admission | No guest used; later k209 freeze/readiness/execution must require actual departure/return and harmless-app launch/exit. Every current result denies native admission. |

The current application-state ADR remains unchanged: these are experiment
artifacts, not runtime action persistence or crash recovery.
