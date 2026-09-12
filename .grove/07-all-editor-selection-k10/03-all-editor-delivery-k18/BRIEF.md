# all-editor-delivery-k18 — brief


## Goal
Verify the all-type editor selection fix in an owned testanyware clone and
deliver a uniquely versioned companion through the retained installation flow.

## Decomposition

The human's priority is VSCode's Integrated Browser, and they do not use
notebooks. `integrated-browser-focus-k38` establishes its real unknown input
and passing page keyboard focus through the unchanged overlay adapter, including
already-selected, hidden/shown and closed/recreated content. Fresh terminal stdin
controls verify starting focus; five Down keys then move the page 200 pixels
without further focus actions or new terminal bytes. Both native controls pass.
No browser remedy or planning leaf is needed. k25 repeats this acceptance on
final delivery bytes; k24 retains browser split-group/window checks. See
`docs/research/integrated-browser-focus.md`.
For this browser, keyboard focus means that arrow keys scroll the page's
content for reading after selecting editor panel X. Page element or text
selection is not required and is not the acceptance probe.

The clean golden image requires fresh editor/app setup, and the matrix spans
independent provider and group/preview fixtures. editor-overlay-acceptance-k22
establishes the core native kinds and reproducible setup;
provider-editor-acceptance-k23 covers provider-backed kinds;
editor-group-acceptance-k24 covers groups, previews and stale selectors;
companion-editor-installation-k25 reconciles the whole matrix and delivers a
fresh version. Each acceptance leaf owns and stops its own isolated clone.

provider-editor-acceptance-k23 decomposed after its first provider baseline:
`provider-editor-baseline-k30` records correct custom/notebook/notebook-diff
selection, passing notebook cell focus, a notebook-diff focus failure reproduced
with native commands and restored by a cell click, and an inconclusive custom
image keyboard probe despite observed inner DOM focus. See
`docs/research/provider-editor-acceptance.md`. `provider-editor-focus-k31`
owns independent custom keyboard checks and the retained notebook results;
`provider-loading-observation-k32` owns measured loading and final provider
acceptance. During k38 the human requested verifying focus detection, revisiting
earlier assumptions and pruning. Notebook handoff design k39 and implementation
k35 are abandoned; k34 closes with k37's native AX discovery preserved.
Notebook-diff's actual native cell-focus failure remains documented and its
remedy is outside this delivery. Notebook row-selection coverage remains.
Custom's earlier Page Down probe was inconclusive, not a demonstrated defect;
k36 proceeds independently and k32 measures command/API timing without a remedy
dependency or a 100 ms content-readiness requirement. k23 remains live.

k40's discriminating Space-scroll trials now show three hidden-image overlay
no-effect outcomes alongside already-selected/reselected passes and one passing
selection after both tabs were reset. Custom acceptance remains incomplete;
k36 decomposes into evidence k40 and diagnosis/handoff design k41. See
`docs/research/custom-editor-keyboard.md` for controls and attribution limits.
No production change or host delivery occurred; the owned clone is stopped.

webview-initial-focus-k26 resolved the release-notes acceptance question through
native reproduction, focus/load tracing and the human's explicit decision in
webview-native-focus-acceptance-k29: "Accept this release-notes limitation and
continue delivery (Recommended)". Correct saved group/slot/name selection
remains required. The observed native loss of immediate inner keyboard focus
when Release Notes creates or recreates its webview is accepted; a later
explicit native Focus Active Editor Group action may be needed. This exception
supplies no evidence for other webviews or editor types; their focus requirements
and the separate notebook scope decision stand above.
No supported automatic recovery was established or added. See
docs/research/webview-focus-recovery.md and docs/research/webview-initial-focus.md.
Text, text-diff and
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
- Drive the actual overlay action and verify the saved group/slot/name and
  keyboard focus, retaining the accepted Release Notes controls and the separate
  notebook-diff cell-focus limitation above. Include duplicates with
  `revealIfOpen` both enabled and disabled, empty groups and more than eight
  groups. Ordinary previews stay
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
using the real Integrated Browser fixture now established by k38. Other
unobserved kinds remain unproved by mocks. Prove each claimed terminal start
with fresh key input; a remembered active-terminal flag or unchanged old text
does not establish focus.

## Agreed test seams

During provider-editor-acceptance-k23 the human broadened the permitted focus
remedies: "It would be acceptable to move the mouse and click when focusing on
editor panels, if that would fix the focus issue." Provider focus work may
therefore investigate a targeted pointer/click remedy. This supersedes the
earlier no-body-click production restriction where it applies, but does not
waive keyboard-focus acceptance or authorize host GUI testing. Preserve native
controls as distinct evidence and leave the bounded Release Notes exception
intact unless a verified remedy changes its treatment.

k29 retains the existing inert extension seams for dispatch/sequencing and the
actual overlay in an owned TestAnyware clone for native behavior. For Release
Notes, retain never-body-clicked and recreated-webview cases, native-navigation
controls and discriminating keyboard probes. Record correct saved group/slot/name
selection, any accepted initial focus failure, and successful later explicit
native group focus on the visible webview separately. No body click is a
substitute for that later native-focus control. k25 must apply this distinction
to its final delivery bytes; k23/k24 and the rest of k25's matrix remain live.
The exception supplies no general native-focus waiver and no production retry
or readiness mechanism.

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
