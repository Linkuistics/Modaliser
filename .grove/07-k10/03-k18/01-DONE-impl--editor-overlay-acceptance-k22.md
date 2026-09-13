# editor-overlay-acceptance-k22


## Goal
Establish real overlay selection of text, built-in webview, text diff and
editor-grid terminal tabs, including terminal-panel starting focus.



## Context
Deliverable: docs/research/editor-overlay-acceptance.md and adjacent evidence.
The parent acceptance remains live where this first slice records a finding.

## Done when
- Use an owned pinned macOS testanyware clone and stop it afterward.
- Exercise the actual editor listing, including an already-selected text tab
  from terminal focus, webview, text diff and editor-grid terminal selection.
- Record saved slot/name, final active tab and harmless keyboard-focus evidence;
  verify the editor-grid terminal also appears in the terminal listing.
- Preserve reproducible guest setup and source/build identity for later cases.
  Distinguish source-under-test from a released/host-installed version.

## Notes
Provider-backed custom/notebook cases belong to provider-editor-acceptance-k23;
group/preview/race cases belong to editor-group-acceptance-k24; versioning and
host installation belong to companion-editor-installation-k25.

## Decisions (running log)

The clean golden image contains neither VSCode nor Modaliser. The full matrix
requires independently prepared provider, group, and preview fixtures in
addition to installation. Decompose at those acceptance seams; this session
owns the basic native kinds and a reproducible setup. Graph startup failed with
an incompatible active generation; use bounded source reads without stopping it.

Reuse the installed k15 app as the guest overlay host and load the freshly
compiled companion in a guest-only extension directory. Its manifest still says
1.3.0; identify these development bytes by digest, never as the released 1.3.0
payload. No new version or host installation belongs to this acceptance slice.

Core text, text-diff and editor-grid-terminal keyboard probes passed. Release
notes selected the correct tab, but keyboard focus only passed after an explicit
body-click control. This is an acceptance finding, not an established adapter
bug or an accepted native exception. webview-initial-focus-k26 owns resolving it
before provider/group acceptance and final delivery; the parent remains live.
