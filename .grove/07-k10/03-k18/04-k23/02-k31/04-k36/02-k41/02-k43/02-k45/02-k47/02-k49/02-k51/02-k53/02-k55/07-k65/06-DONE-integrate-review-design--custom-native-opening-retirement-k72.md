# custom-native-opening-retirement-k72

**Integrates:** custom-native-opening-retirement-k71

## Goal
Triage the review's findings on the opening retirement contract and apply the
real ones to the candidate transaction spec, its opening abstraction, test
module, verifier and README, the glossary and the affected consumer bodies,
before custom-native-storage-recovery-k67 consumes the contract.

## Context
Read the findings from the review leaf's own commit; they are anchored to
`docs/research/rejected-native-editor-transaction.md` and `docs/specs/models/*` at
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

## Decisions (running log)

- Read the findings from review commit 00779a49 (custom-native-opening-retirement-k71)
  and verified them against the candidate tables and the exact opening model,
  tests and mutation verifier. The initial jj change is empty. Graph startup
  fails on an incompatible active generation; no project, generation or coverage
  is established. Bounded source reads supply model evidence without stopping
  another session.
- Findings 1 and 2 are real issues: no receiver disposition covers first recovery
  after unattached retirement, and two Full same-peer records have no durable
  admission distinction. Finding 1's reference to deletion is incomplete:
  receipt-accepted also permits deletion, but the missing receiver case still
  provides no such acknowledgement. The model also permits live Full no-send
  receipt retirement contrary to the table. Repair requires a composed admission,
  retention and recovery design, not an isolated table row. Externalise a new
  producer with required design review before k67; retain these as unresolved
  prerequisites, never accepted permanent refusal.
- Finding 3 is a real trade-off left unstated. A durable attachment commitment
  costs a write and narrows uncertainty, but cannot eliminate the commit-to-send
  crash window or by itself discharge its receipt. Record it as an open
  alternative for the new producer alongside durable admission/promotion.
- Findings 4, 5 and 7 are contracts stated unclearly in the evidence description.
  Scope pendingOpeningOwnsAdmission to the one-admitted-opening slice in the
  README; it is not a waiter invariant. Distinguish mutation-discriminating
  checks from guard illustrations and immutable-key assumptions. List peer-first
  close/expiry/refusal and failed sends as excluded. No ownership rule or
  executable model changes are needed for these evidence corrections.
- Finding 6 is a contract stated unclearly: a valid Partial record requires
  established durable tuple-before-attachment ordering. State same-boot scope
  and refuse cross-boot inference unless storage proves power-loss ordering;
  assign that explicit proof to k67. This clarifies the existing valid-storage
  assumption, not a new abstract transition.
- Finding 8 is an evidence-reporting issue. Existing witnesses do not attribute
  retirement to live versus successor execution. The inference that there is
  at most one live retirement does not follow from the accepted-local witness,
  which measures acceptance, not retiring actor. Retain the actual counts with
  this limitation and the ubiquitous refusal-padding warning; no new sampling
  claim or actor attribution is made.
- Findings 9 and 10 are real documentation issues. Replace task/process pointers
  in the candidate spec with durable seam names, retain ownership mappings in
  Grove, and include local retirement in the adoption ADR checklist. The
  unadopted candidate changes no shipped decision, so no ADR is added or changed.
- Inserted custom-native-admission-recovery-k73 immediately before k67, with
  mandatory same-stem producer review before consumption. Its charter covers
  receipt discharge, durable promotion/attachment commitment, two-record crash
  recovery, the live model disposition and composed discriminating evidence.
  k65 and k67/k57 now carry that dependency and their separate concrete checks.
  No in-session reviewer is needed for the documentation-only repairs; the new
  ownership design receives its own scheduled review.
- Verification: inspected the complete documentation/tree diff; recomputed all
  three opening-report subject SHA-256 identities with mutated-byte negative
  controls. They match the retained report. Its 34 test names and every one of
  12 mutation passed/failed partitions match the source names; witness counts
  support the narrowed README wording. No model/verifier source changed and no
  test, model, build or GUI was run. Candidate-spec task-token enumeration is
  clean with dirty scratch/Grove controls. k73 precedes live k67, so k65 stays
  open and no ancestor closure or ADR promotion is due.
