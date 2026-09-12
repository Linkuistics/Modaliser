# provider-accessibility-targets-k37


## Goal
Resolve the accessibility-discovery uncertainty and preserve the native control
evidence at a reviewable boundary, while giving the human's Integrated Browser
priority its own task before further notebook work.

## Context
Decomposed from provider-focus-remedy-k34. Consume the existing provider focus
diagnosis and baseline. The human's new priority concerns VSCode's Integrated
Browser; no browser fixture has been tested by this child.

## Done when
- Establish whether a supported native accessibility activation exposes live
  notebook-diff content targets in an owned clone, and record the instrument,
  target attributes, source evidence and limitations.
- Preserve the native next-change keyboard control and distinguish target
  discovery from a demonstrated focus action or delivered overlay remedy.
- Update the current-state acceptance scope for Integrated Browser. Externalize
  its design ahead of remaining provider work, retaining the unresolved notebook
  target/selection-handoff design as live work.
- Verify the final read's immutable subjects and stop only the owned clone.

## Notes
This child does not implement or certify a focus remedy. The original k34
contract remains with its node and notebook-focus-handoff-k39.

## Decisions (running log)

- Electron's documented AXManualAccessibility activation succeeded in the owned
  clone. A subsequent direct AX read exposed the Notebook Text Diff list and
  original/modified cell text areas, where earlier ordinary snapshots exposed
  only the shell. AXDOMClassList carries live ancestry. This proves discovery,
  not a focus action or a stable group-to-peer mapping.
- Native Show Next Change followed by Shift-Right leaves `;2C` in the terminal.
  Its list selection is not cell keyboard focus. No AX focus/click trial ran.
- The human identified Integrated Browser as the priority and said they do not
  use notebooks. Insert integrated-browser-focus-k38 before the provider subtree;
  retain notebook work later without claiming it was rejected or completed.
- For Integrated Browser, the human requires arrow-key scrolling of the content
  after selecting its editor panel. Replace the proposed field/element probe
  with visible viewport scrolling; text selection does not establish that use
  case. Record this definition in the spec and the priority leaf.
- Use source reads and a frozen live AX observation as evidence for this narrow
  discovery result. A formal model or a second reader cannot establish live
  keyboard delivery; that remains an explicit acceptance obligation for the
  next design, with no new architectural focus guarantee asserted here.
