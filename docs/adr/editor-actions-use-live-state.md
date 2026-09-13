# Editor actions use live state

Modaliser does not recover interrupted editor actions after a crash. Selection
and focus requests use in-memory state for their current process lifetimes. A
later explicit selection starts from the current editor state; it does not
resume, replay or reconstruct an earlier action.

Crash-safe executor journals, durable reservations and receipts, recovery seals,
boot epochs, enrollment and storage repair are outside the design. Their
complexity is disproportionate to an editor selection that the user can repeat.
This scope decision also removes requirements to prove safe continuation of old
native or workbench effects across a process restart. It makes no claim that a
crash retracts an already-issued OS action.

Normal-operation correctness remains: address the originating peer and saved
selector, reject stale callbacks, cancel superseded work, bound live queues and
observations, and retain an executing worker until its pending calls return.
These checks require no persistent recovery machinery.

Revisit persistence only if the user explicitly requests crash recovery for a
concrete operation whose loss matters. A hypothetical failure of a repeatable
selection is not such a requirement.
