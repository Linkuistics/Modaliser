# all-tab-activation-k17 — brief


## Goal
Make every editor row selectable, including webviews, diff/unknown types and
editor-grid terminals, using the saved strip position and exact name within the
originating group. Preserve ordinary native preview behavior and tab ownership.



## Context
The parent brief carries the human requirement. notebook-selection-races-k16
fixes the local await gap in the existing notebook pair, independently of this
broader activation change. Read its tests before replacing that path.

Direct installed VSCode 1.137.0 bundle inspection found that
`workbench.action.openEditorAtIndex` takes a zero-based number, reads
`activeEditorPane.group.getEditorByIndex`, and passes the selected EditorInput
to `editorService.openEditor`. It does not accept a Tab or target group argument.
The second-through-eighth group focus commands use ordinal groups and may create
a group at the edge. These are preliminary source findings, not an approved
solution: verify the complete paths, including focus from a terminal, preview
behavior, RPC races, group identity and limits, against installed source.

## Done when
- All listed types have working bounded activation, not merely non-null tokens.
- Establish editor-grid terminal behavior and remove the current exclusion if
  needed to satisfy the human's editor-list requirement.
- Exercise missing/mismatched slots, same-name replacement, duplicate resources,
  reordered groups, pending native commands, observed focus loss and overlapping
  requests through inert seams. Do not require an atomic workbench check.
- Follow the human's accepted best-effort contract: `(index, name)` is sufficient;
  stop if the current slot's name differs. No workbench injection or additional
  concurrency model is needed. Native navigation may visit intermediate tabs.
- Update current-state spec, comments, fixtures and all affected consumers.
- Source-verify framework decisions and preserve the bounded wire protocol.
- Automated checks pass; carry exact VM acceptance needs to all-editor-delivery-k18.

## Notes
Graph startup failed in the creating session due to an incompatible active
generation; no graph coverage established. Reattempt startup then source fallback.
Do not reuse companion 1.3.0 identity for delivered changed bytes. Delivery owns
the final version/build/install and isolated real-editor matrix.

## Decomposition

The positional command has a workbench-side identity gap and returns before
editor loading completes. This requires a contract decision before dispatch
implementation. tab-activation-source-evidence-k19 records and replays the
installed handler; tab-activation-contract-k20 resolves the supported mechanism
and any human trade-off; all-tab-dispatch-k21 implements that decision. The
accepted completion criteria above remain this node's obligations.

## Settled design

tab-activation-contract-k20 incorporates the human's explicit relaxation of the
race requirement and position/name identification rule. Read the current-state
spec's decisions 1, 2 and 4. Use fixed group-local navigation, not
`openEditorAtIndex`: the latter can choose a duplicate in another group under
`revealIfOpen`, and does not await loading. All types receive tokens; immutable
selectors and the original cleanup Tab share the existing editor token entry.
Keep the basic worker bounded and do not compare public input-wrapper identity
on activation. Ordinary native focus/preview effects are documented in the spec.
