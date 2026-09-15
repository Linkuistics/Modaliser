# custom-native-permission-causal-instrument-k203

**Integrates:** custom-native-permission-causal-instrument-k202

## Goal
Triage the findings of custom-native-permission-causal-instrument-k202 against
the completed k201 instrument and apply the real ones, keeping the offline
handoff current. Allocate no guest.

## Context
Read the review's findings from its own commit (by its handle), then
docs/research/custom-permission-row-evidence/repaired/INSTRUMENT.md and
../instrument-result.json. Baseline/ and every k200/k201 receipt root already
frozen remain immutable: any change to the instrumented copy, reader, controls
or handoff is re-run into new receipt roots and a re-frozen result, never edited
in place. The six-file bootstrap set, strict witness, original authority and
lock behaviour and the no-nested-subsystem-lock constraint remain binding.

## Done when
- Each finding is classified (applied, rejected with reason, or deferred) in
  this leaf's running log.
- Applied changes land with their consuming controls; if the reader, fixture or
  instrumented Swift changes, the controls and build are re-run into new
  receipt roots, verify-instrument revalidates, and the k192 handoff names the
  new roots. Synthetic success never sets native qualification.
- k191's original Done when are reconciled against the final artifact before
  this leaf retires; that retirement is what closes k191. k192 and native/final
  owners retain their scope.

## Decisions (running log)

- Read k202 findings from commit b54010dd. Tier 2 graph generation 2026-09-15T12:34:25Z has no matching copied reader symbol and stale/untracked metadata for the runner/verifier; verify the exact copied source directly. No guest or native admission.
- Finding 1: contract stated unclearly. Keep the protocol's complete-worker-interval requirement rather than accepting a partial tail. Add an explicit occupied-tail rejection and controls, document the raw-first/causal-second snapshot race and require k192 to check both streams at a quiescent end within the existing budget. A missing finish/return cannot be trimmed or supplied by cleanup.
- Finding 2: real issue. Add pending-only revocation and actual stopped-worker schedules, disposed/changed-peer and main-thread/clock controls, pin reasons in the producer and compare exact retained error messages on revalidation.
- Finding 3: contract stated unclearly. Document saved-peer equality, non-disposed transition states and delivery-installed capture identity/revision scope.
- Finding 4: real issue. Enumerate generation writes independently of marked blocks and add deliberate extra-writer controls.
- Finding 5: real clarity issue (review calls it noise). Remove unreachable fixture branches while adding an exercised stopped schedule; inherited stale/unknown/self/missing checks remain the existing programs.
- Finding 6: real provenance issue. Preserve the unbound stdout as historical, explicitly excluded evidence; make the adapter-mutation runner consume the same temporary subject as the other controls.
- Finding 7: accepted visible trade-off. Incremental full-target builds reuse valid SwiftPM outputs; document the earlier full compilation and unchanged Swift inputs, retaining a new build receipt.
- Finding 8: real wording issue. Remove proposed from the glossary's materialized denial-delivery record.

- The red controls run failed because the prior reader accepted an occupied tail after a completed disagreement/recovery. The final controls pass all 12 programs, 14 actual-source schedules and 15 evidence mutations; producer assertions pin semantic reasons and the verifier compares exact retained error messages. Generation controls reject added plain, compound and overflow writes.
- Under doubt-driven-development, the targeted failing-then-passing tail control and executable rejection mutations are the stronger instrument for these bounded reader/fixture changes; no additional in-session reviewer is spent. No instrumented Swift or authority/synchronization implementation changed.
- The k203 build passed, restored the full production/dependency map, and checked all six bootstrap hashes against both references. Its executable remains 79797c0cfbca39a99c3385b37f7608e5e308d3178ebd2afd4471effaae2862ba because the compiled Swift inputs are unchanged; it differs from both reference candidates.

- Initial handoff replay exposed that positive results also contain a rejected array. Corrected the verifier to distinguish a rejection string from that positive-result array before final freezing; all positive and negative retained cases now replay successfully. No measured control/build input changed for that verifier-only correction.
- Final verify-instrument passes on 2,789 named input/receipt digests. The external instrument-verification-k203.json binds the result digest and unchanged before/after subjects, six deliberately malformed handoffs, and preservation of every predecessor input except the seven explicitly edited instrument/reader/control/document files. No frozen receipt or compiled Swift file changed.
- Findings 1–6 and 8 are applied as classified above; finding 7 is accepted and documented. All six original k191 conditions are reconciled in its brief, with the reviewed result promoted into k190 and the concrete consuming handoff in k192. k191 closes on this retirement; k190 remains live for k192 and no native/final owner closes.

## Implementation plan

1. Add targeted failing/consuming controls, then repair reader diagnostics, generation inventory and revalidation.
2. Freeze final runner/fixture bytes; run all copied controls and build into new k203 roots, preserving all old receipts and production restoration.
3. Re-freeze and verify the handoff, reconcile original k191 obligations, promote its result to k190/k192, retire and seal this task.
