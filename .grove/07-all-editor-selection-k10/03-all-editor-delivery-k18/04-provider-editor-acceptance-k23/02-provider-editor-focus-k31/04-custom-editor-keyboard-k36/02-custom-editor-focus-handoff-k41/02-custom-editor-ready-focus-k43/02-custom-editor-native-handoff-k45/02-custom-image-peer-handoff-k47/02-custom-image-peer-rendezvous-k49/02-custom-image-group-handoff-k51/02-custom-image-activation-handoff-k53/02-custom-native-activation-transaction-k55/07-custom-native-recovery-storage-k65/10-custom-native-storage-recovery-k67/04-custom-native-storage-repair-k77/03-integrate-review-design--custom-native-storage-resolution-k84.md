# custom-native-storage-resolution-k84

**Integrates:** custom-native-storage-resolution-k81

## Goal
Triage the review's findings on the live seal-resolution candidate and apply
the real ones to the storage spec, the experimental storage model, its tests,
verifier and retained report, the research note, the transaction spec and the
consumer bodies, before custom-native-storage-enrollment-k82 consumes the
candidate.

## Context
Read the findings from the review leaf's own commit; they are anchored to
`docs/specs/vscode-native-editor-storage.md`,
`docs/specs/vscode-native-editor-transaction.md` and
`docs/research/custom-native-storage-commit-evidence/*` at `ab194944`, which
no later change has touched. The producer's decisions are in
custom-native-storage-resolution-k80 and the k77 brief; the prior chain is
k76–k79. The review ran nothing and spent no reviewer; this leaf may spend one
narrow reviewer on a non-mechanical change.

## Done when
- Each finding is classified and the accepted ones are applied in place: the
  storage spec's resolution section and transition table; the model, test
  module and verifier where a rule or control changes, with the storage
  verifier rerun and the retained report refreshed only then; the research
  note's evidence statements; the transaction spec where a disposition is
  cross-referenced; and the bodies of k82, k83, k62 or k57 where an
  obligation is newly assigned.
- Rejected findings are recorded with the reason in this leaf's running log,
  not silently dropped.
- The k82, k83, k62, k63 and k57 boundaries are preserved: no enrollment
  mechanism, epoch transition, runtime lease, native completion disposition,
  shipping wire method, implementation planning or custom-editor waiver is
  introduced here. Substantial redesign is externalised as a new producer
  review chain beside this leaf rather than absorbed.

## Notes
The most severe finding concerns what the sticky-cancellation rule leaves
behind for the transitions the resolution section does not name; settle its
assignment before k82 and k83 read the candidate. The remaining findings are
unclear contracts, not rule errors in the seal machine. Process-crash
atomicity still certifies neither power-loss ordering nor native quiescence.
