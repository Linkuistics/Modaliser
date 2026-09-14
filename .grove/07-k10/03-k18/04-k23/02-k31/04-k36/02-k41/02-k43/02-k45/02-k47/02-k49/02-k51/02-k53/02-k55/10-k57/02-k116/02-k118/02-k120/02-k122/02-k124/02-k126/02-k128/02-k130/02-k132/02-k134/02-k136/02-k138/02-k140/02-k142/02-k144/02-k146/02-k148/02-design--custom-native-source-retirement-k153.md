# custom-native-source-retirement-k153

## Goal

Establish source owner, callback and native target lifetime through actual return, including cancellation while a binding reply returns.

## Context

Consume custom-native-disposed-cleanup-k152 and its report/evidence. Read and classify all findings in custom-retained-lifetime-evidence/review.md against the current artifact.

## Done when

- Hold source reads and worker return independently. Cancellation/disposal cannot remove subscriptions or admit replacement until actual retirement; stale callbacks cannot revive readiness.
- Decide and test controller ownership when the Scheme library/registration releases with queued native work or parked cleanup. Numeric counters and weak callbacks alone do not prove retention; avoid an unbounded abandoned-owner collection.
- Return a source-bind reply after cancellation. No accessibility-enabling write or new read starts after observing cancellation; state the synchronous claim boundary honestly.
- Preserve k152 cleanup/feedback, immutable subjects, executable controls and a real image regression. Update spec/report and stop a newly owned pinned VM.

## Notes

BindingObservation.find currently enables AXManualAccessibility before checking current. The receive loop checks wanted before next, without rechecking a returned frame. The acquisition closure retains self, while carrier/timer/callback routes are weak. These exact-source findings are not reproduced runtime failures yet. Probe gates are scaffolding, not coverage; preserve earlier evidence. No production planning.
