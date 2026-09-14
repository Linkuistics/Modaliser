# custom-native-disposed-cleanup-k152

## Goal

Make explicit editor-list requests retire disposed image work that parked after disposal, with bounded native feedback while cleanup is unavailable.

## Context

Consume k147 readiness, k137 disposal-retirement and k139 prepared-dispatch. Preserve predecessors. The retained-lifetime review is recorded in docs/research/custom-retained-lifetime-evidence/review.md.

## Done when

- Reproduce the missed cleanup trigger through the actual controller and companion, holding navigation through disposal and the initial failed drain.
- A real editor-list request performs one bounded cleanup attempt even when disposal/readiness refuses admission. Refused-row selection retains its existing retry. Neither action replays effects or queues selection.
- Fixed-text native feedback explains unavailable cleanup and clears on departure. Disposal with no outstanding work clears the origin lease.
- Independently held native return remains retained until its actual return, even if the peer retires first. In these cases, watcher teardown follows the source-worker return record and actual selection-call return; held source reads and owner release remain k153.
- Preserve immutable subjects, executable counterexamples and a real image keyboard regression. Update spec/report; stop the owned VM.

## Notes

The final cleanup/native-return tests and two image keyboard regressions pass. The inherited controller remains an executable counterexample. The offline verifier rejects thirteen evidence mutations, and 3,259 candidate guest inputs (including the 91-file Scheme cache) match before/after. The owned VM is stopped. See docs/research/custom-native-disposed-cleanup.md for earned behavior and limits. k148 remains live through k153 and k154; its complete charter has not been declared satisfied.

The inherited composed test reproduces all four intended failures: a listing schedules no drain, supplies no cleanup feedback, does not retire an already-returned peer operation, and leaves watchers retained. The existing refused-row path then retires it. Disposal precedes transport observation. The candidate adds listing-triggered retirement and keeps one observable origin lease for bounded feedback only while a disposed selection remains retained.

First vertical slice of k148. k153 owns source cancellation and owner release; k154 closes the remaining matrix. Design only; no host GUI/install or production changes.
