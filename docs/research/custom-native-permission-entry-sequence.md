# Native permission entry sequence

## Result and design decision

**The reconstructed entry did not reproduce true-trust/API-disabled access.**
The repaired candidate remains experimental. Its unchanged strict witness oracle
fails with `missing true-trust/apiDisabled witness`; no native observation or
recovery contract is adopted by this experiment.

The [transaction specification](../specs/vscode-native-editor-transaction.md),
[live-state ADR](../adr/editor-actions-use-live-state.md) and
[permission-transition ADR](../adr/live-permission-changes-may-lose-input.md)
remain current and unchanged. The failed entry supplies no reason to weaken
their acceptance boundary. The comparison work order belongs in the Grove brief,
not in a second product specification.

This is the independently verifiable evidence slice
`custom-native-permission-entry-sequence-k182`. Its parent k181 retains every
original k179/k176 native requirement. The next design, k183, owns one finite
matched rejected/repaired candidate comparison and the remaining qualification.
k177 retains the broader authority/correction rollup; k170 and outer product
and delivery owners remain live.

## Entry hypothesis

The [earlier counterexample](custom-native-permission-observations.md) measured
a rejected candidate that was already denied when its final diagnostic began.
The preceding [authority driver](custom-permission-authority-evidence/authority.mjs)
and [preflight record](custom-permission-authority-evidence/preflight-authority.json)
establish this concrete sequence:

1. Depart to Finder, drain source work, activate Code and physically press F8
   before each case.
2. Acquire ready source authority with source-return armed. Switch Accessibility
   off/on, attempt a fresh listing while the old return is held, then switch
   off/on again. Attempt the old row before releasing and draining the worker.
3. Acquire with source-read and source-return armed. Attempt admission before
   off, switch off/on, and attempt admission again before releasing source-read.
   Retain the wrapper through source-return, then release and drain it.
4. Acquire with source-publication and source-return armed. Hold the actual
   queued publication, then switch Accessibility off while Code stays foreground.

The first retained k171 contradictory diagnostic, journal sequence 112, occurs
about **164 seconds after** the publication-off action. It does not establish an
immediate effect or an OS latency bound. The [bounded review](custom-permission-entry-evidence/entry-review.json)
confirmed the actual departure and admission operations already existed in the
copied driver; it prompted a finite denied dwell and separate treatment of the
two native paths.

The new [entry driver](custom-permission-entry-evidence/entry.mjs) exercises that
sequence on the unchanged k178 repaired candidate. It plans 37 samples with
five-second waits, nominally 180 seconds plus sampling overhead. This reconstructs
the entry sequence, not the earlier clone's complete signing, consent and process
history. The effects of those differences remain unknown.

## Recorded native interval

The owned guest was `custom-permission-k181`, macOS 26.5 (25F71), arm64,
Code 1.137.0. Modaliser PID **1243**, started **06:03:54 UTC**, and Code PID
**739**, started **05:51:01 UTC**, remained unchanged across measurement.
The two source rows were the image `focus.svg` and text `alpha.txt`; image zoom
and the terminal probe were established during setup.

The host input freeze starts at **06:05:16.763 UTC**. The entry starts afterward
at **06:05:16.797 UTC**. Within the guest journal, the actual departure event
precedes completed observation **319**, sequence **1595**, before the first
Settings off. The checker starts after that completed observation, so all
worker ownership checks begin at a settled boundary inside the experiment.
It uses guest events for native ordering, not a host/guest timestamp comparison.

| Evidence inside that boundary | Recorded result |
| --- | --- |
| Consecutive witness rows | **5,655**, sequences 1596–7250 |
| Native observations | **954**, with no occupied read left at the end |
| Actual successful remote AXRole reads | **91**, trust true before and after |
| Denied worker observations | **863**, all skipped the AX read on false trust |
| True/true/API-disabled worker returns | **0** |
| Linked tap recoveries in the earlier ready/read cases | **3** |
| Separate AXFocusedWindow diagnostics | 37 false/false with API-disabled; 3 true/true with success |

The full retained stream contains 6,120 rows after sequence 1130, including 465
rows before the chosen in-experiment boundary. The original
[warmup-inclusive structural receipt](custom-permission-entry-evidence/offline-verification-warmup-inclusive.json)
is retained; the [final checker result](custom-permission-entry-evidence/offline-verification.json)
explicitly distinguishes it from the measured prefix.

The diagnostic runs the existing main-thread AXFocusedWindow read; the candidate
worker observes remote AXRole off main. A diagnostic result cannot stand in for
that worker's raw result, revision, admission or tap-enable witness. Apple's
[trust query](https://developer.apple.com/documentation/applicationservices/1460720-axisprocesstrusted),
[attribute-read API](https://developer.apple.com/documentation/applicationservices/1462085-axuielementcopyattributevalue)
and [API-disabled error](https://developer.apple.com/documentation/applicationservices/axerror/apidisabled)
describe these distinct observations; they do not establish the cause of the
earlier disagreement.

### Source lifetime and the incomplete publication case

| Retained state | Authority and lifetime |
| --- | --- |
| Ready acquisition | Ready and acquisition wanted; worker and both watchers live |
| Ready denial, repeated denial and old-row attempt | Ready/wanted false; actual source-return and both watchers retained |
| Held-read denial and old-row attempt | Ready/wanted false; source-read and both watchers retained |
| Read released | Real wrapper reaches source-return before worker/subscription drain |
| Ready/read final drain | Ready/wanted/running false; both watchers off; no holds |
| Held publication after off | Ready/wanted false; source-publication, source-return and both watchers retained |

The publication case preserves **34 denied snapshots**, indices 0–33. Its last
diagnostic ends **215.087 guest-clock seconds** after the actual off action.
The last host snapshot is captured at **06:09:18.715 UTC**. These are separate
clock observations. The planned 37-sample loop and publication case did **not**
finish, and neither the case nor the overall record has an `ended` field.

The source states support revocation and retained-return observations under
false trust. They do not qualify the missing true-trust denial. No new settled
physical-input cohort or painted-overlay image keyboard retry was performed
under that absent condition. Earlier passing cohorts remain predecessor evidence.

## Recorder failure and repair

The aggregate recorder repeatedly embedded the complete prior host journal,
including earlier keyboard snapshots. Serializing the growing aggregate failed
with `RangeError: Invalid string length`. The last valid JSON is **530,113,569
bytes**. Its [full raw archive](custom-permission-entry-evidence/final-entry.json.gz),
[error/progress log](custom-permission-entry-evidence/entry-progress.log) and
[independent post-failure snapshot](custom-permission-entry-evidence/after-recorder-failure.json.gz)
are preserved. The progress field also searched for `native-read-verdict`, while
the actual witness stage is `native-verdict`. That field is not evidence; the
independent checker reads the actual stage and retains the strict failure.

The [projection](custom-permission-entry-evidence/entry-projection.json.gz)
interns 40 distinct keyboard probes referenced 882 times. Repeated IDs must have
identical values. A full rebuild from the compressed raw archive produces
[identical projection bytes](custom-permission-entry-evidence/projection-roundtrip.json).
The [archive manifest](custom-permission-entry-evidence/archives.json) retains
raw and compressed lengths and SHA-256 identities. Compression preserves the
original bytes; it does not replace missing observations.

The separate [snapshot recorder](custom-permission-entry-recorder/snapshot.mjs)
saves one uniquely named compressed snapshot at a time and returns a filename,
length and digest. Aggregates retain references only. Its
[check](custom-permission-entry-recorder/check.mjs) round-trips all **55** saved
native snapshots exactly, with a largest compressed snapshot of 607,162 bytes
and a 7,042-byte reference manifest. Duplicate names, path escape, missing files
and altered compressed bytes all fail. This verifies a recording seam for the
next copied driver; it is not a rerun or a modification of the frozen candidate.

## Cleanup, identities and exclusions

The [primary freeze](custom-permission-entry-evidence/measurement-after.json)
closes at **06:11:26.887 UTC**, before explicit cleanup. The
[cleanup record](custom-permission-entry-evidence/cleanup-restoration.json.gz)
runs from **06:11:26.920 to 06:11:39.069 UTC**: actual Settings restoration,
release of the queued publication, release/return of the source wrapper, then
observation destruction and watcher drain. Readiness stays false. Its bounded
permission ring is not joined to the earlier prefix across the recording gap.
This is separate cleanup evidence, not continuous permission-recovery acceptance.

- [Host before](custom-permission-entry-evidence/measurement-before.json) and
  after match **2,621 named inputs**, including exact source/dependencies,
  drivers/oracles, manifests, fixtures and retained runtime inputs. Current hashes
  still match, including after cleanup. The frozen candidate and predecessors
  were not edited to repair the recorder.
- [Guest before](custom-permission-entry-evidence/entry-before-identity.txt) and
  [after](custom-permission-entry-evidence/entry-after-identity.txt) match **3,264
  file identities**. All **95 distinct runtime sys/profile paths** match their
  downloaded copies; duplicate profile copies are checked against the same paths.
- The [binary comparison](custom-permission-entry-evidence/candidate-binary-identity.json)
  binds the unchanged k178 compiled executable to deployed bytes. Its 22,793,840
  byte prefix matches after the established two signature-length fields are
  normalized and the trailing signature excluded. The deployed hash appears in
  both guest inventories. The original temporary binaries may later disappear;
  the receipt alone is not a future rebuild.
- The [process-before](custom-permission-entry-evidence/processes-entry-before.txt)
  and [process-after](custom-permission-entry-evidence/processes-entry-after.txt)
  records preserve exact PID/start/command lines. The separate Code-as-Node
  terminal probe is not the Code application process.
- [Setup exclusions](custom-permission-entry-evidence/setup-exclusions.json)
  preserve scratch-tab/key-command errors, the initial unlicensed-toolchain
  failure, permission setup/relaunches, a no-origin diagnostic error and late
  testing-agent network prompt. The premature setup freeze is retained
  separately. No independent Input Monitoring consent was requested.
- A Code `--version` setup launch timed out; later metadata came from the app
  bundle. The held-read restoration helper also has a launcher timeout with
  complete returned action JSON. Complete helper output proves its recorded
  action observations, not process exit. Exact commands/outcomes are in
  [actions](custom-permission-entry-evidence/actions.jsonl).
- The [stop receipt](custom-permission-entry-evidence/vm-stop.json) and
  [subsequent list](custom-permission-entry-evidence/vm-list-after-stop.json)
  confirm the owned clone is stopped. All GUI and permission work used that
  explicitly pinned guest.
- [Tier 2 graph coverage](custom-permission-entry-evidence/graph-evidence.json)
  reports matching metadata and no recorded gaps for the material native paths.
  Untracked/changed analysis sources and the oversized raw JSON were read
  directly. Heuristic edges across predecessor copies are not ownership proof;
  coverage remains a best-effort signal.

## Verification and remaining design

Run from the repository root:

```sh
node --max-old-space-size=4096 docs/research/custom-native-permission-entry-check.mjs
node --max-old-space-size=4096 docs/research/custom-permission-entry-recorder/check.mjs
```

The first command returns `evidenceConsistent: true` and
`nativeQualification: false`. It checks current frozen inputs, archives,
projection identity/references, the contiguous measured witness, retained source
states, separate cleanup and stopped guest. Its controls reject a witness hole,
an altered native answer, premature watcher removal and a corrupt probe reference.
The [post-processing receipt](custom-permission-entry-evidence/postprocessing-verification.json)
binds exact inputs before/after these checks and syntax validation. All eight
[inherited candidate checks](custom-permission-entry-evidence/inherited-verification.json)
also passed before native measurement; none supplies the missing OS observation.

The next comparison tests whether the original rejected candidate can reproduce
its disagreement in the same available environment, using a fresh clone for
each arm and one declared finite denied dwell. Matching actual operations and
recording unavoidable setup differences can distinguish a non-reproducing
control from a repaired-candidate-specific result. It cannot, by itself, infer
macOS internals. If both arms fail, surface that reproducibility limit and the
choice of new discriminating evidence or a human scope decision; do not create
an undeclared sequence of identical false-trust runs.

Qualification still requires an actual repaired-candidate remote AX return of
API-disabled with both fresh trust reads true, its complete worker/revision/
cleanup/tap-enable witness, stale/stopped/unknown/missing/self refusal, coupled
source revocation and a fresh explicit listing, plus same-process settled input
and a fresh painted-image selection with trusted keyboard effect. No predecessor
trace, injected answer, relaxed assertion or cleanup restart meets that contract.
