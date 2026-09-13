# custom-native-focus-lifetime-k129

## Goal
Establish bounded native callback retirement without dereferencing a released
Swift context, and verify actual focus events after source replacement in a
current-resource Modaliser experiment.

## Context
Consume k127's retained source and limits in
`docs/research/custom-native-focus-events.md`. It establishes event delivery
with controlled worker bodies, but keeps a previous context for stale delivery.
The full carrier and keyboard contract remains in the parent.

## Done when
- Compare callback-context ownership choices and specify a concrete bounded
  route for late callbacks after native teardown and repeated replacement.
  Exercise release of the old context, rejection of old deliveries, current
  delivery, acquisition rollback and identity exhaustion without unsafe reuse.
- Verify the chosen route through actual Code window/app notifications and
  the existing host owner, including waiting cancellation and native draining.
  Use current Scheme/dependency resources and retain complete subject identities.
- Use executable negative controls and one bounded review of the lifetime
  contract; state which native races the instrumentation does and does not pose.
- Reconcile the current handoff spec with the earned lifetime boundary and
  preserve live carrier, peer binding, permission-loss policy, measured limits,
  wider binding/keyboard acceptance and production review in the following leaf.
- Create and pin a new owned TestAnyware clone and stop only that clone.

## Notes
No production implementation or host installation. The source route is live
in-memory callback dispatch, not executor registration or restart recovery.

## Decisions (running log)

- Own the explicitly pinned clone `custom-focus-lifetime-k128`. The question
  is native callback ownership and delivery; use the Swift argument surface,
  executable lifetime controls and actual events rather than a new formal model.
- Compare retaining each callback object until an assumed AX drain with passing
  a non-dereferenced, non-reused numeric cookie into a single current route.
  The latter can reject late delivery without retaining old objects or assuming
  notification removal drains callbacks. Keep route mutation and delivery on
  the main run loop and refuse identity exhaustion rather than wrap.
- The one bounded reviewer reproduced a capture-destruction reentry crash:
  assigning the current entry to nil invokes its capture's deinitializer while
  Swift's modifying access remains open. The dedicated probe reproduces it in
  debug and records the optimized masking control. Retain the removed entry
  until after that mutation; the same probe passes both modes after correction.
  This is a local executable lifetime correction, with no second reviewer.
- The final route releases its old captures, rejects old raw cookies after
  release, preserves current delivery through 1,000 replacements and refuses
  identity exhaustion. Isolated stale-cookie and retained-capture mutations
  fail their intended checks while current delivery remains live. Removing
  only the retirement keepalive reproduces the debug exclusivity abort.
- The current-resource native cohort passes acquisition rollback, 32 source
  replacements, real same-process window and app-departure cancellation,
  queued cancellation and independent native draining through disposal. The
  old-cookie controls enter the real route synthetically; they do not claim
  macOS delivered a queued callback after removal or qualify every AX race.
- Freeze 2,506 local inputs and 3,109 guest file identities around the cohort;
  both pairs are unchanged. All 299 current resource inputs match their guest
  destinations. The final compiled/signed native subjects match after accounting
  for signature metadata. Original source/dependency/package membership is
  restored. The owned clone is stopped.
- Record the result and executable evidence in
  `docs/research/custom-native-focus-lifetime.md` and reconcile the current
  handoff spec. The choice is reversible, so it needs no separate ADR. k130
  retains every unbuilt carrier, native-binding, timing and keyboard obligation.
