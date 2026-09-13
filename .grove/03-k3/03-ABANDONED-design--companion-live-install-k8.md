# companion-live-install-k8

## Scope decision

The human withdrew the no-restart requirement during companion-live-migration-k7
and asked to continue. This lifecycle design is abandoned; retain the current
installation and user-controlled VSCode restart. The original charter below is
preserved as the work that was considered and rejected.

## Original goal

Complete the companion live-install design from companion-live-migration-k7's
real-editor evidence. Settle the stable entry, owned runtime replacement,
publication, per-window acknowledgment, failure/retry, and both installation
entry points so companion-live-install-k4 can plan implementation.

## Context

- Read the parent/root briefs, `docs/specs/companion-installation.md`, the
  legacy exception decision, and the migration evidence produced by
  companion-live-migration-k7. The exception is approved; its implementation is
  accepted only as far as the experiment demonstrated it.
- The source survey is `docs/research/companion-live-install-a.md`. Its module
  cache, async teardown, focus, endpoint-reuse, and publication findings remain
  relevant to later owned reloads. Reusing a stable entry does not exempt the
  entry itself from compatibility/update design.
- Companion delivery remains source-built and requested explicitly through both
  released-app and checkout entry points. The packaging decision's current
  disk-based status/restart behavior is a gap to replace, not the new contract.

## Done when

- Adopt the experimentally supported migration, profile/editor coverage, and
  later-window behavior. Resolve any remaining feasibility gap before planning;
  no assumption that a peer registry enumerates windows with no working peer.
- Specify the owned lifecycle, complete payload identity/cache boundary, stable
  entry compatibility, publication ordering, serialization of concurrent
  installs, per-window discovery/acknowledgment, and later activation selection.
- Specify bounded draining/refusal of in-flight old work, async continuations,
  listener/subscription disposal, focus ownership, and non-recurring peer/token
  addresses. The legacy exception must not leak into later owned reloads.
- Specify partial failure, usable recovery after activation/disposal failure,
  same-version changed builds, repeated installs, and a retry action that cannot
  be hidden by installed bytes while active behavior is old or unknown.
- Reconcile the minimum durable spec/ADR/glossary set, including the bounded
  protocol's accepted surface if management messages are added. Use the agreed
  inert seams; distinguish offline evidence from remaining real-editor acceptance.
- Decide adversarial review of the landed lifecycle design. If warranted, place
  review-design ahead of companion-live-install-k4 and record the specific
  doubts. Do not create integration before findings, and do not create
  implementation leaves here; the root planning consumer already exists.
- Recheck the parent companion-live-install-k3 charter before closing it. The
  VisualJJ addition remains independently owned by visualjj-sidebar-k5.

## Notes

This child delivers the full design the original node asks for. All GUI work, if
more is necessary, requires loading `using-testanyware`, using a clone owned by
the session, and stopping it afterward. Never drive the user's live editor or
Groves. Do not change release instructions to promise unimplemented behavior.
