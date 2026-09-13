# custom-native-effect-quiescence-k62

## Goal
Establish an executable, supported quiescence and executor-lifetime contract for
possibly issued accessibility preparation/focus effects before k57 uses native
restart recovery.

## Context
Consume k60's spec and k61's review/integration, not the previous candidate's
process-death assumption. The candidate uses an in-process Modaliser worker,
an exclusive lifetime claim and a durable original-tuple reservation. It can
recover an unarmed predecessor or replay a stored terminal receipt; armed,
uncertified writes remain a concrete adoption prerequisite.

The inspected Xcode SDK AXUIElement.h setter/error sections describe
kAXErrorCannotComplete as messaging failure; the messaging-timeout contract
describes timeout configuration. Neither inspected text establishes target-side
cancellation. The image controls separately observe focus after setter return.
Start with these primary sources and the actual supported macOS/Code versions;
do not infer a barrier from a successful read, a grace period or a model event.
The local header inspected by k60 is under the Xcode MacOSX SDK's
ApplicationServices.framework/Frameworks/HIServices.framework/Headers.
The durable model's certifyQuiescence is an external fact, not a mechanism.

## Done when
- Establish which preparation/focus calls can outlive client return or executor
  death, including deferred target work. Name what each result class proves.
  Find a supported join/barrier if needed, or establish the narrower recovery
  cases actually available. Do not replace uncertainty with a timeout or assume
  an unrelated helper dies with Modaliser.
- Specify the exact old-instance exit witness and exclusive runtime claim,
  covering PID/identity reuse, observer-registration races, still-live
  disconnection, missing/corrupt reservation state and graceful versus crash
  reload. Ordinary callers still provide only peer/token.
- Supply source-backed evidence for the key effect boundary. If runtime evidence
  is necessary, use a new owned, pinned TestAnyware clone and the intended
  in-process Modaliser actor; stop only that clone. No host GUI, process restart,
  installation or additional Code permission requirement.
- Reconcile the current spec and model completion assumptions in place. Give
  deterministic interruption/falsification cases for any changed ownership rule.
  A bounded experiment can disprove a proposed barrier; its finite success alone
  cannot prove all late effects impossible.
- If no supported completion rule meets the required availability and safety,
  expose the specific trade-off for a human decision or externalize the concrete
  redesign. Do not silently accept indefinite refusal, weaken custom acceptance
  or let k57 consume an unproved certificate. Review substantive new design
  before runtime consumption under the Grove producer rules.

## Notes
This is the native effect/lifetime question. k63 owns old workbench-command
confinement across peer/window replacement. Neither task is implementation
planning or the automatic image keyboard matrix; those remain downstream.
Graph startup was unavailable in k60; re-establish or use bounded source reads.

## Integration constraints
Integration k64 makes the missing live path explicit. Cover each result class
for preparation and focus, including successful return, late/absent confirmation,
AX errors and live cancellation after durable arming but before issue. Specify
the synchronized never-issued witness separately from crash uncertainty. Define
quit/recovery behavior when no completion can be established. k57 must not issue
either write before the dispositions are reviewed. If a barrier prevents an
unlanded effect, extend the lifecycle model: its current certification cannot
clear debt. Recheck truthful receipts and possible-work ownership, including
mutation controls. Coordinate storage recovery with custom-native-recovery-storage-k65;
no record reset is authorized by elapsed time or a model event.

For executor predecessor observation, evaluate reuse of the candidate's same-boot
positive-absence/different-birth predicate rather than inventing a second death
classifier. Its peer challenge binds a remote socket owner and is not an
executor registration mechanism. Establish the executor's host-owned capture,
durable binding and exclusive-lease ordering separately; k69 does not claim the
peer probe proves those. Justify any different lifetime primitive with evidence
and reconcile both consumers. Reuse never certifies pending AX effects.

k84 assigns the storage-caused Armed case explicitly to the same disposition
work: Arm committed but its joined result was lost, so cancellation withheld
issue and a successful storage seal left Armed. Establish the synchronized live
never-issued witness before releasing that record; a seal supplies no native
certificate. Cover the owner dying before it can use that witness, and uncertain
Complete persistence retaining Armed or the accounted disposition. Coordinate
k83's user-visible global blockage/recovery cost; no new storage/native evidence
or permanent-refusal waiver is supplied by integration.

## Human scope decision

The human removed crash recovery from Modaliser during k91: "We don't need any
crash recovery for modaliser - that is way over-engineered!" The recovery work
and completion requirements above are withdrawn, not outstanding obligations
to recreate. This branch closes by abandonment of unfinished work. Completed
experiments remain historical evidence; no recovery design is adopted. The
remaining live handoff and normal-operation checks stay in
custom-native-transaction-overlay-k57 under k55.
