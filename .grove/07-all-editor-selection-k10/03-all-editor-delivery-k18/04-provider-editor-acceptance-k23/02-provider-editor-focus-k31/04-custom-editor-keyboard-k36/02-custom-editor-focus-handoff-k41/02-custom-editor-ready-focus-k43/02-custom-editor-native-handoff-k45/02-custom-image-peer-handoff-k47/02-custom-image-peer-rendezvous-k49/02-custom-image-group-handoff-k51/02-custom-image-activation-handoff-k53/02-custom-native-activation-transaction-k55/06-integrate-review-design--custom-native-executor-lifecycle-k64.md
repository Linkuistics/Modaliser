# custom-native-executor-lifecycle-k64

**Integrates:** custom-native-executor-lifecycle-k61

## Goal
Triage the review's findings on the executor lifecycle design and apply the
real ones to `docs/specs/vscode-native-editor-transaction.md`, its lifecycle
abstraction, the parent window-parts spec and the glossary, before k62 and k63
build on the contract.

## Context
Read the findings from the review leaf's own commit; they are anchored to the
spec at `10129a7`, which no later change has touched. The producer's decisions
are in `custom-native-executor-lifecycle-k60` and the k55 brief. The review ran
nothing and spent no reviewer; this leaf may spend one narrow reviewer on a
non-mechanical change.

## Done when
- Each finding is classified and the accepted ones are applied in place: spec
  text, admission and recovery rules, the companion-side queue, the seam
  contracts, and the parent spec's and glossary's cross-references. Where a
  change alters an ownership rule the lifecycle abstraction claims to cover,
  update the abstraction and rerun its verifier; where it does not, name the
  separate verification the design relies on instead.
- Rejected findings are recorded with the reason in this leaf's running log,
  not silently dropped.
- The k57 boundary is preserved: no runtime bridge, native focus effect,
  shipping wire method, implementation planning or custom-editor waiver is
  introduced here. Substantial redesign is externalised as a new producer
  review chain beside this leaf rather than absorbed. k62 and k63 keep their
  evidence questions; adjust their bodies only where an accepted finding
  changes what they must establish.

## Notes
The two high findings concern the live path's completion disposition and the
recovery table's drain; resolve or explicitly accept them before k62 and k63
read the contract as settled. Native keyboard delivery remains k57's to prove
in an owned TestAnyware clone.
