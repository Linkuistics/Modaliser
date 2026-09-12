# custom-native-opening-retirement-k72

**Integrates:** custom-native-opening-retirement-k71

## Goal
Triage the review's findings on the opening retirement contract and apply the
real ones to the candidate transaction spec, its opening abstraction, test
module, verifier and README, the glossary and the affected consumer bodies,
before custom-native-storage-recovery-k67 consumes the contract.

## Context
Read the findings from the review leaf's own commit; they are anchored to
`docs/specs/vscode-native-editor-transaction.md` and `docs/specs/models/*` at
`ffe9c912`, which no later change has touched. The producer's decisions are in
custom-native-opening-retirement-k70 and the k65 brief. The review ran nothing
and spent no reviewer; this leaf may spend one narrow reviewer on a
non-mechanical change.

## Done when
- Each finding is classified and the accepted ones are applied in place: the
  spec's disposition, recovery and receiver tables and storage requirements,
  the parent spec's and glossary's cross-references, and the bodies of the
  consumer leaves that own any newly assigned obligation. Where a change alters
  an ownership rule the opening abstraction claims to cover, update the
  abstraction, its mutation controls and README, and rerun its verifier; where
  it does not, name the separate seam relied on.
- Rejected findings are recorded with the reason in this leaf's running log,
  not silently dropped.
- The k67, k62, k63 and k57 boundaries are preserved: no storage-recovery
  design, runtime bridge, native focus effect, shipping wire method,
  implementation planning or custom-editor waiver is introduced here.
  Substantial redesign is externalised as a new producer review chain beside
  this leaf rather than absorbed.

## Notes
The two medium findings concern a receipt the companion may be unable to
discharge after Full-tuple crash recovery of a never-attached opening, and the
durable indistinguishability of a same-peer waiter's record from the active
reservation after a crash; resolve or explicitly accept both before k67 reads
the storage phase vocabulary as settled. Local retirement still certifies
neither native-effect completion nor physical command drain.
