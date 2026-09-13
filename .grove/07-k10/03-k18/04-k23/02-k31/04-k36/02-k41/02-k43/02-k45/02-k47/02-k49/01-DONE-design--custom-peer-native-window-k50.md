# custom-peer-native-window-k50


## Goal
Establish whether a marker created by the actual originating companion through
the public status-bar API can identify its native owning window, including a
second window and marker removal/replacement. Record the supported surface and
its limits without claiming a public-group join or automatic image focus.



## Context
Consume the native reference samples in
`docs/research/custom-image-native-association.md`. The existing selected native
tab cannot identify the active public group: each split retains a selected tab,
and the native tree flattens the group's active container. The peer itself must
supply the missing cross-process observation rather than relying on titles.

## Done when
- Verify the public status-bar identifier route against pinned source and the
  declared minimum. Exercise a guest-only actual-companion variant, preserving
  original bytes and input hashes.
- Native records distinguish two companion peers/windows even when editor
  names match, follow marker removal and renewal, and refuse absent, ambiguous,
  stale or background-window candidates. No focus action is needed for this
  observation experiment.
- Record the result and limitations in durable evidence and the current spec.
  Keep group/selector association, automatic overlay delivery and bounded
  ownership with the remaining design leaf.
- Stop the owned, pinned `custom-rendezvous-k49` TestAnyware clone. Leave host
  runtime and installations untouched.

## Notes
The status bar is an experiment, not an adopted product requirement. User-hidden
UI, auxiliary windows and framework-specific native identifiers must be treated
as limitations until measured. Original editor activation remains unchanged.

## Decisions (running log)

- The actual guest companion creates a status-bar item from its allocated peer
  socket basename plus a local serial. Public `StatusBarItem.id` is prefixed with
  the extension identity by both checked Code sources and becomes the native
  `AXDOMIdentifier`. No title, path display, geometry or foreground coincidence
  chooses the marker. Keep this a bounded observation experiment; no shipping
  status item or native action is adopted.
- Early native accessibility activation returns `-25204`; the subsequent tree
  contains only 12 nodes and no marker, with a launcher timeout. Re-enabling
  against ready Code returns 0. A completed native sample then matches the exact
  marker in its window. Preserve the first reading as an excluded setup sample,
  not evidence that a fully exposed tree lacks the item or that the timeout was
  caused by traversal cost.
- Six completed samples distinguish the two identically titled native windows,
  foreground modal absence, explicit item hide/show and replacement. The second
  marker changes from serial 1 to 2 and the obsolete ID disappears; the first
  peer's marker remains. The public creation API is supported, while its native
  identifier rendering is source-verified behavior requiring compatibility
  checks. Keep it a candidate, with group binding and shipping lifecycle open.
- All 69 named host inputs and 47 guest inputs agree before/after. The evidence
  verifier passes six rows and eleven mutation controls. The owned clone stops
  successfully. No image focus effect or production protocol is asserted;
  the current spec and `docs/research/custom-peer-native-window.md` record that
  boundary. The native/peer launcher timeouts remain excluded observations.
- The single fresh-context adversarial review inspected the raw records,
  brackets, launcher results, variant provenance and mutation controls and found
  no material issue within the stated observation contract. No second reviewer
  or review leaf is needed for this bounded result; the remaining group/focus
  design stays with k51.
