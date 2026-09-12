# custom-native-peer-retirement-k69

**Integrates:** custom-native-peer-retirement-k68

## Goal
Triage the review's findings on the peer-process binding and terminal
reclamation design and apply the real ones to the candidate transaction spec,
its lifecycle abstraction, the parent spec, the glossary, the research note's
stated limits and the live runtime-experiment leaf, before
custom-native-storage-recovery-k67 consumes the contract.

## Context
Read the findings from the review leaf's own commit; they are anchored to
`docs/specs/vscode-native-editor-transaction.md` at `493a11c6`, which no later
change has touched. The producer's decisions are in
custom-native-peer-retirement-k66 and the k65 brief. The review ran nothing
and spent no reviewer; this leaf may spend one narrow reviewer on a
non-mechanical change.

## Done when
- Each finding is classified and the accepted ones are applied in place: the
  spec's phase and receiver tables and validation seams, the parent spec's and
  glossary's cross-references, the research note's limits, and the body of
  whichever live leaf is to own the deferred actual-companion binding and
  surviving-window host-reload check. Where a change alters an ownership rule
  the lifecycle abstraction claims to cover, update the abstraction and rerun
  its verifier; where it does not, name the separate verification relied on.
- Rejected findings are recorded with the reason in this leaf's running log,
  not silently dropped.
- The k67, k62, k63 and k57 boundaries are preserved: no storage-recovery
  design, runtime bridge, native focus effect, shipping wire method,
  implementation planning or custom-editor waiver is introduced here.
  Substantial redesign is externalised as a new producer review chain beside
  this leaf rather than absorbed.

## Notes
The two medium findings concern the unspecified identity-opening phase
machine and the unowned deferral of the actual extension-host check; resolve
or explicitly accept them before k67 reads the contract as settled. Peer
retirement still certifies neither native-effect completion nor physical
command drain.
