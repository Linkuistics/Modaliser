# Native permission verdict runtime evidence

## Decision

**Native qualification remains false.** The unchanged k178 instrument now has
a native trace linking an actual usable AXRole return to worker admission,
the current loss revision, canonical cleanup and tap enable. This recovery
followed false-trust denial: all 24 denied worker observations skipped the AX
read. The required repaired-candidate true-trust/apiDisabled condition was
absent, and both frozen qualification checks reject the cohort.

Retain the instrument and AXRole as an experimental candidate. No observation
attribute or production recovery contract earns adoption here. The existing
[transaction spec](../specs/vscode-native-editor-transaction.md) and
[live-transition loss boundary](../adr/live-permission-changes-may-lose-input.md)
remain unchanged.

This report completes the bounded evidence slice
`custom-native-permission-verdict-cohort-k180`. The original k179/k176 criteria
remain live through `custom-native-permission-disagreement-entry-k181`. That
design must investigate the acquisition/publication/permission entry used by
the [k171 disagreement](custom-native-permission-observations.md), then qualify
or revise the repaired candidate on actual native evidence. Another passing
false-trust cohort cannot satisfy that missing condition.

## What the native witness establishes

The [cohort archive](custom-permission-verdict-runtime-evidence/final-cohort.json.gz)
contains six keyboard snapshots, each joined to its exact in-app journal
publication. The [frozen wrapper](custom-permission-verdict-runtime-evidence/witness-check.mjs)
begins after completed observation sequence 7845 in the granted interval.
The union retains **865 consecutive rows, sequences 7846–8710**, covering
167 native observations. The initial snapshot retains a granted prefix from
before the host measurement freeze; the measured loss and recovery follow it.
This is not a claim that every retained row was generated inside the freeze.

The unchanged [k178 oracle](custom-permission-verdict-runtime-evidence/witness-oracle.mjs)
validates all per-row ownership, classification, revision and recovery guards,
then fails its required disagreement assertion. Its
[saved failure](custom-permission-verdict-runtime-evidence/final-witness-check.json)
is preserved. The relevant recovery chain is:

| Sequence | Native event | Bound fact |
| --- | --- | --- |
| 8463 | Tap cleanup taken | Loss revision 2; off main |
| 8465 | Cleanup finished | Revision 2; on main |
| 8609 | Observation started | Observation 1717; revision 50 |
| 8610 | Native verdict | Remote AXRole success, role AXApplication, true/true trust, usable |
| 8611 | Worker result | Same observation/revision; usable; worker not stopped |
| 8612 | Usable admission | Accepted; current revision 50 |
| 8613 | Observation finished | Same occupied observation released after return |
| 8614 | Resume admitted | Observation 1717/revision 50; cleaned; no pending cleanup request |
| 8615 | Tap enabled | Same observation/revision; actual enable result true |

The AX caller is Modaliser PID **916**, targeting Code PID **784**. The returned
role is untruncated; value and string type identifiers both equal `"7"`.
Repeated losses while suspended share canonical cleanup from revision 2;
recovery uses current revision 50. The native return at guest time
1789449628.727628 precedes resume at 1789449628.977308 and tap enable at
1789449628.977370. These are observations, not product latency bounds.

Every denied worker row has `trustedBefore: false`, `readPerformed: false`,
`trustedAfter: null` and `axError: null`. Separate diagnostic AX samples did
return apiDisabled, but both their fresh trust reads were false. Neither kind
of row witnesses the required actual read with true trust on both sides.

## Source authority and settled input

The [physical cohort](custom-permission-verdict-runtime-evidence/final-cohort.json.gz)
runs q, Down, x and Up in each settled phase. Real background Accessibility
off/on actions retain Code as the foreground target. The
[cohort checker](custom-permission-verdict-runtime-evidence/cohort-check.mjs)
reaches its mandatory native-disagreement assertion after verifying these
input, source and cleanup checks:

| Phase | Diagnostic trust before / after | Diagnostic AX result | Source ready | Tap callbacks | Terminal input |
| --- | --- | --- | --- | --- | --- |
| Granted | true / true | success | true | 8 | q, Down, x, Up |
| Denied | false / false | apiDisabled | false | 0 | q, Down, x, Up |
| Restored | true / true | success | false | 8 | q, Down, x, Up |

Each phase produced exactly `q\x1b[Bx\x1b[A` and one trusted DOM down/up pair
per physical key in the same terminal element and terminal token. The two
permission-transition gaps contain no physical input, terminal delivery or
delayed replay. This does not measure input issued during those gaps.

Denial clears readiness, binding intent and pending peer. Restoration leaves
them cleared; no automatic binding, new admission or selected native operation
appears between loss and the explicit retry. The
[failure log](custom-permission-verdict-runtime-evidence/cohort-qualification-failure.log)
records the remaining required true-trust/apiDisabled assertion. The later
worker/revision witness supplies recovery detail absent from this older checker.

## Painted image retry

The [accepted painted trial](custom-permission-verdict-runtime-evidence/painted-retry.json)
starts from the terminal, explicitly lists the source with F6, selects `h`, then
sends Space. Direct inspection of the
[retained screenshot](custom-permission-verdict-runtime-evidence/painted-retry-overlay.png)
shows the EDITORS panel with `h → focus.svg` and `j → alpha.txt`; the
[visual receipt](custom-permission-verdict-runtime-evidence/painted-overlay-review.json)
binds that observation to the screenshot hash.

The live image group has reference 1, column 1, slot 0, with native container
`685f8371-12d0-441d-981e-94a8e83033b6`. One native mapping, claim and return
select it. The same image document receives one trusted unmodified Space
down/up pair and scrolls **0 → 441**, with zoom remaining `"1"`. The terminal
receives neither selection nor Space. Retained transaction count is zero and
feedback is null at the checked return boundary.

The earlier [trial](custom-permission-verdict-runtime-evidence/final-retry.json)
is retained and rejected: its image started at scroll **812**, so the unchanged
discriminating-image checker fails. Ordinary Command-Up reset the image to
the top before the later trial; the
[reset snapshot](custom-permission-verdict-runtime-evidence/image-top-reset-state.json.gz)
records scroll 0 and unchanged zoom. No body click, permission grant or restart
was used for this retry. The image was already the active editor after the
earlier attempt, with focus freshly moved from the terminal. This is one
selected-image trial; hidden/recreated layout acceptance remains elsewhere.

## Identity and immutable measurement

The owned guest was **custom-permission-k179**, macOS 26.5 (25F71), arm64.
Accessibility setup and Screen Recording's setup Quit & Reopen finished before
measurement. No independent Input Monitoring consent was requested. The host
GUI was not driven.

The [before](custom-permission-verdict-runtime-evidence/measurement-before.json)
and [after](custom-permission-verdict-runtime-evidence/measurement-after.json)
host freezes match **2,617 input hashes**, from **2026-09-15T05:20:11.240Z**
through **05:24:06.626Z**. They include candidate sources, drivers/oracles,
fixtures, build/dependency manifests, actual runtime sys/profile copies and
setup exclusions. The physical cohort ran from 05:20:11.314Z to 05:20:34.511Z;
the painted retry ran from 05:22:33.254Z to 05:22:41.412Z.

The [guest inventory before](custom-permission-verdict-runtime-evidence/final-before-identity.txt)
and [after](custom-permission-verdict-runtime-evidence/final-after-identity.txt)
match **3,264 files** across applications, extensions, helper, config, fixtures
and runtime inputs. All **93 sys files plus two profile files** retained locally
match their guest paths. Both application start identities remain unchanged:

| Application | PID | Guest start time | Command identity |
| --- | --- | --- | --- |
| Modaliser | 916 | 2026-09-15 05:13:13 | /Applications/Modaliser.app/Contents/MacOS/Modaliser |
| Code | 784 | 2026-09-15 05:08:34 | Code with /tmp/k141-profile, /tmp/k141-extensions and /tmp/k141-one |

Full commands are in the [process records](custom-permission-verdict-runtime-evidence/processes-final-before.txt).
The [binary comparison](custom-permission-verdict-runtime-evidence/candidate-binary-identity.json)
matches **22,793,840 prefix bytes**, normalizing only LC_CODE_SIGNATURE.datasize
and __LINKEDIT.filesize and excluding the trailing ad hoc signature:

| Bytes | SHA-256 |
| --- | --- |
| Compiled k178 candidate | 02de70cc65c0b4c3bbd702b99cafd1030adb7de6f659c2eb62bdf3e8cc620754 |
| Deployed executable | 4b2eef79d648793a17d414a25e53f6a4e5bcc654acb14cc07ebfcf51f6a9afd8 |
| Normalized prefix | b70c3b5de58741381d18a9cdc5454a5823339f6a3cdb6150171bea2e14219ef1 |

The k178 candidate is reused without native source changes. Its original
verification revalidates **2,515 inputs and nine command receipts**.
An additional [82-path preservation manifest](custom-permission-verdict-runtime-evidence/predecessor-inputs.json)
checks the copied k175/k178 source and checker inputs. The guest
[stop receipt](custom-permission-verdict-runtime-evidence/vm-stop.json) succeeds;
the subsequent [VM listing](custom-permission-verdict-runtime-evidence/vm-list-after-stop.json)
contains no owned clone.

## Reproduction and limits

From the repository root:

```sh
node docs/research/custom-native-permission-verdict-runtime-check.mjs
```

The [post-measurement verifier](custom-native-permission-verdict-runtime-check.mjs)
restores archived raw results when absent, validates hashes and input/process
identity, revalidates k178, reruns the unchanged cohort and witness oracles,
and recomputes the image proof. Exit zero means **evidenceConsistent: true,
nativeQualification: false**. Both strict qualification failures are required.
The [retained validation](custom-permission-verdict-runtime-evidence/runtime-validation.json)
records that result. Raw and compressed hashes are in the
[archive manifest](custom-permission-verdict-runtime-evidence/result-archives.json);
result files are bound by the
[integrity manifest](custom-permission-verdict-runtime-evidence/result-integrity.json).
This command requires the recorded host dependency checkout, compiled candidate,
downloaded deployed binary and helper at their recorded paths. If those temporary
binaries are gone, preserve the receipts and rebuild a separate subject.

Eight copied deterministic checks passed before measurement: native read
classification, worker/gate, tap cleanup, Escape, replay, arbitration, trace and
review counter-controls. Their receipts are retained. The post-measurement
check additionally rejects a missing witness row, a self target, a wrong tap
revision, untrusted Space and the retained nonzero image baseline.
One [bounded source/evidence review](custom-permission-verdict-runtime-evidence/runtime-review.json)
found no substantive defect in the wrapper or joins. Final inventory validation
is separate from that review.

The following boundaries still apply:

- The witness covers one worker lifetime and complete retained sequences. It
  records returned native facts and gate decisions; it adds no permission
  authority. The [instrument report](custom-native-permission-verdict-instrument.md)
  retains the queued-worker/native-entry and resume/OS-enable ordering limits.
- Cleanup acknowledgement proves the recorded canonical callback returned.
  It does not claim every queued Scheme action or held native worker has drained.
  No new held-source-return, stale-publication, menu-tracking or stopped-worker
  native cohort ran here; deterministic controls are not substitutes.
- Setup's semantic presses failed with HTTP 400 and were replaced with actions
  grounded in visible guest controls. Initial fixture preparation and launcher
  timeouts are excluded. The environment receipt has complete version output
  but an unobserved process exit. Launcher timeouts never establish native call
  completion. See the [exclusions](custom-permission-verdict-runtime-evidence/setup-exclusions.json)
  and [action archive](custom-permission-verdict-runtime-evidence/actions.jsonl.gz).
- Frozen copied metadata retains predecessor wording, including the subject's
  instrument-only helper description, the helper manifest's k174 scope and
  prospective setup/prepare scripts. The actual k179 helper actions, VM, frozen
  inputs and process receipts above define this cohort. Do not rerun inherited
  preparation scripts in the frozen directory.
- k181 retains every original k179/k176 native condition. k177 retains the
  complete k174/k172/k169 authority/correction rollup; k170 and outer retention,
  production, product-limit and delivery owners remain live. No parent closes
  from this evidence slice.
