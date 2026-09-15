# Native permission entry control

## Result

Neither the original rejected candidate nor the repaired candidate reproduced
true trust before and after an `apiDisabled` return in this finite comparison.
The repaired observation remains **experimental and unqualified**. The unchanged
strict witness fails with `missing true-trust/apiDisabled witness`.

This establishes a reproducibility limit for the tested clean-guest setup and
sequence. It does not establish that macOS cannot enter the previously observed
state, identify an OS cause, or qualify recovery from that state.

The [offline verification](custom-permission-entry-control-evidence/verification.json)
reports `evidenceConsistent: true` and `nativeQualification: false`.

| Measured evidence | Rejected k171 candidate | Repaired k178 candidate |
| --- | ---: | ---: |
| Fresh main-thread diagnostics | 42 | 42 |
| Diagnostic true/true/`apiDisabled` | 0 | 0 |
| Publication-denied samples | 36 | 36 |
| Denied dwell, seconds | 180.001097 | 180.000674 |
| Failed required or optional state predicates | 0 | 0 |
| Full archived measurement snapshots | 70 | 70 |
| Separate cleanup snapshots | 3 | 3 |
| Frozen host inputs | 2,633 | 2,632 |
| Unchanged guest input files | 3,264 | 3,264 |

The repaired measured worker interval contains **812 observations**: **84 actual
successful remote AX reads**, and **728 reads skipped on false trust before the
call**. None is an actual disabled AX return. The unchanged structural oracle
checks **4,810 consecutive rows**, observations and revision ownership, with
**three linked tap recoveries** and no pending observation at the end. Its
relaxed invocation checks structure only; the strict invocation still fails.

There are 5,322 distinct retained worker rows when the 512-row acquired baseline
is included. The measured interval starts after completed row `14615` and ends
at `19425`. These counts exclude separate cleanup. No cleanup interval is joined
to the measured witness to claim additional native acceptance.

## Declared comparison

The [plan](custom-permission-entry-control-evidence/comparison.json),
[driver](custom-permission-entry-control-evidence/entry.mjs), recorder and native
inputs were finalized before either arm. Each arm used a fresh owned clone of
`testanyware-golden-macos-tahoe`, macOS 26.5 (25F71), arm64, Code 1.137.0 and a
1920×1080 display. Signing, Accessibility and Screen Recording setup, including
the setup Quit & Reopen, finished before measurement. There was no independent
Input Monitoring grant.

Both guests used the same archived app resources, Code, companion, helper,
fixture and static profile configuration. The image editor was opened at 100%
zoom, the text editor selected, and the raw terminal probe started before the
freeze. Each case began with actual application departure, source drain, Code
activation and physical F8 terminal focus. The source gates exercise existing
native work; they do not inject permission answers or manufacture an AX return.

1. **Ready:** hold source return; acquire readiness; deny and restore; request a
   new preparation behind the held return; deny and restore again; attempt the
   old row; release and observe drain.
2. **Read:** hold source read and return; acquire to the read gate; attempt an
   early admission; deny and restore; attempt the old row; release read, observe
   the return gate, release it and observe drain.
3. **Publication:** hold queued publication and source return; acquire to the
   publication gate; deny; observe for the declared 180-second wall-clock dwell.

All expected states were observed in both arms. During measured denial, readiness
and acquisition intent were revoked. The nominal sequence therefore also reached
the specified source states; no failed predicate was discarded to claim a match.
This is false-trust source evidence, not proof of revocation under the missing
true-trust/native-access condition.

The driver started a sample immediately after final off, then approximately
every five seconds. No sample started at or after the 180-second deadline.
The last starts were 175.012329 and 175.048820 seconds after the host dwell
anchor. Maximum complete sample costs were 1.001910 and 2.472688 seconds,
including diagnostic and keyboard commands plus snapshot recording. The dwell
is an experiment bound, not an AX timeout, OS guarantee or product policy.
The separate ten-minute arm guard was checked at driver boundaries; it could
not interrupt an entered native call. Both arms completed within it.

Host receipt/monotonic times and guest native timestamps are retained separately.
Their absolute offsets are not used to infer an OS latency or causal ordering.

## Two observation streams

The in-app diagnostic runs the retained `AXFocusedWindow` read on the main
thread. Both candidates produced only these fresh diagnostic classifications:

- false / `apiDisabled` / false while denied;
- true / success / true after restoration.

The repaired worker instead performs a serial, off-main remote `AXRole` read.
Its raw rows distinguish an actual call from a skipped one and carry target and
calling PID, attribute, trust samples, native error/value and revision. Its only
measured classifications were true / success / true / usable, or false before /
no read / denied. A main-thread diagnostic cannot substitute for this worker's
actual return. The console's `retainedWindowDisagreement` field searches the
retained ring; the offline analysis deduplicates raw sequence identities and
does not use that console field as qualification.

The [rejected analysis](custom-permission-entry-control-evidence/rejected/entry-analysis.json)
and [repaired analysis](custom-permission-entry-control-evidence/repaired/entry-analysis.json)
retain exact counts and all source states. Each aggregate references one immutable
compressed file per full snapshot, with a digest and byte count. It does not
embed previous snapshots repeatedly.

## Selected observation and recovery contract

Keep the existing candidate contract pending actual native qualification:

- Trust and usable native access are separate facts. False trust denies without
  inventing an AX result. An actual `apiDisabled` return or false trust after a
  read denies; missing/self targets and unrecognized results cannot grant access.
- An entered native read occupies its worker through actual return and delivery.
  Loss fences older revisions, including repeated loss during suspension. Stop
  refuses future work and late success without forgetting the entered call.
- A usable result must belong to the current revision. Capture resumes only
  after the tap services the canonical cleanup request and modal cleanup
  acknowledges completion, followed by actual tap-enable readback.
- Native denial must revoke source, queued preparation and future admission at
  their existing memory arbitration. Recovery grants no old row or held
  readiness closure; later source authority needs fresh explicit acquisition
  and selection.

These are the [existing transaction requirements](../specs/vscode-native-editor-transaction.md),
not newly qualified behavior. The
[accepted live-transition input boundary](../adr/live-permission-changes-may-lose-input.md)
is unchanged: settled granted, denied and restored input must arrive without
loss or duplication. This experiment did not repeat the settled input or
painted-image cohort because the required native condition never appeared.

## Original acceptance reconciliation

| Original obligation | What this comparison establishes | Remaining obligation |
| --- | --- | --- |
| k181 concrete entry and rejected control | One complete matched comparison; neither candidate reproduces | The approved setup-history experiment, with the original native criterion retained |
| k179/k176 actual repaired true/true/`apiDisabled` | Strict oracle correctly refuses the available rows | Actual remote worker return under the required condition; qualify or revise the trial attribute |
| Worker occupancy, revision, cleanup and tap enable | Contiguous real witness with three recoveries; existing deterministic controls pass | Bind these properties to the missing native condition |
| Stale/stopped/unknown/missing/self refusal | Eight unchanged candidate check suites pass | Preserve those checks and all native refusal requirements in any qualified candidate |
| Coupled source revocation and fresh explicit listing | Ready/read/publication false-trust sequence reaches every required predicate | Complete the original authority criteria under the qualified native condition |
| Same-process input and painted image selection | App and Code process starts remain unchanged; no target-condition cohort exists | Settled granted/denied/restored physical input plus fresh painted image selection and trusted keyboard effect in those processes |
| k177 and k170 | No final candidate is handed onward | k177 retains the complete authority/correction rollup; k170 retains independent return/retention work |

k183 and the original ancestors remain live. The completed comparison is k184;
k185 owns the approved history experiment and every remaining original criterion.
No original acceptance condition has been waived.

## Provenance and checks

The retained compiled hashes are:

- rejected: `a813743c621a8485b1151e4e9836b117c019810a554100c5c40cf51b08adb615`;
- repaired: `02de70cc65c0b4c3bbd702b99cafd1030adb7de6f659c2eb62bdf3e8cc620754`.

Both original build receipts' 2,442 source/dependency inputs still matched when
checked. The copied candidate sources, drivers, helpers, oracles, manifests,
fixtures, runtime sys/profile copies, original build inputs and compiled binary
were hashed before and after each arm. Neither set changed. The rejected copy
also retains an unused reviewed source variant, explaining its one extra host
input; copied exploratory files are not all compiled candidate inputs. The
subject replacement maps and original build receipts identify the active code.

The compiled/deployed comparisons match 22,722,752 rejected prefix bytes and
22,793,840 repaired prefix bytes after excluding the trailing code signature and
zeroing only `LC_CODE_SIGNATURE.datasize` and `__LINKEDIT.filesize`. The deployed
hashes occur in the guest inventories. The only cross-arm differences among the
3,264 guest input paths are the candidate executable and its bundle fingerprint.
All 93 retained runtime sys files and both static profile files match each
guest's inventory.

| Guest | Code PID / start UTC | Modaliser PID / start UTC |
| --- | --- | --- |
| `custom-permission-k183-rejected` | 760 / 06:44:30 | 925 / 06:47:10 |
| `custom-permission-k183-repaired` | 724 / 06:52:07 | 953 / 06:55:31 |

All starts are on 2026-09-15. PID, start and command lines match before and after
measurement and restoration. Each cleanup restored the actual Accessibility
toggle, released gates, performed departure and observed the real source drain.
Both owned guests were then stopped, with retained receipts.

Setup-only failures remain in each arm's `setup-exclusions.json` and action log:
the rejected semantic Settings press failed, its first terminal marker preceded
probe startup, and one collection invocation produced no files; the repaired
image menu needed a second click and its synchronous archive command timed out.
The completed UUID-based archive collection had a separately downloaded done
marker. The rejected initial full profile archive is retained separately from
the two static configuration inputs used in both measurements. None of these
setup events is relabeled as native measurement evidence.

The recorder's 55-snapshot round trip and four rejecting controls passed before
measurement, as did the copied repaired candidate's eight check suites. The
driver's satisfied/error/timeout archive checks and fast/slow/deadline-crossing
sampling checks passed. Its one adversarial review and every disposition are
retained in [review.json](custom-permission-entry-control-evidence/review.json).
The final offline checker was written after both frozen intervals closed; it
reads their evidence and the unchanged strict native oracle, and cannot supply
the missing condition.

Run the retained evidence check without a guest:

```sh
node docs/research/custom-permission-entry-control-evidence/check.mjs
```

While the original local build inputs and temporary binaries still exist, also
check every frozen host file against its recorded digest:

```sh
node docs/research/custom-permission-entry-control-evidence/check.mjs --current-inputs
```

The native oracle remains strict. A zero exit from this evidence checker means
the reported non-qualification is internally consistent, not that acceptance
passed. Temporary binary deletion later does not erase the retained identity
receipts; the default check remains usable.

## Approved investigation: prior candidate history

**The human chose to retain the original native criterion and pursue the
documented setup-history experiment.** Verify the history inputs and common
procedure before the new guest measurements. Acceptance scope is unchanged:
false-trust-only results do not qualify true-trust/native-access behavior.

The [k171 report](custom-native-permission-observations.md#inherited-failure-and-attempted-repair)
and its [action log](custom-permission-authority-evidence/actions.jsonl) record
an inherited-candidate permission cohort, subsequent binary replacements and
signing, permission toggles and several setup relaunches before the final
preflight. The clean candidates here have none of that prior-candidate history.
The action log also reuses the same temporary executable pathname across
replacements; a pathname alone cannot identify each intermediate binary.

The approved experiment varies that prior execution history:

| Arm | Setup history | Frozen measurement |
| --- | --- | --- |
| Procedure control | Run the final rejected candidate through the selected preliminary cohort, then reinstall/re-sign it | Final rejected bytes; the same entry sequence and finite dwell |
| Prior-candidate history | Run the identified inherited candidate through that same cohort, then install/re-sign the final rejected candidate | The same final rejected bytes, sequence and dwell |

First bind the inherited and final bytes to their retained build receipts and
write the precise common toggle/replacement/relaunch schedule. Do not claim to
replay unidentified intermediate builds. All replacement, signing and relaunches
belong before the unchanged-process measurement; they are not a recovery remedy.
Keep the rest of the environment, helper, profile and sampling fixed.

This differs from repeating either clean arm: it tests whether the selected
prior-candidate history adds a reproduction beyond the same procedure using
only the final candidate. A history-only reproduction distinguishes those
observed traces. If both reproduce, the procedure control demonstrates entry
without inherited-candidate execution. If neither reproduces, the selected
history has not reproduced entry within the declared bound. None of those
outcomes, alone, identifies an internal macOS mechanism.

The approved cap is one such two-arm comparison, with at most one conditional
repaired arm if the rejected condition is actually observed. A repaired arm must
still meet every original native, worker, cleanup, authority, input and image
criterion. Failure to identify adequate inputs, or another absent condition,
returns to an explicit scope decision. The authorization covers this bounded
experiment, not an acceptance-scope change or a series of equivalent runs.
The follow-up uses separate copied subjects; no follow-up guest was created
during the completed comparison.
