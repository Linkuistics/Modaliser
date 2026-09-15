# custom-native-permission-lifecycle-recorder-k214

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
