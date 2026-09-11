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

## Decisions (running log)

Use one bounded companion notification, `focus-visualjj`, advertised by an
optional `parts` capability. Keep protocol 1 and existing listing behavior.
Compared a companion command reached through a configured chord: it can host
the same checks, but adds matching configuration in two applications and a
terminal-delivery prerequisite. The existing socket route supplies the exact
destination and explicit old-companion detection without that prerequisite.
The unwrapped view-focus chord remains insufficient on the recorded guest
evidence. No arbitrary command or setting parameter is introduced.

Availability is the initiating window's registration of `visualjj.isl.focus`,
combined with its effective, unscoped `visualjj.showMainViewInPanel` value.
Do not gate on `extensions.getExtension` or `isActive`: the stable lookup is
host-local, while VisualJJ declares workspace placement and the companion UI
placement; inactive also does not mean disabled. Recheck focus and preference
after asynchronous reads. A combined absent/disabled explanation is honest;
the design does not infer a precise installation diagnosis from a missing view.

Reuse the query, notification, dialog, and `PeerEnv` seams. No standalone formal
model: the argument surface fixes the only view command, sequence fakes can
exercise every focus/preference recheck, and the disputed visibility/focus
effect is VSCode's and requires the parent guest matrix. Implementation,
composition, payload versioning, live adoption, and real-editor acceptance stay
together in visualjj-sidebar-action-k13.

The one fresh-context adversarial review returned no material findings. Its
window-ownership question was a contract ambiguity: the fixed operation targets
the window for its fresh action-time reading, rather than borrowing a listing's
earlier snapshot. Decision 10 states that explicitly and retains the existing
asynchronous focus-race limit. This does not claim the command acknowledges
visibility or focus; those observations remain in the implementation's guest
matrix.

Graph lookup and coverage were unavailable before tool dispatch because the
CLI refused the active pre-coordination/unverified generation. Used bounded
direct source reads and pinned official VSCode source, with no verified graph
project, generation, or coverage claim. Existing spec and ADRs were reworked
in place; the install-and-user-restart decision was not reopened.
