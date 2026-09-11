# all-editor-delivery-k18 — brief


## Goal
Verify the all-type editor selection fix in an owned testanyware clone and
deliver a uniquely versioned companion through the retained installation flow.

## Decomposition

The clean golden image requires fresh editor/app setup, and the matrix spans
independent provider and group/preview fixtures. editor-overlay-acceptance-k22
establishes the core native kinds and reproducible setup;
provider-editor-acceptance-k23 covers provider-backed kinds;
editor-group-acceptance-k24 covers groups, previews and stale selectors;
companion-editor-installation-k25 reconciles the whole matrix and delivers a
fresh version. Each acceptance leaf owns and stops its own isolated clone.

Core acceptance exposed an unproved first-focus outcome for the release-notes
webview. webview-initial-focus-k26 now owns diagnosis and recovery. Its diagnosis
reproduces failure with native navigation and fresh native tab clicks; immediate
extra group focus did not fix it. webview-focus-recovery-k28 traced the native
focus/load failure without establishing a supported automatic recovery.
webview-native-focus-acceptance-k29 owns explicit human acceptance treatment;
no keyboard-focus exception is accepted. See docs/research/webview-focus-recovery.md.
See docs/research/webview-initial-focus.md. Text, text-diff and
editor-grid terminal keyboard probes passed; a webview that had previously
received a body click also passed. See docs/research/editor-overlay-acceptance.md.
This is partial acceptance only, with no host delivery or fresh version yet.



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

## Implementation handoff

all-tab-dispatch-k21 implements `vscode-extension/src/editorActivation.ts`, bound
by `extension.ts` and exercised unchanged with inert services. `focus-editor`
now resolves immutable selectors stored beside the original cleanup Tab. Every
input kind receives a token, including terminal tabs; terminal rows remain
independent. An unchanged second `parts` call reuses tokens; changed selectors
are pruned and reminted. Old cleanup tokens never close same-name replacements.

The adapter uses group-local next/previous tab navigation, traverses group
identities using next-group navigation, and explicitly focuses already-selected
tabs. It keeps one native command pending and the latest waiting request. A
100 ms observation window starts only after command settlement; neither events
nor that timeout release a pending load. Focus loss from enqueue onward cancels
further work even if focus returns before the request reaches the worker.

The manifest still carries 1.3.0 because this leaf owns the fresh delivery
identity. No changed bytes were installed and no GUI was driven by k21. Measure
traversal latency and whether real API updates fit the observation window, in
addition to the existing matrix. Terminal-panel keyboard focus, native previews,
provider loading and auxiliary/group geometry remain real-editor evidence needs.
