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
- Drive the actual overlay action and verify final keyboard focus and the saved
  group/slot/name, including duplicates with `revealIfOpen` both enabled and
  disabled, empty groups and more than eight groups. Ordinary previews stay
  previews; record native transient-preview normalization with previews disabled
  and normal group restoration separately. The human accepts race conditions and
  native traversal can visit intermediate tabs.
- Fix failures and rerun relevant checks. Record versions, reproducible steps,
  evidence and any residual race limits without presenting fakes as GUI proof.
- Assign a fresh companion identity; build/install through the retained workflow,
  verify installed bytes, and leave host Modaliser/VSCode restart to the user.
- Reconcile spec and parent brief with delivered behavior; all parent criteria
  must be covered before closing all-editor-selection-k10.

## Notes

Follow tab-activation-contract-k20 and the current spec rather than the earlier
universal no-substitute criterion. A saved slot/name mismatch stops; same-name
replacement is a match. Verify a tab already selected from a terminal-panel
starting focus, editor-grid terminals in both listings, and an unknown-kind case
only when a real fixture is available (keep fake-only coverage labelled).
