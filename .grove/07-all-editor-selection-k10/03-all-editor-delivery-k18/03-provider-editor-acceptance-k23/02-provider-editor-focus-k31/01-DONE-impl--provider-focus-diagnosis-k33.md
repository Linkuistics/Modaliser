# provider-focus-diagnosis-k33

## Goal
Deliver a pinned-source diagnosis and isolated native reproduction of the
notebook-diff focus failure, identifying the implementation boundary.

## Context
Consume the k30 baseline and k31's preserved acceptance charter.

## Done when
- Trace the installed VSCode native group focus into the notebook-diff pane.
- Reproduce the terminal keyboard failure in an owned clone and retain bounded
  immutable-subject evidence and app/source identities.
- Inspect whether the initial accessibility probe exposes a content target,
  state its limits, and name concrete design questions for a production remedy.
- Record the durable diagnosis, preserve the remaining focus acceptance work in
  children of k31, and stop only the owned clone.

## Decisions (running log)

The installed pane inherits Composite's empty focus method. The clone reproduces
native group-focus failure, with and without explicit screen-reader mode. This
session supplies diagnosis documentation, not a production focus remedy.

The existing one-way notification has no completion handoff for a host-side click.
The tested AX snapshots expose no cell target, which is a probe limitation rather
than proof of AX impossibility. Decompose the original k31 at this concrete seam:
k34 establishes the target and sequencing design, k35 delivers notebook-diff
focus, k36 establishes discriminating custom-editor keyboard acceptance.

## Result

See `docs/research/provider-focus-diagnosis.md` and its evidence directory.
`provider-focus-k31` is stopped. No production source or host installation changed.
The inherited full provider-focus charter remains live in the k31 node.
