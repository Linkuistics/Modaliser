# all-tab-dispatch-k21

## Goal

Make every editor row selectable using the saved position/name contract from
tab-activation-contract-k20 and the existing bounded token wire.

## Context

Read `docs/specs/vscode-window-parts.md`, decisions 1, 2 and 4, and
`docs/research/vscode-tab-activation-boundary.md`. The human explicitly accepts
discovery-to-action races and directs `(index, name)` checking with refusal on
a mismatched name. Do not add atomicity machinery or workbench injection.

The existing notebook regression tests explain the old local await gap; replace
their obsolete per-kind call expectations with the new native-navigation seam.
Conditional missing-file cleanup still uses exact original Tab membership and
its existing metadata/input/dirty-state checks.

## Implementation boundary

- `parts`, `registry` and the peer types store an immutable editor selector:
  originating group reference, zero-based strip index and exact label, captured
  with the row. Retain the listed Tab for cleanup. Reuse a token only for an
  unchanged listed Tab/selector; a changed selector gets a new token and old
  entries may be pruned. Never overwrite the meaning of an existing token.
- Include every input kind, including editor-grid terminals. Classification in
  `tabKind` is only for optional path display. Keep terminal rows as well; do
  not join terminals and tabs by a possibly duplicated name.
- `focusEditor` resolves the token and invokes one bounded activation operation
  on `PeerEnv`. An adapter bound in `extension.ts` owns navigation and the
  one-command worker; tests run that same adapter with inert VSCode services.
- Check the saved slot/name in the live originating group before acting and
  before further navigation. Missing group/slot, changed name or observed focus
  loss stops. Do not chase renamed/moved tabs. Do not compare `Tab.input` object
  identity; native activation itself can replace that public wrapper.
- Fixed commands: `workbench.action.focusNextGroup` / `focusPreviousGroup`,
  `workbench.action.nextEditorInGroup` / `previousEditorInGroup`, and
  `workbench.action.focusActiveEditorGroup`. Bound traversal by current group/tab
  counts and observe group identities; API array order is not navigation order.
  Prefer the shorter tab direction. Explicitly focus an already-selected tab.
- Await native command completion, then refresh the selection (briefly await a
  relevant API event if necessary). Stop on rejection or lack of progress.
  Keep only the latest waiting request; after the pending command settles, give
  it precedence over continuing an obsolete traversal. A timeout or active-tab
  event must not release a still-pending command. Do not add a resource reopen
  or `openEditorAtIndex` fallback.

## Done when

- Inert adapter and dispatch coverage establishes all-type selection, saved
  slot/name mismatch refusal, same-name replacement acceptance, immutable
  selectors, and unchanged two-panel snapshot/token reuse.
- Cover empty and more-than-eight groups, differing creation/grid group order,
  group reorder/removal, duplicate resources, native input-wrapper refresh,
  already-active selection from a terminal, delayed state updates, rejected or
  pending commands, latest-request ordering, and observed focus loss.
- Preserve cleanup's exact original-tab protections, including an old cleanup
  token after a same-name replacement. Terminal token semantics remain intact.
- Remove the old text/notebook/custom action gate and activation branches;
  reconcile source comments, fixtures and consumers with the current spec.
- Relevant automated checks pass. Hand the actual adapter and remaining GUI
  cases to all-editor-delivery-k18. That leaf owns unique version/build/install;
  do not deliver different bytes as companion 1.3.0.

## Notes

The design establishes source support at 1.136.0 and installed 1.137.0, not
real-editor acceptance. Native traversal may focus intervening tabs, restore
group geometry, and normalize transient previews when previews are disabled.
Ordinary preview preservation, final target/group selection and actual keyboard
focus must be checked in the owned testanyware clone.
