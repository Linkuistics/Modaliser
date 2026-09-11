# visualjj-sidebar-k9 — brief

## Goal

Add a visible top-level `v` / `VisualJJ` action to the VSCode overlay that opens
and focuses VisualJJ's sidebar in the current window, including repeated use.
Deliver the library operation, shipped composition, live composition adoption,
and evidence together as one working increment.

## Context

- Planning producer: `visualjj-sidebar-k5`. The human supplied the key,
  placement, and purpose; another requirements interview is unnecessary.
- `Sources/Modaliser/Scheme/lib/modaliser/apps/vscode.sld` owns the operation;
  `Sources/Modaliser/Scheme/examples/vscode.scm` owns the shipped key and label.
  Use the intended exported name `focus-visualjj` (`code:focus-visualjj`). Keep
  any user-chosen VSCode chord in configuration, consistent with ADR-0021.
- The live `~/.config/modaliser/config.scm` imports the library as `code:` and
  explicitly includes `app-trees/com.microsoft.VSCode.scm`, which defines
  `vscode-screen`. Re-read that include and the current screen before editing;
  the user may change them between sessions. Update the included screen with a
  minimal patch, preserving its strict-focus Explorer chord, Grove Leaf cleanup,
  editor cycling, panels, and the separate general Apps screen's VSCode launcher.
  Editing only the example or mirrored `sys/` files does not update this screen.
- Installed evidence at planning time: VisualJJ 0.35.1's manifest at
  `~/.vscode/extensions/visualjj.visualjj-0.35.1-darwin-arm64/package.json`
  contributes activity-bar container `visualjj` and webview `visualjj.isl`,
  visible when `!config.visualjj.showMainViewInPanel`. It declares no keybindings.
- The intended exact command is `visualjj.isl.focus`. VSCode's shipped
  `out/vs/workbench/workbench.desktop.main.js` registers a default
  `<view-id>.focus` command in `registerFocusViewAction`, calling
  `openView(view-id, !preserveFocus)`. Recheck the installed/guest version's
  registration and the actual effect. The command id is grounded; delivery
  from Modaliser and unavailable-view behavior still need implementation and
  real-editor evidence. `visualjj.open-isl` can open an editor panel and does
  not establish the requested sidebar behavior.
- Graph access failed during planning: the CLI refused to start alongside an
  incompatible active generation. No graph generation or coverage was verified.
  These are bounded direct-source pointers, not exhaustive graph findings.

## Done when

- The operation is exported and the shipped and live VSCode screens bind
  `(key "v" "VisualJJ" ...)` at top level. It is a fire-and-exit action. `v`
  remains disjoint from every static key and every provider's single and leader
  pools, including promoted leaders when a panel has more than five items.
- Dispatch reaches the exact view-focus command in the initiating window and
  leaves the sidebar visible and focused when pressed again. Establish how the
  command is reached before writing the operation; reuse the existing
  input/configuration facilities where they suffice. If a custom VSCode
  keybinding is needed, document and supply that narrow prerequisite for the
  example, patch only the necessary live entry after checking conflicts, and
  verify it from the integrated terminal as well as the editor. A guessed chord
  or unverified fuzzy palette match is not a working implementation.
- VisualJJ absent or disabled produces a clear unavailable outcome and no
  unrelated action. Never auto-install or enable it. With
  `visualjj.showMainViewInPanel=true`, leave the setting intact and explain that
  sidebar use requires the user to select sidebar mode; do not open an editor
  panel as a substitute. A verified native VSCode notification may supply the
  explanation. Do not silently change settings, relocate other views, or invoke
  any Jujutsu repository operation. A silently ignored command is insufficient.
- No companion protocol or runtime change is assumed. If source and guest
  evidence establish that existing facilities cannot deliver the contract,
  record the specific limitation and cut only the newly necessary bounded
  design work before proceeding. Do not add arbitrary command passthrough or
  reopen the rejected companion live-install migration.
- The existing load checks pass:
  `ConfigDslTests.exampleConfigsLoadWithoutErrors` and
  `ConfigDslTests.defaultConfigSchemeLoadsWithoutErrors`. Extend the existing
  operation export check in `ModaliserAppsVscodeLibraryTests` for the new
  symbol. Check the live composition and its includes against the new library
  in a temporary, inert configuration environment before applying it; never
  boot the user's live `root.scm` to test a config.
- Reuse `jump-list-validate-composition` / `jump-list-compose-providers` with
  canned enumeration to verify the composed screen's static key and promoted
  leader cases. Inspect its rendered row and bound action without invoking a
  real keyboard thunk. Existing load tests establish import/closure validity;
  they do not alone establish the new row or dynamic key disjointness.
- Pure verification stays inert. `(modaliser input)` can post real keystrokes;
  never call its native thunks from host tests. Use caller-supplied recording
  functions, as the existing `editor-cycler` tests do, for any new sequencing or
  failure behavior that needs a test. Run `swift test --filter ConfigDslTests`,
  the affected VSCode/jump-list suites, and
  `scripts/check-decision-free.sh` / `scripts/check-portable-surface.sh`.
- Load `using-testanyware` before any GUI check. Create and pin an isolated
  clone owned by this session, exercise only that clone, and stop only that
  clone when finished. Use disposable repositories and guest-owned editor
  profiles. Never drive or restart the user's desktop, editor, terminals, or
  running Groves to verify the action.
- In that guest, run Modaliser with the changed configuration and use the actual
  overlay action: confirm the visible `v` / `VisualJJ` row, activate from an
  editor, activate from an integrated terminal, and invoke again while VisualJJ
  has focus. Start at least one case with the sidebar hidden. With two editor
  windows, confirm the initiating window receives focus and the other is
  unchanged. Observe sidebar visibility and keyboard focus, not only command
  return or a screenshot of an already-open view.
- The guest matrix also covers VisualJJ absent, disabled, and panel preference
  enabled; capture each outcome and verify settings remain unchanged. Record
  editor/extension versions, results, and evidence paths. Pure tests or source
  inspection alone do not retire the real-editor acceptance requirement.
- Apply the narrow live composition change only once the installed Modaliser
  library can resolve the new export; editing a config to name an unavailable
  bundled operation would break its next load. Follow the existing delivery
  workflow as needed, preserve unrelated user configuration, and leave VSCode
  restart timing to the user. Report what is installed and what is active
  separately if activation remains user-controlled.

## Notes

The bounded delivery design is in
`docs/specs/vscode-window-parts.md`, decision 10, and the reconciled
companion-source and peer-addressing ADRs. Use the capability-advertised
`focus-visualjj` notification through the existing socket seams. The fixed
operation takes its own fresh `parts` reading at the action press, and neither
the example nor the live composition needs a VSCode chord. The implementation
child owns the companion/runtime change, a new payload version, export and
compositions, live adoption, and all editor acceptance together. The prior
“no companion change assumed” clause was a design constraint; the measured
keyboard-only gap and the compared alternatives now justify this bounded change.

Use workbench command registration, not a host-local `getExtension` or
`isActive`, for the exact view's availability. Read the effective unscoped
window preference. Public APIs do not acknowledge the actual view placement
or keyboard focus: the action respects user relocation and does not reset it;
the normal-sidebar matrix must prove the effect. No completed overlay case is
inferred from the design or earlier visibility control.

This is the only new product increment. The operation and its only requested
binding are not independently useful handoffs, so keep them together. The
implementation may decompose if concrete command-delivery evidence reveals a
larger change; do not prebuild such machinery on speculation.

## Decisions (running log)

The human's all-editor-types selection report is a separate product concern.
Created all-editor-selection-k10 with the explicit actionable-kind restriction
found in the companion source and the requirement to remove it end to end.

Exact-command delivery was tested in an owned guest and fails the required
explanation when panel preference is true. The parent is decomposed at that
concrete limitation: command evidence, bounded unavailable-feedback design,
then the complete sidebar increment. The original Done when above remains
binding; none of its overlay acceptance is waived by the evidence child.

visualjj-unavailable-feedback-k12 settled the bounded companion addition and
capability-based compatibility flow. One in-session adversarial review found
no material defect; action-time window ownership was clarified explicitly.
Implementation and guest acceptance remain in visualjj-sidebar-action-k13.

visualjj-sidebar-delivery-k15 delivers the operation, both bindings, companion
1.3.0, live installation and full sidebar outcome matrix. The durable report is
`docs/research/visualjj-sidebar-delivery.md`. Its explicit evidence boundaries
are guest F6 input adaptation, normal sidebar placement/onboarding focus, and
reported hash-command timeouts with complete matching output. The owned clone
is stopped. Host activation awaits user relaunch/restart; installation is not
an active-support claim. This node's charter is satisfied; the delivery pointer
and activation distinction are promoted to the root brief.
