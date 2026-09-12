# integrated-browser-focus-k38


## Goal
Establish that selecting VSCode's Integrated Browser through the actual overlay
lets arrow keys scroll its page content for reading, and specify the smallest
verified remedy for any failure. This is the human's priority editor type.

## Context
The human clarified during provider-focus-remedy-k34: "I don't use notebooks
at all, my prime concern is browser panels in the editors", then identified
"VSCode's integrated browser". Do not substitute Simple Browser, a preview
extension, Release Notes, or a notebook fixture for this editor.

The human further clarified: "focusing doesn't mean actually selecting an
element on the page". Their primary use case is "focus on editor panel X" then
"scroll the content to read it", requiring arrow-key focus. Do not choose a
form field, activate a page control, or select text as the success condition.

Consume the current window-parts spec and all-tab activation source evidence.
`docs/research/provider-accessibility-targets.md` records an optional native AX
discovery path, not an implemented remedy or Integrated Browser evidence.
The prior Release Notes exception remains specific to Release Notes.

## Done when
- Pin the installed Integrated Browser input kind, native focus implementation
  and relevant commands against the manifest minimum and tested editor source.
  Identify the input through the actual extension API; do not infer it from
  its browser appearance or a null resource path.
- In an owned TestAnyware clone, use the actual overlay from terminal-panel
  starting focus to select a real Integrated Browser editor tab. Use a local
  fixture page with enough ordinary reading content to scroll. After selection
  completes, press arrow keys and observe the page viewport move, with no intermediate
  body click, Tab traversal, element selection or additional focus command.
  A control-focused caret or text selection is not a substitute; distinguish
  page scrolling from focus in the browser address bar, terminal and workbench.
  Include an already-selected browser tab and selection after hiding/reopening
  its content; retain native-navigation controls and immutable subjects.
- Establish what works before adding a remedy. If it fails, verify a supported
  native operation or live semantic target and specify sequencing, saved
  peer/group/slot/name checks, focus-loss cancellation, split-group/window
  ownership, unavailable/loading targets and inert test seams. No guessed
  universal coordinate, debugger-based production reach, or settings changes
  to make listing work. Pointer movement/clicking is already authorized.
- Record the current-state contract and concrete acceptance cases. Externalize
  any needed implementation through a planning leaf inserted ahead of
  provider-editor-acceptance-k23, so notebook work does not run before the
  browser remedy. If unchanged overlay behavior passes, hand the evidence and
  final-byte repeat requirements directly to companion-editor-installation-k25.
- Stop only the clone this task owns. Host installation/versioning stays k25;
  the user's editor and desktop are never the test environment.

## Notes
The existing inert extension adapter is the first automated seam. Native GUI
behavior requires an owned clone. Scope expansion is lazy: do not solve every
browser/preview provider or notebook focus before delivering this browser case.
