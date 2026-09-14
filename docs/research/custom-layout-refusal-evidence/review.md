# Bounded layout-refusal review

One fresh-context reviewer inspected the frozen `layout-trial.mjs`, `run.mjs`,
`capture.mjs` and `guest.mjs`, the completed `duplicate-left-final` and
`duplicate-right-final` records, and the inherited ImageObservation,
ImagePreparation, SwiftCarrier and peer sources. The contract was fresh terminal
input, an actual overlay selection of the saved peer/group/slot/name, explicit
preparation refusal and actual return, with no native focus dispatch or
cancellation/timeout standing in for return. This was a refusal experiment,
not proof of multi-group keyboard delivery or a product latency bound.

The reviewer received Tier 2 graph evidence for project
`Users-antony-Development-Modaliser`, generation `2026-09-14T08:01:48Z`.
All eight supplied code paths had matching metadata and no recorded gaps.
Exact source inspection bounded the graph's noisy cross-experiment call edges.

Two findings were valid and actionable:

1. The live assertion accepted accumulated terminal bytes ending in the trial
   name and arrow, without checking timestamps. Replaying it after replacing
   terminal timestamps with `1` still passed. A failed attempt could therefore
   reuse a name and accept an old suffix. The independent offline verifier checks
   each received marker/arrow byte against the recorded run interval and the
   start sample's runtime clock. It also checks the pinned input action log.
   A stale-timestamp mutation must fail that check.
2. The final live assertion compared the active group and basename, without
   requiring the saved slot and resource. A mutation selecting another slot
   with the same basename and changing `after.parts` to another path passed.
   The offline verifier compares the saved group-local slot, exact token,
   path and label against the final parts and public tab index. Separate wrong
   slot and same-basename resource mutations must fail those checks.

The reviewer independently confirmed that both original completed records
actually have fresh timestamps within their runs, the correct peer and slot 0,
complete refusal and return sequences, retained count 0, and no native dispatch
or cancellation from the start snapshot onward. The assertions were weaker
than those samples, so the original samples remain usable after the stronger
checks. The live instrument and its run inventories remain unchanged.

Reordered/nested records and restored keyboard controls were outside that
reviewer's scope. They are checked by the same offline verifier and direct
screenshot inspection. These fixes have an executable evidence seam with
deliberately rejected mutations; no second in-session review was commissioned.
