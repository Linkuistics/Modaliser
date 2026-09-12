# custom-native-storage-commits-k79

**Integrates:** custom-native-storage-commits-k78

## Goal
Triage the review's findings on the intact-store persistence candidate and
apply the real ones to the storage spec, the experimental storage model, its
tests, verifier and retained report, the research note, the transaction and
parent specs, the glossary and the consumer bodies, before
custom-native-storage-repair-k77 consumes the mechanism.

## Context
Read the findings from the review leaf's own commit; they are anchored to
`docs/specs/vscode-native-editor-storage.md` and
`docs/research/custom-native-storage-commit-evidence/*` at `ca8a23b1`, which
no later change has touched. The producer's decisions are in
custom-native-storage-commits-k76 and the k67 brief; the prior chain is
k73–k75. The review ran nothing and spent no reviewer; this leaf may spend one
narrow reviewer on a non-mechanical change.

## Done when
- Each finding is classified and the accepted ones are applied in place: the
  storage spec's boot-scope, failure-table, settings and alternatives text;
  the model, test module and verifier where a rule or control changes, with
  the storage verifier rerun and the retained report refreshed only then; the
  research note's evidence statements; the transaction spec's ownership
  sentences; and the bodies of k77 and k57 where an obligation is newly
  assigned.
- Rejected findings are recorded with the reason in this leaf's running log,
  not silently dropped.
- The k77, k62, k63 and k57 boundaries are preserved: no repair design,
  runtime bridge, native focus effect, shipping wire method, implementation
  planning or custom-editor waiver is introduced here. Substantial redesign is
  externalised as a new producer review chain beside this leaf rather than
  absorbed.

## Notes
The most severe finding concerns whether k77's charter treats the ordinary
boot rollover as routine work or as repair; settle its assignment before k77
reads the storage candidate's boot scope. The remaining findings correct
divergences between the executable model and the spec's failure table and
narrow what the verifier and note claim. Process-crash atomicity still
certifies neither power-loss ordering nor native quiescence.
