# custom-native-storage-join-k89

**Integrates:** custom-native-storage-join-k88

## Goal
Triage the review's findings on the native SQLite connection-join contract
and apply the real ones to the storage spec's join/seal paragraphs, the join
research note, the glossary and, where a control changes, the probe, test
module, verifier and retained report, before custom-native-storage-format-k86
and custom-native-storage-publication-k87 read the join contract.

## Context
Read the findings from the review leaf's own commit; they are anchored to
`docs/research/rejected-native-editor-storage.md`,
`docs/research/custom-native-storage-join.md`, `CONTEXT.md` and
`docs/research/custom-native-storage-join-evidence/*` at `32419a33`, which
no later change has touched. The producer's decisions are in
custom-native-storage-join-k85 and the k82 brief; the prior chain is k80–k84.
The review ran nothing and spent no reviewer; this leaf may spend one narrow
reviewer on a non-mechanical change. Several findings rest on SQLite's own
close, os and unix-VFS source as read from the public mirror; the measured
library is Apple's build, so confirm any source fact you act on against the
close contract page rather than treating the mirror as the deployed bytes.

## Done when
- Each finding is classified and the accepted ones are applied in place: the
  storage spec's join paragraphs and lock-check paragraph; the join note's
  contract, results table and boundary; the glossary where a term is
  introduced; and the probe, test module and verifier only where a control is
  added or a label moves, with the join verifier rerun and the retained
  report refreshed only then. The unchanged storage instrument is not rerun
  unless one of its files changes.
- Rejected findings are recorded with the reason in this leaf's running log,
  not silently dropped.
- The k86, k87, k83, k62, k63 and k57 boundaries are preserved: no format
  contract, enrollment mechanism, registration, runtime lease, callback
  fence, epoch transition, native completion disposition, implementation
  planning or custom-editor waiver is introduced here. Substantial redesign
  is externalised as a new producer review chain beside this leaf rather
  than absorbed.

## Notes
The most severe findings concern what an ordinary close can and cannot
report on the deployed API, and the recorded reason for preferring it over
the alternative; settle both before k87 designs exclusion on top of "join".
No storage architecture is adopted and no implementation plan is earned.

## Decisions (running log)

- Read k88's findings from review commit `bc82f233`, against producer
  `32419a33`; the starting jj working copy is empty. Adopt Verify tier, but
  graph startup refuses an incompatible active generation: no project,
  generation or coverage is available. Use bounded direct reads of the named
  artifacts; do not stop other sessions. No repository-wide claim follows.
- Finding 1: unclear contract plus a visible API limitation. The public close
  contract confirms retained-resource BUSY and deferred destruction. Treat BUSY
  after complete cleanup as a defensive premise-violation route. Close success
  is SQLite-level destruction evidence, not an independent OS-descriptor success
  report. Upstream 3.51.0 os.c discards xClose's result; unix source facts must
  remain attributed to upstream, not asserted as inspected Apple bytes. Accept
  that unreported destructor errors cannot drive a close-result recovery branch;
  do not invent a runtime log-consumption interface in this integration.
- Finding 2: unclear rationale. Keep ordinary close for its explicit successful
  destruction checkpoint and visible retained-resource refusal. Both APIs destroy
  resource-free connections; ordinary BUSY leaves a fully live connection needing
  another close, while v2 makes an unusable zombie with deferred cleanup. Reject
  the claim that only v2 adds lifetime accounting. Zombie SQL refusal remains
  documented API behavior, not measured behavior or the chosen runtime fence.
- Findings 3 and 4: real reporting/terminology gaps. State explicitly that v2 OK
  can retain RESERVED/EXCLUSIVE and block sealing until cleanup; define Join in
  the transaction glossary independently of close, seal and process-exit success.
- Finding 5: unclear contract. Preserve the known native result while join is
  pending; comparison can check consistency but cannot overwrite that result.
  A mismatch requires repair and is compatible with an unjoined writer or damaged
  state; it does not uniquely diagnose a writer. Preserve sticky cancellation,
  pending ownership and the mandatory seal without inventing k83's user steps.
- Finding 6: real instrument gap. Move the late-write label to the independent
  database read and add two assertion-specific mutations. Use rollback to release
  RESERVED while preserving the expected old image: the suggested COMMIT would
  instead fail the earlier read-image assertion and cannot witness reserved-seal.
  Keep unmutated labels distinguished from the six mutation-witnessed assertions.
- Finding 7: unclear evidence boundary. State the production requirement to
  attempt all cleanup and retain every error separately from resource lifetime;
  any reported cleanup error blocks joined-result publication. The one-resource
  probe does not establish error accumulation and is not a production destructor.
- Finding 8: real reporting gap. Name Python-linked 3.53.4 versus native 3.51.0
  in both notes; describe k85's unchanged-storage rerun as attested. Do not rerun
  or modify that instrument. No storage architecture is adopted, so the ADR set
  needs no new record; k86/k87/k83/k62/k63/k57 retain their existing boundaries.
- Verification: the native join verifier passes 30 named cases and six
  assertion-specific mutation controls. A second completed run matches every
  report section and the complete report bytes; all original testcase entries
  and native observations match the preceding retained report. SHA-256 checks
  match the before/after maps for probe.c, test_join.py, verify_join.py and
  pyrightconfig.json. The probe and configuration themselves are unchanged.
- Ruff formatting and E/F/I checks pass. Pyright initially was absent from PATH;
  isolated `uv tool run pyright` then lacked pytest's environment. Selecting the
  actual test interpreter with `--pythonpath` resolves that environment mismatch:
  strict checking reports zero errors and warnings. No source workaround was
  introduced. Local document links and whitespace checks pass; every file in
  the unchanged storage evidence directory matches its preceding committed bytes.
- No in-session reviewer was needed: these are bounded contract/report repairs
  and witnessed instrument controls, with no new exclusion architecture. k82
  still has live k86 and k87 children, so retiring this leaf closes no ancestor.
  The existing whole-enrollment review obligation remains with k87 before k83.
