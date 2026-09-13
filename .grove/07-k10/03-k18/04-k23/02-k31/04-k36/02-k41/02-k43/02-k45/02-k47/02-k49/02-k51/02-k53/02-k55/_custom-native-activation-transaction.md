# custom-native-activation-transaction-k55 — brief

## Goal
Establish the smallest live handoff from companion editor selection to native
image focus in Modaliser, with repeated actual-overlay keyboard delivery.

## Scope decision
The human removed crash recovery from Modaliser during k91: "We don't need any
crash recovery for modaliser - that is way over-engineered!" Use in-memory state
for current invocations. Do not build an executor database, persistent arming,
recovery receipt/history, boot epochs, registration, storage repair or proofs
of safe continuation across a crash/restart. A later explicit selection is new.
See `docs/adr/editor-actions-use-live-state.md` and the rewritten current
`docs/specs/vscode-native-editor-transaction.md`.

## Context
The native target, linked-content, peer/window and public-group observations
remain useful. k54 established that native work belongs in Modaliser's existing
permission context; a helper launched by the companion needed extra permission.
k115 composes those observations in a serial, single-group automatic overlay
experiment with repeated trusted Space/scroll/zoom/terminal checks. See
`docs/research/custom-native-overlay-proof.md`. This is not a delivered fix or
the wider live-operation contract; k116 retains that design and acceptance work.
The earlier durable transaction/storage proposals and their models are retained
as rejected research; their completion criteria no longer bind this node.

## Done when
- Keep the originating peer/group/slot/name and accepted best-effort selector
  contract through the live operation; revalidate before another effect.
- Choose and demonstrate a small in-memory request/completion handoff using the
  existing activation and inert host seams. Retain pending calls in their live
  worker, cancellation, latest waiting selection and stale-callback rejection.
- Demonstrate repeated hidden/shown, already-selected and recreated image
  scrolling from fresh terminal input through the actual overlay, with trusted
  Space, unchanged zoom, no new terminal bytes and separate original/native
  controls. Cover duplicates, reorder/nested groups, other windows, replacement,
  hidden UI and missing/mismatched observations.
- Use finite native observation/traversal limits separately from command
  settlement and the 100 ms API-progress window. No readiness sleep or unbounded
  retry; failures stop the current selection. No crash/reboot recovery matrix.
- Update the earned current contract and add implementation planning only after
  the handoff works end to end. Use and stop only an owned TestAnyware clone.

## Remaining work
custom-native-transaction-overlay-k57 owns these live design and acceptance
conditions, including any ordinary AX-return or command-settlement clarification
needed by the actual experiment. The recovery-specific k62/k63 investigations
and all unfinished k65 storage/recovery work are abandoned on the human's scope
decision. Their completed predecessor leaves remain historical work, not adoption
prerequisites. No missing recovery requirement is to be re-leafed at node close.

Browser reading controls, notebook row selection and the withdrawn notebook
cell-focus remedy retain their separate scope. k32 owns loading measurement;
k25 owns versioned installation and final-byte acceptance. This node remains live.
