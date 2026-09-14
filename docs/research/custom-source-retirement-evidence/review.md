# Source retirement review and disposition

The four findings in the predecessor's
[`review.md`](../custom-retained-lifetime-evidence/review.md) are all retained:

| Finding | Current disposition |
| --- | --- |
| Weak carrier, timer and callback routes plus a numeric retained count do not retain the controller after its library releases. | Actionable and reproduced: the inherited controller deallocates with a native job still held. The candidate has one process-owned slot; registration release with queued native work, parked cleanup and independently held source work keeps that slot occupied until retirement. |
| A returned binding reply can begin AXManualAccessibility after cancellation. | Actionable and reproduced. Recheck a returned frame, check before enabling, and check every source read. The inherited returned-reply and held-read controls each begin one additional native operation; the candidate begins zero. |
| Disposal suppresses feedback and listing does not retry cleanup. | Already remedied by k152. Preserve its immutable subjects. The k153 parked-registration case also keeps the fixed native finishing notice and retires only after an explicit later listing. |
| The earlier composition does not establish every pending source, target and subscription lifetime. | Valid limitation. This leaf adds source wrapper/return, registration release and bounded replacement controls. k154 still owns independent preparation, entered focus, hook/helper return, cancellation and lost-reply cases through the complete composition. |

One fresh, inspection-only reviewer examined the candidate ownership decision
and its exact source. The supplied Tier 2 graph scope covered the controller,
binding observation, source wire, carrier, image preparation, callback route and
host admission. Generation 2026-09-14T11:28:13Z reported no gaps for that scope;
heuristic cross-copy edges were resolved from source. It found one actionable
issue: a library destructor that queues all cancellation leaves source and
carrier admission current until the queued main-loop work runs. The then-current
release-owner control detached synchronously and did not test that destructor.

The candidate now stores an actual ARC registration token. Its destructor
performs bounded synchronous cancellation and enqueues only main-loop detachment.
The carrier is initialized before publishing the token. The same destructor
runs when the library drops that property or itself releases its stored
properties. `registration-trial.mjs` removes the real strong property while
holding the destructor's queued cleanup without blocking the main loop. An
explicitly selected broken branch defers cancellation: one enabling write begins
after token destruction. With synchronous cancellation, the held reply returns
with zero enabling writes and reaches a separately held worker-return boundary.
This executable red/green comparison discharges the finding; no second
in-session reviewer was commissioned.

The registration property is released by instrumentation in the still-live
Scheme library. This exercises real token ARC destruction, rather than garbage
collecting an entire LispKit context. Source inspection establishes the shared
stored-property destruction path; the experiment does not claim every possible
library replacement schedule or off-main destruction interleaving was sampled.

Qualified test attempts are kept separately. The initial source setup toggled
an already-open overlay closed. The preliminary identity inventory omitted the
acquisition-mode file, so the final cohorts include it and repeat the controls.
One owner test replayed its old release-owner command file into a fresh
controller: the saved new-controller journal shows that second cancellation.
The driver now publishes an empty instrument command before replacement. A
shell-removal attempt timed out at the VM launcher and is retained separately;
file upload avoids using that launcher completion as evidence. These corrections
change instruments, not the frozen Swift subjects or their retirement policy.
