# custom-native-transaction-contract-k59

**Integrates:** custom-native-transaction-contract-k58

## Goal
Triage the review's findings on the native transaction design and apply the
real ones to `docs/specs/vscode-native-editor-transaction.md`, its ownership
model and the parent window-parts spec, before the overlay experiment consumes
the contract.

## Context
Read the findings from the review leaf's own commit; they are anchored to the
spec at `3f95194`, which no later change has touched. The producer's decisions
are in `custom-native-transaction-contract-k56` and the k55 brief. The review
ran nothing and spent no reviewer; this leaf may spend one narrow reviewer on a
non-mechanical change.

## Done when
- Each finding is classified and the accepted ones are applied in place: spec
  text, phase and recovery rules, and the parent spec's cross-references. Where
  a change alters an ownership rule the model claims to cover, update the
  ownership abstraction and rerun its verifier; where it does not, name the
  separate verification the design relies on instead.
- Rejected findings are recorded with the reason in this leaf's running log,
  not silently dropped.
- The k57 boundary is preserved: no runtime bridge, native focus effect,
  shipping wire method, implementation planning or custom-editor waiver is
  introduced here. Substantial redesign is externalised as a new producer
  review chain beside this leaf rather than absorbed.

## Notes
The two high findings concern lifecycle wedges on Modaliser relaunch and on the
coordinator's release condition; resolve or explicitly accept them before k57
builds the experiment on the contract. Native keyboard delivery remains k57's
to prove in an owned TestAnyware clone.
