# webview-initial-focus-k26 — brief


## Goal
Resolve the unproved keyboard-focus outcome for a newly opened, never-clicked
release-notes webview before treating webview acceptance as complete.



## Context
Read docs/research/editor-overlay-acceptance.md and its evidence directory.
editor-overlay-acceptance-k22 selected the correct saved row, but the initial
Tab probe went to Chat and Page Down did not scroll. Clicking the native tab
also did not make Page Down scroll. Clicking the webview body then using Tab
focused an internal link; after that, F6/k from terminal focus followed by Tab
focused the next internal link. k27/k28 subsequently reproduced the native
failure and traced the lost focus across recreation; the precise Chromium
event that removes focus remains unobserved. The accepted treatment is below.

## Done when
- Reproduce with a newly opened release-notes webview in an owned testanyware
  clone. Compare overlay navigation, native navigation/focus command, tab-click
  and body-click controls, using discriminating keyboard probes and sufficient
  observation time. Check actual TabInput kind rather than inferring from null
  path alone; the protocol does not expose kind.
- Determine whether initial DOM focus, VSCode's native focus behavior, the
  overlay handoff or test input/observation timing explains the difference.
- Fix any implementation defect within the accepted native group/slot/name
  contract, with relevant automated regression and real-editor checks. A native
  limitation needs durable evidence and explicit acceptance treatment, not a
  silently weakened keyboard-focus criterion.
- Record source citations, versions, reproducible controls and outcomes. Stop
  only the owned clone. Keep host delivery with k25.

## Notes
## Decomposition
webview-focus-diagnosis-k27 establishes the reproducible native focus failure
and discriminating keyboard/DOM controls. webview-focus-recovery-k28 captured
native focus/load ordering and the missing public readiness boundary; no
supported automatic recovery was established. webview-native-focus-acceptance-k29
records the human's explicit acceptance of the observed Release Notes limitation
and instruction to continue delivery. See docs/research/webview-focus-recovery.md
for original-byte controls, guest traces, source correspondence and the accepted
treatment, and docs/research/webview-initial-focus.md for the overlay controls.

## Accepted treatment and test seams

The human answered: "Accept this release-notes limitation and continue delivery
(Recommended)". The built-in Release Notes tab must still be selected at the
saved group/slot/name, but native recreation may leave its contents without
immediate keyboard focus. A later explicit native Focus Active Editor Group
action on the visible webview is accepted. The exception is confined to this
observed Release Notes behavior; the other editor and VisualJJ focus requirements
remain in force. It changes acceptance, not the runtime implementation.

The agreed seam retains the actual overlay in an owned TestAnyware clone,
native-navigation controls and discriminating keyboard probes, including a
never-body-clicked/recreated webview and later native refocus. The k27/k28
evidence establishes the bounded native failure and later recovery; both owned
clones were stopped. No extra diagnosis or automatic workaround is required by
this decision. The current spec records the exception, the parent delivery
brief carries these controls, and k25 retains final-byte verification, fresh
identity and installation. This closes this node's scope; it does not complete
the remaining all-editor delivery matrix.
