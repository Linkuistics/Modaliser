# custom-native-permission-lifecycle-recorder-k214 — brief

## Goal
Deliver an independently runnable lifecycle monitor plus immutable recorder and
offline reader with coherent archives and rejecting controls (k192 items 3/4).

## Done when
Implement the independent guest-local monitor recording activation/window/process
events, PID/start identities, 100 ms frontmost samples and sequence/error reports.
Build it without driving a guest; synthetic departure/return, launch/exit, missing
interval and replacement controls must exercise its offline reader. Actual setup
positive controls remain required before native admission.
Implement independent immutable compressed snapshots with exclusive unique refs,
compressed/decoded lengths/digests and overlap checks for both 512-row streams.
Separate setup/measurement/cleanup archives. Check complete worker intervals:
pendingAtEnd=false AND each native delivery joins raw finish and causal return;
reject occupied/unmatched and raw-first/causal-second tails even after a qualified
pair. Never trim, extend the cap or append cleanup to complete a window. Preserve
and revalidate the k203 strict oracle/exact-method controls. Publish executable
writer/reader controls, immutable receipts and dependency inventory. No guest.

## Decisions (running log)

The combined native event monitor and archive/worker-interval reader exceeds one
focused session. The existing recorder checks only compressed identity; k203
already supplies the strict causal oracle and revalidates with all 12 control
programs. Deliver a complete independently runnable archive writer/reader with
its controls first, then the native monitor consuming it. Preserve all original
conditions, no guest allowance changes, and no native admission.

## Decomposition and handoff

k219 delivers the independently runnable compressed phase archive writer/reader
and full-worker interval checks. Consume tools/archive/ARCHIVES.md and revalidate
tools/archive-k219/ using tools/archive/controls.mjs --verify, all beneath
docs/research/custom-permission-row-evidence. The copied strict oracles are
unchanged; all-deliveries completeness adds its own conservative time bounds.
k220 owns the guest-local native lifecycle monitor plus its actual offline
archive consumer, build, synthetic controls and full original k214 rollup.
Actual setup positive controls remain prerequisites to native admission.
Every original condition above remains binding; this node stays live.
