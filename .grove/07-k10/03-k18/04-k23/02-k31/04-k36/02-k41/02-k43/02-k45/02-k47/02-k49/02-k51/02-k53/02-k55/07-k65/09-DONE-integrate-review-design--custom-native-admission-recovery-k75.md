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
`docs/research/rejected-native-editor-transaction.md` and `docs/specs/models/*` at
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

## Decisions (running log)

- Read the six findings from review commit `7e6ee1cb` against producer
  `c6aacca8`. Graph startup fails with the active pre-coordination/unverified
  generation diagnostic; no project, generation or coverage is established.
  Use the named spec/model/test/verifier source directly; do not stop other
  sessions to repair the graph. The initial jj working copy is empty.
- Finding 1 is a contract stated unclearly: a live/provisional Waiter or pending
  promotion holds the vacated admission position for its peer. Foreign claims
  refuse locally until promotion or durable waiter retirement; a same-peer
  replacement retires/reclaims the older waiter first. Native retirement still
  releases the former Active's ownership. The single-peer model does not prove
  foreign admission; assign the competing-claim checks explicitly to k67/k57.
- Finding 2 is a real evidence issue: preserve the bounded model's stronger
  request-time fence and disclose it. The spec's begin-time fence, including a
  cancelled opening's Bind completing during join, stays a k57 stream/journal
  check; the snapshot-content mutation does not establish that timing.
- Finding 3 is a real trade-off to make visible: keep deletion-before-Active
  recovery as the chosen fail-fast local sweep order, not a safety necessity.
  Failed waiter deletion blocks Active receipt production in that recovery
  episode even after native completion is known. k67 must provide actionable
  storage repair; this does not accept permanent refusal.
- Finding 4 is a real documentation issue: name Full Active Bind-to-send crash
  recovery's original-peer dependency and inert descriptor retention until a
  later omitting begin or peer end. Preserve the conditional candidate choice
  and carry both costs into its adoption checklist; no new ADR is earned.
- Finding 5 is a real model/evidence issue. Qualify shared-state ACK delivery,
  the fixed legitimate payload, reserve failure and uncovered/masked guards.
  Reject a first focus-success payload for an unattached-retired descriptor
  with a named trace and isolated mutation. Existing payload 1 abstracts
  executor-lost/no-effect outcomes; payload 2 is the focus-success control.
- Finding 6 is a contract stated unclearly: the retired descriptor's closed
  stream permits only a first single-line recovery receipt. Remove the glossary
  snapshot entry's retirement rule; retain it in the normative spec.
- The receiver regression first failed with QNT508 under the original guard,
  then passed under the no-effect-only retained-unattached guard. The unchanged
  legitimate no-effect receiver path remains covered. Full verifier passes:
  46 named traces, 23 typechecked mutations each failing its named target,
  and two 1,000-trace samples with unchanged subjects. Sample witness counts
  remain the same as the previous report; no exhaustive or runtime proof.
- No in-session reviewer is spent: the receiver claim has discriminating
  executable evidence, and foreign-claim/storage concurrency belongs to k67's
  explicitly required reviewed producer and k57's real queue/stream checks. A
  second prose read cannot supply those missing implementation observations.
  No ADR is added or replaced for this still-unproved candidate; the adoption
  checklist retains the recorded costs. Parent-spec summary and k65 brief are
  reconciled with the new admission qualification.
- Final verification confirms the retained report's subject hashes, every prior
  named test and mutation partition, and both sampled witness maps item by item.
  Relative links resolve in the four edited durable documents. All six findings
  have dispositions above; no finding is silently rejected. k67 remains a live
  sibling, so retiring this leaf closes no ancestor and requires no cascade.
