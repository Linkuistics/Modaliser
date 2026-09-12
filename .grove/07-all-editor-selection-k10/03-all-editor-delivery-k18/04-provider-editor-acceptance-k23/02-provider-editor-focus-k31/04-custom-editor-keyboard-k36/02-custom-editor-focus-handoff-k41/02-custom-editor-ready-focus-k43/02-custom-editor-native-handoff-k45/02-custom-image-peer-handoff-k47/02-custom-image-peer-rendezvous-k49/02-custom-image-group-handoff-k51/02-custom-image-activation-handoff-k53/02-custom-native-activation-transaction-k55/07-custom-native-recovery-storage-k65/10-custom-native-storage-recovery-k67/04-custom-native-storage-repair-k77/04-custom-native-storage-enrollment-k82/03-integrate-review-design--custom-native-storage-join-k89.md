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
`docs/specs/vscode-native-editor-storage.md`,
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
