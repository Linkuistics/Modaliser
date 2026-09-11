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
focused the next internal link. The root cause is not established.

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
owns the explicit human acceptance decision. See docs/research/webview-focus-recovery.md
for original-byte controls, guest traces and source correspondence.
See docs/research/webview-initial-focus.md. The diagnosis does not close the
keyboard-focus criterion, and no native-focus exception has been accepted.
