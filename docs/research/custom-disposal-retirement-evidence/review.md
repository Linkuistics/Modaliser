# Disposal-retirement ownership review

One fresh-context, read-only reviewer inspected the proposed disposal/retirement
boundary, its executable controls, the actual admission owner and retained peer,
and the stated same-live-peer availability contract. The reviewer did not run
tests or change files. The context carried Tier 2 graph evidence and the known
callee-resolution limitation; the reviewer used exact source for material claims.

## Finding and disposition

**P2, actionable: the coalescing control missed the scheduled interval.** The
original test introduced concurrent callers only after the second drain entered.
Moving the retirement claim from `retryRetirement()` into `drain()` could therefore
pass that control while allowing callers before worker entry to enqueue duplicate
attempts. Removing the claim entirely did not discriminate this regression.

The test now arms a one-shot, memory-only scheduling observer. It synchronously
reenters `dispose()` and `retryRetirement()` after the scheduling observation but
before the original request reaches `queue.async`. A weak carrier reference is
taken under the helper mutex and invoked after unlocking; neither the helper nor
the observer blocks on I/O. The existing concurrent control still covers a
running attempt. The new `late-retirement-claim` mutation moves the claim into
the worker and must fail the named assertion that cleanup claims retirement
before scheduling observers, while the ordinary editor-row control passes.

This closes a test-coverage gap without changing the candidate's state transition.
The executable mutation resolves the finding within this session's one-review
allowance; no second reviewer or additional design decision is introduced.
The [mutation record](late-retirement-claim.json) has the required named failure
and passing ordinary-row control; the [candidate record](verification.json)
passes all fourteen selected checks, including the revised control.

The reviewer reported no other findings. This review is bounded inspection, not
an exhaustive concurrency proof or evidence of native image delivery.
