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
