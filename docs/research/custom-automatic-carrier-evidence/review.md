# Bounded composition review

One fresh-context, inspection-only reviewer read the source/watcher, synchronous
admission owner and real carrier composition before acceptance. The supplied
context included Tier 2 graph evidence, generation `2026-09-14T05:06:32Z`, exact
paths and symbols, coverage results, and the direct Scheme-source fallback.
No production implementation or image-focus acceptance was in scope.

The reviewer found one P1: source replacement waited for retained carrier work,
but a revoked source refused every selection before the carrier's only parked
drain retry. The companion could return after the observation interval expired,
leaving both source replacement and retirement unable to progress.

The finding was accepted. `before-retry.json` reproduces the cycle through an
actual overlay row and the actual companion. Revocation in the recorded run
happens after the initial drain has parked, while the activation is still held;
this is another ordering of the same cycle. The final run uses that ordering
too. The test holds the adapter's command-return seam **after the actual VS Code
command promise resolves**. It does not claim to hold that internal workbench
promise. The activation itself remains pending until release.

`SwiftCarrier.retryRetirement()` extracts the existing bounded retry transition.
A refused row records refusal and can signal that transition without admission
or a new waiting ticket. The existing active invocation is marked scheduled
under its mutex before a single drain job is queued. Normal accepted rows keep
the same retry behavior.

`retirement.mjs` rejects the pre-fix trace and accepts `final-retry.json`: command
return precedes retry; refusal 39 precedes drain 40, peer retirement 41 and
cancelled result 42. Subscription teardown 43 and automatic re-preparation 44
follow retirement. No new activation belongs to the refused row. Offline
mutation controls reject a missing activation return or missing peer retirement.
This executable evidence resolves the finding; no second reviewer was spawned.

The read does not establish image targeting, a permission-loss policy, native
call cancellation, or disposal of a command already parked beyond its observation
interval. Those remain in the following image-carrier design task, alongside the
observed cold-source availability limit.
