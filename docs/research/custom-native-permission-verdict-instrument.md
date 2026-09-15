# Permission verdict witness instrument

The k178 design child supplies a bounded evidence path from the experimental
remote permission read to capture resumption. It adds diagnostics to a separate
copy of the [k173 candidate](custom-native-permission-coordination.md), inherited
through [k175](custom-native-permission-runtime-cohort.md). It does not qualify
the trial native observation. k179 retains the actual true-trust/apiDisabled
condition and every native acceptance requirement in k176.

The selected recovery contract remains in the
[native editor transaction spec](../specs/vscode-native-editor-transaction.md).
The change neither adopts AXRole nor changes the live-state and input-transition
ADRs. The authority predicates, read scheduling, one-worker lifetime, synchronous
loss route, tap cleanup and explicit-source reacquisition rules remain as in the
candidate. No guest, permission helper, host UI or keyboard input was used here.

## Candidate and instrument

All new inputs and receipts are under
[custom-permission-verdict-evidence](custom-permission-verdict-evidence/subject.json).
The five instrumented files are NativePermissionProbe.swift,
PermissionAccessWorker.swift, KeyboardPermissionGate.swift, KeyboardCapture.swift
and InputProbe.swift. Other copied source and deterministic controls preserve
their predecessor bytes; [inherited-source.json](custom-permission-verdict-evidence/inherited-source.json)
records the 26 original copy inputs.

The actual native method still reads AXRole from the cached foreground remote
PID. It samples trust before the call and again after the call returns. False
trust before the call skips AX and returns denied. A missing/self target skips AX
and returns unknown. An actual apiDisabled return or false trust afterward means
denied; success with the application role means usable; other results mean unknown.
Apple documents the
[AX attribute read and its return](https://developer.apple.com/documentation/applicationservices/1462085-axuielementcopyattributevalue)
and [apiDisabled](https://developer.apple.com/documentation/applicationservices/axerror/apidisabled).
Those API definitions do not establish that AXRole distinguishes the permission
disagreement seen in k171. That remains an empirical requirement for k179.

The journal is process-local diagnostic memory. No permission or source-authority
decision consults it. It retains at most 512 rows and exports copies through the
existing InputProbe snapshot under `permissionWitness`. Its sequence, observation
ID and loss revision are decimal strings, avoiding JSON number precision loss.
The diagnostic counters may wrap; a reused identity or incomplete sequence cannot
be used as evidence. They never recover state or authorize work.

Each row has a stage, sequence, wall-clock time and main-thread flag. Sequence
orders journal insertion; wall-clock time is descriptive, not a synchronization
or native-latency measurement. The candidate records every observation rather
than suppressing repeated classifications.

| Stage | Evidence recorded at the existing seam |
| --- | --- |
| `observation-start` | Request ID and captured loss revision while reserving the occupied worker. |
| `native-verdict` | ID/revision, caller and target PID, read-performed flag, independent before/after trust samples, AX error, attribute, CF value/string type IDs, role representation and derived verdict. |
| `worker-result` | Returned verdict and current stopped state while the worker lock is held. |
| `usable-admission` | Request and current gate revisions, ID and whether the existing gate guard accepted the result. |
| `observation-finished` | Actual return and any synchronous denial delivery completed before releasing the occupied slot. |
| `loss` | New gate loss revision and whether suspension already existed. |
| `tap-cleanup-taken` / `cleanup-finished` | Tap consumption of the cleanup request and the canonical main-loop method's gate acknowledgement. |
| `resume-admitted` | Accepted observation ID, current revision and the cleanup state at the existing resume guard. |
| `tap-enabled` | The same correlation after the actual enable call, with enabled-state readback. |
| `worker-stopped` | Stop and whether the occupied worker still exists. |

A skipped read has `readPerformed=false`, null AX result/attribute/role and null
trust-after. Null means that second sample did not run; it is never invented.
Returned strings are represented from at most 128 UTF-8 input bytes, with a
truncation flag. Non-string values retain their CF type ID and a null role rather
than unbounded descriptions. This is enough to check the candidate's current
classification; it is not a general AX-value recorder.

## Offline evidence contract

[witness-oracle.mjs](custom-permission-verdict-evidence/witness-oracle.mjs) takes
one or more raw `permissionWitness` snapshots. Overlapping rows must be identical,
and their union must cover every sequence in the selected interval. A dropped
prefix without earlier retained snapshots fails. The 512-row cap is an
experiment storage bound, not a product limit or a guaranteed sampling interval.

The checker derives the verdict from the recorded raw read fields, then follows
the same observation through the worker and current-revision gate. A default
passing interval must contain a delivered denied read with both trust samples
true and AX error -25211, followed by an accepted current usable observation,
tap-ordered canonical cleanup, resume admission and a successful tap-enable
readback. Stale results, stopped results, skipped reads, unknown values and
unlinked recovery cannot supply that chain.

The explicit `afterSequence` option bounds an interval; it does not restore
missing state. Start at zero or at a quiescent boundary before a complete
loss/read/cleanup/recovery chain, retain every relevant row, and keep the default
disagreement/recovery requirements for native qualification work. The optional
requirements are disabled only by the deterministic rejection schedules that
intentionally never recover.

The checker always reports `nativeQualification=false`. Runtime provenance,
actual OS conditions, source revocation, input delivery and painted image
behavior require separate evidence. A fabricated JSON trace passing a consistency
checker cannot establish that native calls occurred.

## Verification

[verify.mjs](custom-permission-verdict-evidence/verify.mjs) freezes the candidate,
checks, report/spec, build manifest/log, toolchain receipt and review evidence.
It verifies the full build's recorded source/dependency inventory, every injected
source mapping, restored production inputs and compiled binary hash. The final
[verification.json](custom-permission-verdict-evidence/verification.json) binds
those inputs to command and result receipts; revalidation checks their hashes
without overwriting the frozen run. The temporary full candidate build is recorded
in [candidate-build.json](custom-permission-verdict-evidence/candidate-build.json).

| Check | Scope and discriminating controls |
| --- | --- |
| Native read | Nine exact-method cases: usable, true/true/apiDisabled, false-before, false-after, wrong/nil role, other error, self and missing target. Only OS boundaries are replaced. |
| Worker/gate | Candidate gate and worker pass; five broken trust-only, stale-grant, lost-call, stopped-success and unknown-success variants fail. |
| Tap cleanup | Exact candidate methods pass; cleanup moved to the observing worker recreates a late arm/buffer and fails. |
| Escape and replay | Five Escape and six detached-buffer/post-admission schedules pass; removing the final admission fence fails. |
| Source arbitration | Cleanup loss, repeated loss and fresh explicit retry pass; extracted-intent and repeated-loss mutations fail. |
| End-to-end trace | Seven exact-method schedules cover recovery, stale return, stopped return, unknown, missing, self and journal overflow. Thirteen corrupted-evidence controls fail. |
| Review controls | Five mutations reject interleaved loss, missing/null type IDs and stop/admission inconsistencies. Four were newly rejected by fixes for three review findings. |
| Build/format | Complete temporary experiment compiles; the three substantially edited Swift files pass the inherited formatter configuration. |

The end-to-end harness uses the real candidate read/classification methods,
worker, gate, loss route, tap permission methods and canonical cleanup method.
It replaces OS operations and evaluator/owner boundaries. The main dispatch queue
executes cleanup; semaphores hold native-read doubles for stale/stop schedules.
This proves what the instrument records in those schedules, not macOS permission
behavior or successful real Scheme cleanup.

The initial native-record red result is retained in
[native-read-red.log](custom-permission-verdict-evidence/native-read-red.log).
One fresh-context adversarial review found three actionable checker defects.
Their reproductions, fixes and limits are recorded in
[review.json](custom-permission-verdict-evidence/review.json), with both red and
final control receipts. No authority change was needed to resolve them.

## Limits and handoff

- `observation-start` is request reservation before the serial queue executes.
  There is no correlated native-enter row. An unfinished request cannot identify
  whether AX has entered or is still queued; actual-return ownership is covered
  by the deterministic worker controls and inherited native-lifetime evidence.
- The oracle supports one capture/worker lifetime. It does not join processes,
  reconstruct dropped state or accept diagnostic counter wrap. Concurrent loss
  around request revision capture can conservatively invalidate an interval.
- A loss can interleave between gate resume and the OS enable call. This inherited
  non-atomic OS boundary remains; the checker refuses to count that sequence as
  recovery. The journal adds bounded locking and can perturb timing.
- Cleanup completion is the existing method's acknowledgement, not proof of
  every Scheme effect. Enabled-state readback is not proof that settled input
  arrived. These checks do not replace the native cohort.
- k175's false-trust cohort and k171's actual disagreement remain frozen
  predecessor evidence. This child neither reruns nor extends their native claims.

k179 must copy this subject before further edits, qualify or revise the trial
observation in a fresh owned pinned guest, and obtain actual repaired-candidate
true/true/apiDisabled evidence. It must preserve complete journal coverage and
compiled/deployed/runtime identities, then demonstrate coupled source revocation,
settled input and a fresh painted image selection with trusted keyboard effect
in unchanged processes. Setup must end before measurement; all attempts remain
recorded and the guest must be stopped.

k176 remains live through k179. k177 retains the complete k174/k172/k169 authority
and correction rollup. k170 retains the independent image/native/parked return and
retention cases. Production adoption, product limits and final delivery remain
with their existing owners.
