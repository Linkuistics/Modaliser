# Native host admission boundary review

One fresh-context adversarial reader reviewed `HostAdmission.swift`, the scratch
native-library wrapper in `HostAdmissionTests.swift`, and the interface, lock
and lifetime sections of `../custom-native-host-admission.md`. The reviewer
received the artifact and contract, without the producer's conclusion.

The contract covered synchronous admission; one active/latest waiting selection;
reentrant callbacks; cancellation on either side of the native claim; entry on
the claiming thread; independent native return; disposal; stale identities; and
callback invocation and final capture release outside the owner mutex. Scheme
admission still inherits its engine fence, so its callbacks must signal bounded
memory state. The scheduler must enqueue and return. Actual sockets, macOS
events, native eligibility and keyboard delivery were outside this review.

The reviewed owner and the retained owner have the same SHA-256:
`0b442271e43151bcf8c992b98f38bfb5ff7c7c7246949902206d7b314e3c61fe`.
The current tests include assertions outside the reviewed native wrapper; the
owner and wrapper did not change during the mutation checks.

The reviewer reported no contract violation after tracing concurrent
finish/focus/cancel ordering, reentrant promotion, repeated-row identities,
disposal while draining and callback ownership. As a supplemental probe, the
reviewer compiled an isolated optimized Swift executable and observed capture
destructors reenter `scope.current` without deadlocking on replacement, full
retirement and ignored stale registration. That temporary probe is not part of
the reproducible checker; the retained baseline and mutation logs are the
executable evidence for the published checks.

Graph startup remained unavailable with the same active-generation diagnostic
as the producer. The reviewer used the exact bounded source and did not claim
graph coverage, run the experiment checker concurrently or change tracked files.

There are no findings to classify or fixes requiring another review. This ends
the leaf's one allowed in-session review. It does not discharge review of the
future live host/carrier/native integration.
