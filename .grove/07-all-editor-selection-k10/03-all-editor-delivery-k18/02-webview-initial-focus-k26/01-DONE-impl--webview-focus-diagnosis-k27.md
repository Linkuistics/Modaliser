# webview-focus-diagnosis-k27


## Goal
Deliver a reproducible diagnosis of the initial release-notes focus failure,
including actual input kind, native controls and the keyboard/body distinction.



## Context

## Done when
- Owned-clone evidence compares overlay and native navigation, fresh tab clicks,
  explicit native group focus and body-click keyboard controls.
- Record versions, source evidence, probe limitations and remaining recovery work.
- Stop the owned clone; make no host delivery or claim of webview acceptance.

## Notes
See docs/research/webview-initial-focus.md and its adjacent evidence directory.

## Decisions (running log)
The failure also occurs with native next-editor navigation after a ten-second
wait. Treat this as a native webview focus/recreation problem, not an established
overlay-only defect. The exact lost-focus event remains to be isolated.

A guest-only experiment issuing immediate explicit group focus after navigation
still failed. Restore it rather than shipping an unproved extra command or timer.
The original leaf now owns diagnosis followed by webview-focus-recovery-k28;
keyboard-focus acceptance remains open until a verified recovery or explicit
human acceptance of a native limitation.
