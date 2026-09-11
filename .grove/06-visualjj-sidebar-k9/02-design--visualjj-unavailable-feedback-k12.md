# visualjj-unavailable-feedback-k12

## Goal

Specify the smallest bounded way to open/focus VisualJJ in the initiating
window and explain unavailable cases, resolving the verified keyboard-only gap.

## Context

- Read `docs/research/visualjj-command-delivery.md` and its guest evidence.
- `visualjj.isl.focus` is exact and reachable, but silently returns for inactive
  views. The current companion cannot query effective availability/configuration
  or focus a view. Do not assume a protocol change before comparing bounded
  alternatives. No arbitrary command passthrough.

## Done when

- Resolve window-local extension availability, effective panel preference,
  delivery and feedback, including missing/old companion behavior if relevant.
- Preserve focus/window ownership, no setting mutation or view relocation, no
  auto-install/enable, no repository operation, and no substitute editor panel.
- Specify inert seams and exact guest observables for the parent matrix. Keep
  key/chord choices in configuration, and keep the operation/export and its
  compositions in the single delivery child visualjj-sidebar-action-k13.
- Reconcile affected current-state spec/ADRs only as warranted, and leave the
  retained install-and-user-restart flow intact. Do not reopen live migration.

