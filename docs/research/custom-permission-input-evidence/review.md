# Suspension candidate review

One fresh-context, read-only reviewer inspected the candidate capture, library,
registry, permission gate, bounded probe and gate check. The reviewer received
Tier 2 graph/source evidence and the canonical Scheme `modal-abort!` recovery;
it ran no GUI experiment and changed no file.

The actionable finding was a detached-buffer race. A permission check before
`finalizeCapture` does not cover an already detached event array: the tap can
suspend and clear the registry while main-loop finalization still holds that
array. With no catch-all remaining, the old array can reach synthetic posting,
including after external permission restoration while cleanup remains queued.
The exact reviewed source is [retained here](reviewed-KeyboardLibrary.swift).

The candidate now carries the original permission generation into finalization,
checks it before each buffered modal dispatch, and checks it after constructing
each synthetic event immediately before the synchronous posting boundary.
[The check](replay-check.mjs) compiles those exact two method bodies with a
deterministic registry/native-call double. It reproduces five violations in the
reviewed source, passes six schedules in the corrected source, and fails four
schedules when the final posting fence alone is removed. See
[red](replay-red.json) and [corrected/counter-control](replay-check.json).

This is admission evidence, not cancellation of an already admitted native
call. No asynchronous hop follows the last check; a thread scheduling pause or
native call already in progress cannot be retracted by a later generation
change. Entered Scheme work and arbitrary exit hooks are also outside this
check. The actual stale-list GUI control separately tests presentation cleanup
and ordinary `h` delivery after restoration.

The reviewer found no additional independent defect in the bounded original
scope. Its coverage generation was 2026-09-14T17:00:20Z. Final parent coverage is
[recorded separately](graph-coverage.json): generation 2026-09-14T17:43:14Z,
no recorded gaps for the checked Swift/JavaScript paths. The Scheme FSM is
not tracked, so its recovery and teardown source was read directly. Graph
results are best-effort and do not prove exhaustive concurrency coverage.

The later real first-key failures are independent runtime findings. They keep
the parent input contract open; neither this review nor the source checks
qualify full availability across the permission transition.
