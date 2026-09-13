# Bounded carrier review

One fresh-context, read-only reviewer examined the Swift carrier, Swift tests,
TypeScript peer fixture and measurement script against their immediate sources:
the retained `HostAdmission` owner, peer carrier/generator, activation adapter,
focus action and registry. No second reviewer or nested reviewer was used. The
reviewer did not run `check.mjs` or change repository files; the parent ran the
executable controls after integrating the findings.

The supplied contract required synchronous admission before connection, one
active/latest waiting ownership, memory-only Scheme callbacks, independent
command/hook/native return, synchronous native claim-to-call entry and no
timeout/EOF settlement. The scope included a queued native job before its claim
and one explicit retry of a parked drain. A stable same-live-peer socket path
was an explicit assumption. Native identity, permission handling, the real
watcher/carrier integration and GUI delivery were excluded from this review.

Graph discovery and coverage were unavailable before a project/generation could
be established. The reviewer received that limitation and the exact bounded
source paths, used source reads, and made no graph-coverage claim.

## Findings and disposition

1. **Valid and actionable — queued native ownership oracle.** The test waited for the
   `peer-retired` event immediately before the carrier's native wait. A legal
   preemption after that event let the test see no result and execute the held
   native job before a mutant without the wait reached its result callback.
   Every later assertion could then pass. The corrected carrier has a named
   retained-wait function that emits its entry event. The test awaits either
   that function entry or the result callback and requires function entry before
   releasing the held job. The mutation removes that whole function call. This
   fixes the reported schedule for this mutation; it is not an exhaustive wait
   implementation proof.
2. **Valid and actionable — continued work after early retirement.** The mutant
   that skipped drain left the peer's current invocation retained. A later test
   selection was refused and eventually reached the harness guard, which the
   checker correctly refused to credit as mutation evidence. The earlier
   `parked == 1` assertion was the deterministic boundary failure. It is now a
   fatal requirement with the named timeout-not-return assertion, so cleanup
   releases the held command without attempting that invalid continuation.

Both findings were accepted and fixed. Neither changed the carrier's ownership
policy; the first adds an observation inside the existing retained-wait
operation. The reviewer inspected the corrected artifacts and reported:

> No remaining issues found in the bounded source review after the two oracle fixes.

The final mutant JSON/log pairs record behavioral assertion failures with a
passing ordinary Scheme-row control and no harness guard failure. The baseline
and empty-carrier control are separate records. This source review is an
in-flight check of this experiment and does not replace the later review of the
completed live native handoff.
