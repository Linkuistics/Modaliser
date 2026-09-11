# companion-live-install-k4

## Scope decision

The human withdrew the no-restart requirement during companion-live-migration-k7
and asked to continue. This implementation planning is abandoned; retain the
current installation and user-controlled VSCode restart. The separate VisualJJ
sidebar request remains live. The original charter below records the rejected
work, not pending acceptance criteria.

## Original goal

Turn companion-live-install-k3's settled design into the smallest useful,
dependency-ordered implementation increments delivering the root brief's live
installation and upgrade behavior.

## Context

- Read the durable design and evidence produced by companion-live-install-k3
  and companion-live-install-k2. plan-k1 and the root brief bind the user-facing
  outcome and agreed test seams.
- Native first activation and replacement of an active legacy companion are
  different cases. A plan limited to packaging or restart messages is incomplete.

## Done when

- Concrete implementation leaves cover both install entry points, necessary
  lifecycle/migration changes, accurate installed/active status and retry,
  packaging, and reconciliation of affected current instructions.
- Each leaf is a verifiable vertical increment. Keep dependent publication and
  reload changes together if either would leave the product unusable alone.
- Real-editor verification is explicitly owned and uses testanyware. Begin with
  the currently shipped active companion; exercise fresh installation and
  upgrades across open windows; prove the requested build becomes live while
  unrelated extension/terminal work, windows, and shared hosts keep running.
- Each created leaf that touches GUI behavior explicitly carries the user's
  requirement to load `using-testanyware` and use isolated VM clones. Tests must
  never install into or reload the user's live VSCode or interrupt their Groves.
- Required automated checks belong to the changes they verify, through the
  agreed seams. Installation filesystem changes retain the identity/path-boundary
  and incomplete-payload cases already covered by the shared installer suite.
- Review work is cut only when its artifact exists. The tree cannot reach finish
  while legacy migration or runtime evidence for the no-restart property remains
  unfulfilled.

## Notes

If design review or a decisive experiment is still pending, place that work
ahead of this consumer instead of generating an implementation plan from an
unproven migration assumption. The root brief remains the whole-workstream
completion check even if first installation is a useful intermediate increment.
