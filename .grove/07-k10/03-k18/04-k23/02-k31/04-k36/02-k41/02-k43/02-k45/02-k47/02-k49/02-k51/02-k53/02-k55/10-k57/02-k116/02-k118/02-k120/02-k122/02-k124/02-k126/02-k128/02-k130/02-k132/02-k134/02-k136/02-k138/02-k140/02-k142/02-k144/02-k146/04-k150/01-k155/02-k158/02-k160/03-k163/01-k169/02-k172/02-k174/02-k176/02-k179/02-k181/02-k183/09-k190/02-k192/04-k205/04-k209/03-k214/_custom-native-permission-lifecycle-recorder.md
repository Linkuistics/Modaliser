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

## k214 reconciliation

k219 and k220 deliver the original offline lifecycle/recorder goal. The complete
condition map is in tools/lifecycle/LIFECYCLE.md, alongside the built native
collector, streaming lifecycle archive adapter and composed offline checker.
Consume tools/lifecycle-k220/result.json and replay with tools/lifecycle/controls.mjs
--verify. These paths are beneath docs/research/custom-permission-row-evidence.
The final evidence includes 19 Node tests and 10 built-encoder archive cases;
k219/k203 revalidate without modification. Acquisition timestamps close the
reviewed completion-cadence gap. Original strict/full-worker and no-cleanup-tail
conditions are preserved.

Actual native monitoring/load, setup departure/return and harmless-application
launch/exit controls remain required before native admission. The monitor's
NSWorkspace scope and observation limits are explicit; no synthetic case grants
native qualification. Full transitive guest/runtime freeze, process-launch
receipts, readiness, schedules and admission remain with k209's queued work.
