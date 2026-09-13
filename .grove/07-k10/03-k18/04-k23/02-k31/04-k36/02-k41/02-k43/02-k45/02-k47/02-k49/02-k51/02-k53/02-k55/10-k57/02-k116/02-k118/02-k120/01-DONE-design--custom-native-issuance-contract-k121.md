# custom-native-issuance-contract-k121

## Goal
Specify and exercise host-side ordered admission, bounded waiting and the native
focus dispatch/cancellation boundary for the live image handoff.

## Context
Consume the completed k119 controls and the current native-editor handoff spec.
The actual helper starts asynchronously before companion admission. This child
settles the in-process host contract; k120 retains the full original outcome.

## Done when
- Compare the existing helper carrier with a single host-owned admission seam.
  State which existing source behavior is reused and what remains unimplemented.
- Exercise latest-waiting replacement before connection, cancellation before and
  after native dispatch, pending-return ownership, errors, disposal and stale
  callbacks through a small inert contract prototype. Tests must discriminate
  lost observations from actual return and same-target distinct invocations.
- Specify the synchronous dispatch claim and its local observation boundary;
  do not promise instantaneous remote cancellation or OS rollback.
- Record durable design evidence and reconcile the current spec. Separate this
  host contract from unproved cross-process completion and native acceptance.
- Leave the real transport, peer settlement on disconnect, measured native
  limits and wider GUI matrix to the following design, using owned clones there.

## Notes
No production code, install or host GUI action. This is a bounded executable
design experiment, not final keyboard acceptance or implementation planning.

## Decisions (running log)

- Use a host-owned active slot and one replaceable waiting value, acquired at
  the existing editor notification seam before asynchronous work. The actual
  companion worker already retains pending navigation; the host needs the same
  admission discipline ahead of connection. All editor rows use this seam so a
  later non-image selection can supersede an image handoff.
- Use deterministic asynchronous contract tests instead of a separate formal
  model. The properties here concern a small in-process owner; the source's
  existing inert activation seam supplies companion regression evidence. Neither
  instrument proves socket retirement or real native target/key effects.
- A deterministic cancellation-listener trace exposed re-entrant admission:
  notifying the active request before publishing the waiting slot let an older
  submit overwrite a newer one. Publish ownership before callbacks and close
  displaced waiting tickets independently of the new slot. Keep native dispatch
  claim/call entry synchronous, with no queued hop after the claim.
- The one in-session reviewer reproduced an unhandled rejection when a runner
  abandons its focus await, and suppressed cancellation while a closed dispatch
  scope still drains native work. Both are actionable. Native failure now returns
  a value, and active cancellation remains connected until actual return. New
  tests fail on the old behavior and pass with each correction. The fixes are
  conclusively covered by the executable seam; no second reviewer is needed.
- A scratch mutation exposed an early test observation: two microtask yields
  did not catch premature native release. Observing after one event-loop turn
  makes the same mutation fail its intended assertion while its control passes.
  This is test-harness scheduling, not a production observation delay.
- Final verification passes 16 host-prototype cases, seven isolated mutation
  controls and 26 existing companion-adapter cases, with 210 named compiler,
  runtime and source inputs unchanged. The suite compiles into a temporary
  directory and reaches no live peer or GUI. Durable contract and review are in
  `docs/research/custom-native-issuance-contract.md` and its adjacent evidence.
- The existing live-state ADR remains current. This reversible, unshipped host
  contract earns no separate hard-to-reverse decision record. k122 retains the
  real carrier, completion on disconnect and original native acceptance matrix;
  no production planning is earned by the local promise contract alone.
