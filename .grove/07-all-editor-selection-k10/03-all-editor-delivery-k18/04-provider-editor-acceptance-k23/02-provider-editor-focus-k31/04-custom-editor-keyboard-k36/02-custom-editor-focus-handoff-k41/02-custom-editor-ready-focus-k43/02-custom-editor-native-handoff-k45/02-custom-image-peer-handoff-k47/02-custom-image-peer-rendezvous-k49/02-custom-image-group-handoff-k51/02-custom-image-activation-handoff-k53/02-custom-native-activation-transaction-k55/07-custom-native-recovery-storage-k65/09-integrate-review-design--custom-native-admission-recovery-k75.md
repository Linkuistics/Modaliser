# custom-native-admission-recovery-k75

**Integrates:** custom-native-admission-recovery-k74

## Goal
Triage the review's findings on the durable admission and bounded receiver
contract and apply the real ones to the candidate transaction spec, the
admission/receiver abstraction, its test module, verifier and README, the
glossary and the affected consumer bodies, before
custom-native-storage-recovery-k67 consumes the admission vocabulary.

## Context
Read the findings from the review leaf's own commit; they are anchored to
`docs/specs/vscode-native-editor-transaction.md` and `docs/specs/models/*` at
`c6aacca8`, which no later change has touched. The producer's decisions are in
custom-native-admission-recovery-k73 and the k65 brief; the prior chain is
k70–k72. The review ran nothing and spent no reviewer; this leaf may spend one
narrow reviewer on a non-mechanical change.

## Done when
- Each finding is classified and the accepted ones are applied in place: the
  spec's admission, promotion, recovery and receiver rules and their
  alternatives entry, the README's evidence statements, the glossary's
  cross-references, and the bodies of the consumer leaves that own any newly
  assigned obligation. Where a change alters a rule the admission abstraction
  claims to cover, update the abstraction, its controls and README, and rerun
  its verifier; where it does not, name the separate seam relied on.
- Rejected findings are recorded with the reason in this leaf's running log,
  not silently dropped.
- The k67, k62, k63 and k57 boundaries are preserved: no storage-recovery
  design, runtime bridge, native focus effect, shipping wire method,
  implementation planning or custom-editor waiver is introduced here.
  Substantial redesign is externalised as a new producer review chain beside
  this leaf rather than absorbed.

## Notes
The most severe finding concerns the admission rule at the boundary between
the global Active position and the same-peer Waiter while promotion is
pending; settle or explicitly assign it before k67 reads "vacant Active
position" as a storage invariant. The remaining findings correct what the
README and alternatives claim about the evidence and the chosen design's
costs. Durable admission still certifies neither native-effect completion nor
physical command drain.
