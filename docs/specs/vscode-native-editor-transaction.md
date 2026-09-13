# Native editor focus handoff

The custom-image focus handoff remains an unshipped design. A
[serial single-group experiment](../research/custom-native-overlay-proof.md)
has established repeated keyboard delivery through the actual overlay. A
[focus comparison](../research/custom-native-focus-comparison.md) also delivered
Space with native observation but no AXFocused setter. The smallest warranted
effect, ordered bounded live operation and wider binding matrix remain
prerequisites for adoption. State lives in memory under
[Editor actions use live state](../adr/editor-actions-use-live-state.md).
Modaliser has no crash-recovery requirement: interrupted selections are not
resumed or replayed, and a later explicit selection uses current editor state.

## Scope

The companion retains the saved peer/group/slot/name selector and performs
native editor navigation. Modaliser performs native observation and focus in
its existing accessibility-permission context. The handoff connects these live
operations; it does not add a database, durable reservation, receipt history,
boot epoch, executor registration or recovery protocol.

Process loss ends that invocation's protocol. A restarted process starts with
fresh live state. The design makes no guarantee that an already-issued native
or workbench action cannot complete after the issuing process disappears, and
requires no reconstruction or drain certificate for it across restart. This is
the accepted scope of repeatable editor selection, not a claim of OS cancellation.

The earlier [transaction](../research/rejected-native-editor-transaction.md) and
[storage](../research/rejected-native-editor-storage.md) proposals are historical
research. Their journals, replay models, synchronization profiles and recovery
acceptance matrices are not prerequisites for this handoff.

## Live operation

Use the existing bounded editor-activation operation and its saved selector.
Revalidate the originating peer, current group, strip position and exact name
after awaits and before another effect. The user's best-effort discovery/action
boundary remains the one in [window parts](vscode-window-parts.md): a changed
slot/name stops selection; no search by name or resource reopening is introduced.

Keep only current invocation correlation, cancellation and a bounded latest
waiting selection. A superseded, disposed or disconnected invocation cannot
initiate another step when a late callback arrives. During normal operation,
pending work remains with its live worker until the calls return; a deadline
stops additional observations or effects rather than pretending a pending call
has completed. Do not hold the Scheme evaluation lock across blocking native I/O.
No recovery receipt or persistent record is needed to report a live result.

The automatic experiment chooses the smallest request/completion exchange needed
by that operation. Retain current native application/window/group/content
observations only for the invocation that obtained them. Revalidation must reject
missing or mismatched observations instead of selecting another visible image.
Exact transport fields and the observation budget must be justified by the live
experiment; the rejected recovery dialog is not its starting requirement.

## Native observation and focus

The established controls show an effective image-web-area AXFocused action and
a native placeholder-to-content link. The companion's public layout and a
peer/window marker now compose under actual activation in the serial,
single-group experiment. That result does not establish wider group/window
binding, concurrent issuance or cancellation semantics. See the
[native target](../research/custom-image-native-target.md),
[content association](../research/custom-image-native-association.md),
[peer/window observation](../research/custom-peer-native-window.md),
[group correspondence](../research/custom-image-group-association.md), and
[execution context](../research/custom-native-execution.md) evidence.

The comparison reproduces hidden-image misses with original bytes and with
accessibility exposure alone. Full observation without AXFocused and the setter
arm both deliver Space in repeated hidden and selected trials. Observation adds
native reads, elapsed time and another public-layout validation round trip, so
this result does not isolate which step makes the difference. One setter trial
also reads AXFocused as false before setting it. Neither a necessary setter nor
safe universal omission is established.

Resolve those controls before choosing the production effect: match the extra
validation/lifetime without native enumeration, retain exposure history and
recreated content, and investigate the false pre-focus condition. Do not adopt
the experimental traversal counts or wall-clock limits as readiness budgets.

A setter return, selected flag or settable attribute is not proof of keyboard
delivery. Verify the real effect with trusted Space scrolling and unchanged
zoom. Keep content observation separate from command settlement and the 100 ms
post-command API-progress window. Use finite observation and traversal budgets;
no fixed readiness delay or unbounded retry. Unavailable or ambiguous targets
produce a bounded refusal for that selection. A later user selection is fresh.

## Acceptance

Use an owned, explicitly pinned TestAnyware clone and stop only that clone.
Exercise the actual overlay from freshly verified terminal input, with repeated
hidden/shown, already-selected and recreated image content. Trusted Space must
reach and scroll the selected image, leave terminal input unchanged and preserve
zoom. Keep original-byte and separately invoked native controls.

Cover duplicate resources, reordered and nested groups, another window,
replacement, hidden status UI, auxiliary-window/layout mismatch and incomplete
native observations. Exercise live cancellation, supersession, focus loss,
errors, disconnect/disposal and stale callback rejection through the same inert
activation/host seams. Do not add crash, reboot, journal or lost-receipt recovery
matrices. Neither a model nor a manual focus control replaces automatic delivery.

Preserve Integrated Browser's passing page-reading controls, notebook row
selection and the separately withdrawn notebook cell-focus remedy. Provider
loading measurement and final versioned installation retain their existing
owners. Implementation planning follows only after the live handoff is earned.
