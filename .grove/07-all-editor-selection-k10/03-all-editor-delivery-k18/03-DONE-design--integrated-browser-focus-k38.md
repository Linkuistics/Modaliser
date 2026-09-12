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

## Decisions (running log)

- Use the real Integrated Browser, a loopback reading fixture that observes
  scroll/key events without steering focus, and the unchanged all-type adapter.
  Its actual public tab input is `undefined` on Code 1.137.0; no exported
  `TabInput` class matches it. Native source calls this UnknownInput.
- The human challenged the starting-focus evidence: "Maybe you should verify
  your focus detection?" Strengthen it with a visible terminal stdin recorder
  immediately before each overlay action and an arrow-key negative control.
  Active terminal/tab flags and unchanged old text do not prove keyboard focus.
- The human also requested revisiting earlier working/failing assumptions and
  pruning future work made unnecessary by corrected evidence. Audit those
  premises against actual keyboard effects and the reading/scrolling goal;
  do not carry speculative remedy work forward as an established need.
- Fresh terminal stdin controls and page event/viewport evidence establish all
  three browser overlay cases (already selected, hidden, closed/recreated) and
  both native controls with unchanged guest subjects. Each five-Down-arrow
  probe moved the page 200 pixels and sent no additional bytes to the terminal.
  Retain the unchanged adapter; no browser focus remedy or planning leaf is
  needed. k25 must repeat on final delivered bytes.
- On the human's pruning request, remove the scheduled notebook handoff/remedy
  leaves k39/k35 from this delivery; retain their actual native limitation and
  notebook row-selection coverage. Custom focus was not demonstrated broken:
  k36 is independent acceptance, and k32 measures selection progress rather
  than waiting for an unselected notebook remedy or a 100 ms content-load bound.
- The single fresh-context evidence audit was integrated: retain actual
  notebook-diff key failures and Release Notes controls; distinguish the relevant
  notebook cell editor from renderer iframe focus; remove custom/loading remedy
  dependencies and stale claims that native AX discovery was untested. Reconcile
  the earlier body-click restriction with the already granted pointer permission.
- Durable evidence and current contract are in
  `docs/research/integrated-browser-focus.md` and the window-parts spec. The
  observation verifier passes all five trials; 141 guest files and 58 local
  inputs are unchanged, with all 33 installed companion files matching the
  compiled source payload. The owned clone is stopped. No production change,
  new protocol/seam, formal model or ADR is needed for this scoped acceptance
  and rejected delivery branch; final versioning/install remains k25.
- Final reconciliation passes: diagnostic syntax and the observation verifier
  pass, all 198 checked local document links resolve, and no production file
  changed. k39/k35 are marked ABANDONED in place. k34 has no live leaf; its
  revised scope and retained evidence are promoted through k31/k23/k18/k10/root.
  k36/k32/k24/k25 remain live for their independent acceptance and delivery work.
