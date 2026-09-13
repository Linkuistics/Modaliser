# custom-native-transaction-contract-k59

**Integrates:** custom-native-transaction-contract-k58

## Goal
Triage the review's findings on the native transaction design and apply the
real ones to `docs/research/rejected-native-editor-transaction.md`, its ownership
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
## Decisions (running log)

- Read the findings from review commit `63c1a629`, anchored to producer
  `3f951940`. The working copy began empty. Graph `list_projects` fails with
  the active-generation incompatibility; no project, generation or coverage is
  established. Use bounded source reads; do not stop another graph session.
- Findings 1 and 2 are real issues: the surviving companion has no executor-loss
  terminal event, and the global coordinator waits for remote `done` even after
  its native invocation has retired. The current candidate is not ready for the
  overlay experiment. Do not silently accept these availability costs or invent
  a process-death receipt here. A new death/quiescence contract and separation
  of native admission from remote draining rethink the owner structure; under
  the integration rule, externalize them as `custom-native-executor-lifecycle-k60`
  before k57, with a producer-owned review step required before consumption.
- Findings 3 and 6 are real issues in that same redesign: existing native controls
  explicitly write `AXManualAccessibility` before inspection, while the dialog
  authorizes only reads; the current socket and AX declarations do not supply
  the proposed runner. k60 must own preparation, its persistence/budget and the
  Scheme/native seam contracts together with cancellation and actual retirement.
  No preparatory write is authorized by the current read-only offer. The spec
  will identify this missing prerequisite rather than smuggling a new effect
  into a phase the ownership model does not cover.
- Finding 4 is a contract stated unclearly. Add the normal phase sequence,
  early settlement and before-offer completion branches, cancellation-before-
  attachment behavior, late-frame ignore precedence and the closed recovery
  reply set. These are wire-state rules outside the ownership abstraction;
  name local-stream sequence checks at the eventual adapter as verification.
- Finding 5 combines an unclear expiry contract and a real latency trade-off.
  Specify cancel-on-companion-expiry and executor retirement on expiry as soon
  as pending work settles, including idle permit wait. Retain the conservative
  equal trial clocks visibly rather than pretending an unmeasured larger number
  guarantees success. State the transport/revalidation margins and the remaining
  executor time required for permit delivery, final validation and confirmation.
  No ownership-release guard changes: fake-clock tests remain separately required.
- Finding 7 is an accepted trade-off: late marker creation avoids status UI for
  failed navigation and spends observation time on rendering. It can refuse a
  slow target; earlier creation is an optimization for measured runtime work.
- Finding 8 is an accepted trade-off with a real encoding-contract omission.
  All offered groups are compared after final public revalidation, so full names
  intentionally make non-target changes refuse too. Keep that stronger snapshot
  rather than silently relaxing it; require UTF-8 size preflight and local
  refusal before an oversized offer escapes. Do not transmit malformed/truncated
  frames. The frame cap means some valid layouts are unsupported in this trial.
- Finding 9 is mostly scope clarification. Document the guard-based cancellation
  invariant and its mutation control, nonrecovering nativeChecks, absent expiry
  and absent dedicated one-offer falsification. Reject subfinding (a)'s claim
  that no trace can permit after observed executor cancellation: after
  `revalidate`, `observeNativeCancel` can precede `revalidationSettled`, whose
  permit expression does not inspect nativeCancelled; `canEffect` still refuses.
  The model has no separate wire delivery event. No model transition or claimed
  ownership rule changes in this integration, and none of the new wire/clock
  prose is credited to its green run. k60 owns the expanded lifecycle checks.
- Finding 10 is a vocabulary omission: add qualified candidate terms to CONTEXT,
  without implying their design is adopted or their identities prove liveness.
- Finding 11 is an adapter-contract omission confirmed in `server.ts`:
  distinguish the legacy/incomplete-frame idle timeout from an accepted dialog
  legitimately waiting on navigation. A transport timeout cannot settle work.
- Existing ADRs remain current: listings/peer addressing and host-installed
  native reach are unchanged, and this unshipped repair adopts no new native
  surface. Reconcile the parent spec's overview, test boundary and final pointer
  to the lifecycle prerequisites. k57 retains the entire runtime matrix after
  k60 and its review route; no runtime work or implementation planning occurs here.
- Verification: Quint 0.32.0 typechecks; all 22 named traces pass, 10,000
  broad and 1,000 steady samples report no invariant violation, and all eight
  deliberate mutations fail their named assertion. Per-witness results match
  the documented run, including zero broad-run setter witnesses and 897 steady
  setter witnesses. The two Quint files and verifier retain identical SHA-256
  digests before/after; this verifies the unchanged abstraction only. Local
  Markdown file targets resolve in all four changed durable documents. Diff
  inspection confirms only documents/tree bookkeeping changed. No in-session
  reviewer was spent; k60 must commission review of its redesigned contract.
- Retirement check: k55 still has live k60 and k57, so no ancestor closes or
  cascade promotion is due. Its brief carries the lifecycle prerequisite upward
  to subsequent children; the overlay boundary remains intact.
