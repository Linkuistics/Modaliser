# k141 bounded composition review

One fresh-context, read-only reviewer inspected `FocusExperiment.swift`,
`SwiftCarrier.swift`, `SourceWire.swift`, `peer.ts`, `ImageObservation.swift`,
`ImageWire.swift`, and `ImagePreparation.swift` against the single-group identity,
revalidation, cancellation, and native ownership contract. Tier 2 graph context
and clean recorded coverage for those seven paths were supplied; heuristic call
edges were explicitly qualified. The reviewer made no edits and ran no GUI.

Result: no actionable violations found in that bounded contract. The reviewer
identified an availability limitation: the carrier's one-second ready deadline
can cancel a scan permitted five seconds by the observation budget. This remains
an experimental limit for k142 to measure. It is not a product latency promise.

The reviewer also examined a companion layout read that can settle after hook
cancellation. It revalidates the cancelled signal after return and cannot make a
native focus call. No native ownership violation was found. This review does not
prove complete subscription teardown or the broader pending-read lifecycle;
those remain in k142. Runtime keyboard behavior was outside the static review.
