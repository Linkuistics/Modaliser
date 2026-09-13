# Native editor focus handoff

The custom-image focus handoff remains an unshipped design. A
[serial single-group experiment](../research/custom-native-overlay-proof.md)
has established repeated keyboard delivery through the actual overlay. A
[focus comparison](../research/custom-native-focus-comparison.md) also delivered
Space with native observation but no AXFocused setter. Subsequent
[validation and lifetime controls](../research/custom-native-validation-control.md)
reproduce an observation-only miss with a false focus read and a setter pass
under the same false-read condition. Retain explicit native focus in the
candidate handoff. The ordered bounded live operation and wider binding matrix
remain prerequisites for adoption. State lives in memory under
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

The matched controls retain the same worker and extra public-layout validation
without native enumeration. Validation alone, a diagnostic 300 ms lifetime and
observation without an AXFocused setter each pass once and then miss on repeated
hidden content in their cohorts. The timed control still misses after the native
observation/setter history. These are not reliable substitutes for a focus action.

In the same companion and native binary, observation alone reads AXFocused as
false and leaves Space on the workbench body; the setter arm also encounters a
false read and delivers image scrolling. Both operations take approximately
211 ms. The setter also passes the other hidden and already-selected controls.
This supports retaining the explicit native action, without asserting that every
successful selection needs it or that an AXFocused read alone authorizes omission.
The observation/action experiment still requires its live selector and native
target revalidation; it earns no production carrier, queue or traversal budget.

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
