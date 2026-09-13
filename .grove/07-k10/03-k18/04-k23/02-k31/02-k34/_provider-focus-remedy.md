# provider-focus-remedy-k34 — brief

## Goal
Preserve the completed notebook target discovery and close the unneeded
cell-focus remedy path under the human's revised delivery scope.

## Context

The human prioritizes VSCode's Integrated Browser, does not use notebooks, and
asked during k38 to verify focus detection, revisit working/failing assumptions,
and prune unnecessary future work. Fresh terminal stdin controls and page
scrolling establish that the browser needs no remedy. Notebook cell-focus
remediation is removed from this delivery; it is not scheduled later work.
Consume `docs/research/provider-focus-diagnosis.md`, the k30 baseline, and
`docs/specs/vscode-window-parts.md`. The installed NotebookTextDiffEditor inherits
an empty focus method. Current Scheme selection is a one-way peer notification;
the host cannot know when native selection has settled. Initial TestAnyware AX
snapshots exposed no cell target. k37 subsequently established direct native
AX discovery after activation, but did not test a focus action or handoff.

## Done when
- Retain k37's native AX discovery and its unproved action/handoff boundary.
- Record the actual notebook-diff native focus limitation without claiming a
  remedy or an exhaustive rejection of every native alternative.
- Prune k39 and downstream k35 on the human's pruning request, and promote the
  revised scope to k31 and the delivery chain. Preserve notebook row selection.
- Retain the stopped-clone and immutable-subject evidence. Reopen remedy design
  only for a new user requirement or demonstrated need in an in-scope editor.

## Notes
The human already authorizes mouse movement/clicking editor panels. Do not ask
for that permission again. All GUI experiments belong in owned clones, never
the host. Do not change user editor settings merely to make listing work. A
manual control demonstrates feasibility, not delivered overlay behavior.

## Decisions (running log)

- Use the owned, explicitly pinned TestAnyware clone `provider-remedy-k34` for
  native-command and accessibility feasibility controls. No host GUI testing.
  The graph CLI cannot start because an incompatible active generation exists;
  no project, generation or coverage was established. Use bounded source reads
  without stopping other sessions.

- Direct AXManualAccessibility activation exposes notebook-diff cell text
  areas in the owned clone. This is target discovery, with no AX focus/click or
  completion-handoff proof. The native next-change control still sends keys to
  the terminal. See `docs/research/provider-accessibility-targets.md`.

## Decomposition

`provider-accessibility-targets-k37` delivered the bounded discovery evidence.
`notebook-focus-handoff-k39` and downstream `provider-focus-remedy-k35` are
abandoned under the revised scope; their original contracts remain in their
terminal leaves. This closes provider-focus-remedy-k34 by removing the rejected
remedy work, not by claiming that discovery delivered keyboard focus.
`docs/research/integrated-browser-focus.md` records the audit and browser proof.
k31 retains independent custom-editor acceptance, and k32 retains loading
measurement; neither requires a notebook mechanism.
