# all-editor-delivery-k18


## Goal
Verify the all-type editor selection fix in an owned testanyware clone and
deliver a uniquely versioned companion through the retained installation flow.



## Context
Consume all-tab-activation-k17 and notebook-selection-races-k16, the parent
acceptance criteria, and `docs/research/visualjj-sidebar-delivery.md` for the
previous build/install and VM workflow. The root brief forbids host GUI testing.

## Done when
- Use an owned, pinned testanyware clone; stop only that clone afterward.
- Real-editor checks cover webview, text diff, notebook diff, custom, notebook,
  unknown kinds available in the installed editor, editor-grid terminals,
  duplicate resources in different groups, changed tab/group order, closed
  targets, preview preservation, selection from a terminal and another window.
- Drive the actual overlay action and verify keyboard focus and unchanged tab,
  group, preview and window identity, not just command calls or screenshots.
- Fix failures and rerun relevant checks. Record versions, reproducible steps,
  evidence and any residual race limits without presenting fakes as GUI proof.
- Assign a fresh companion identity; build/install through the retained workflow,
  verify installed bytes, and leave host Modaliser/VSCode restart to the user.
- Reconcile spec and parent brief with delivered behavior; all parent criteria
  must be covered before closing all-editor-selection-k10.

## Notes
