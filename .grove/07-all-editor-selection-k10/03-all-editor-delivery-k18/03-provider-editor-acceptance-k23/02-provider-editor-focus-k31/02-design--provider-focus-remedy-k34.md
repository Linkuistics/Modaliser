# provider-focus-remedy-k34

## Goal
Establish a supported, target-aware provider focus remedy and its sequencing
contract so implementation can deliver notebook-diff keyboard focus reliably.

## Context
Consume `docs/research/provider-focus-diagnosis.md`, the k30 baseline, and
`docs/specs/vscode-window-parts.md`. The installed NotebookTextDiffEditor inherits
an empty focus method. Current Scheme selection is a one-way peer notification;
the host cannot know when native selection has settled. Initial TestAnyware AX
snapshots expose no cell target, even after toggling screen-reader mode, but
Chromium AX activation/direct AX queries have not been tested.

## Done when
- Verify candidate native focus operations or a targeted pointer remedy against
  the installed and manifest-minimum source. Establish a real target in an owned
  TestAnyware clone; source speculation alone does not settle feasibility.
- Specify how selection completion reaches the pointer owner, or how a verified
  native remedy avoids that handoff. Preserve originating peer/group/slot/name,
  focus-loss cancellation and serialized activation semantics.
- For a click, derive a live content target from layout and semantics; account
  for split groups, scrolling/collapsed or empty content, hidden/recreated panes,
  owning window and user focus changes. No universal guessed panel coordinate.
- Specify inert default seams for outward native reach, and what happens when
  no trustworthy target is available. Do not silently call selection-only success
  keyboard-focus success or broaden the Release Notes exception.
- Update the current-state design/spec where the decision settles; pass concrete
  implementation and acceptance cases to k35. Retain source and GUI evidence,
  immutable subjects, and stop only the owned clone.

## Notes
The human already authorizes mouse movement/clicking editor panels. Do not ask
for that permission again. All GUI experiments belong in owned clones, never
the host. Do not change user editor settings merely to make listing work. A
manual control demonstrates feasibility, not delivered overlay behavior.
