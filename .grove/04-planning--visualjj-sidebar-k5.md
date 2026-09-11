# visualjj-sidebar-k5

## Goal

Plan the smallest complete change adding a top-level `v` / `VisualJJ` item to the
VSCode overlay that activates the VisualJJ sidebar in the current window.

## Context

- User request: "Please also add a vscode overlay top level item under 'v' that
  activates the VisualJJ sidebar item."
- This is an additional user-authorized concern, independent of companion live
  installation. Do not reopen the companion migration decision to plan this row.
- The shipped composition is `Sources/Modaliser/Scheme/examples/vscode.scm`;
  its flat operations include `e` / Explorer. The library is
  `Sources/Modaliser/Scheme/lib/modaliser/apps/vscode.sld`. Preserve the
  facility/composition boundary: the library owns operations, configuration owns
  keys and labels.
- Installed VisualJJ 0.35.1 (`visualjj.visualjj`) declares activity-bar container
  `visualjj` and webview `visualjj.isl`. Its `visualjj.open-isl` / "Open VisualJJ"
  command also supports an editor-panel mode via `visualjj.showMainViewInPanel`;
  invoking that command is not by itself proof of sidebar activation. Verify the
  exact focus command and its behavior, including when the sidebar already has
  focus, against the real registration and in the guest.
- The user's `~/.config/modaliser/config.scm` composes `vscode-screen`; its `v` /
  VSCode launcher belongs to the separate general Apps screen and is not the
  requested binding. Determine where the live VSCode composition is loaded before
  updating it. Do not replace unrelated user configuration or restart VSCode.
- Graph discovery was unavailable during the design session because the graph
  CLI refused startup. Re-establish project/generation/coverage before relying
  on graph results; these pointers come from bounded direct source reads.

## Done when

- A small implementation leaf names the command/operation, the example and live
  composition updates needed, and appropriate validation; no companion runtime
  change is assumed necessary without evidence.
- The implementation's acceptance requires a visible top-level `v` action
  labelled `VisualJJ`, disjoint
  from the jump-label alphabets and other static keys. It opens/focuses the
  requested sidebar in the current window without toggling it away on a repeat
  press or triggering a Jujutsu repository operation.
- The plan handles VisualJJ absent, disabled, or configured for panel display
  explicitly without silently changing unrelated editor settings.
- The plan names existing composition/load checks for the key and imported
  operation, and real behavior checks using testanyware in an isolated clone, including presses
  from an editor and a terminal and a repeated press. Pure tests remain inert.
- Each GUI leaf requires loading `using-testanyware`, using only its own clone,
  and stopping that clone when finished. Never drive the user's desktop, editor,
  or running Groves to verify this action.

## Notes

Keep this a small independently usable increment. The user supplied the key,
placement, and purpose; another requirements interview is unnecessary.
