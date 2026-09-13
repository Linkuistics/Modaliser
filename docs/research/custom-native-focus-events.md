# Native focus events at host admission

The native focus-event source now reaches the synchronous admission owner inside
a temporary Modaliser app. A real same-process Code window change cancels the
latest waiting selection and prevents a queued worker from entering. Application
departure also cancels a sole pending native body, whose ownership remains until
actual return. The application-only control misses the same-process change.

This establishes event delivery and admission consumption. The worker and focus
body are controlled gates; no socket activation, native focus setter, real overlay
selection or keyboard delivery is established by this experiment. The
[live handoff spec](../specs/vscode-native-editor-transaction.md) remains unshipped.

## Subject and execution

The owned, explicitly pinned TestAnyware clone was `custom-focus-events-k126`,
from `testanyware-golden-macos-tahoe`: macOS 26.5 (25F71), Code 1.137.0. Native
probes observed Code PID 793 with windows `k127-one` and `Welcome — k127-two`.
Modaliser recorded trusted starts at PID 1106 for the qualified application-only
control and PID 1300 for the final lifecycle cohort. The clone was
[stopped](custom-focus-events-evidence/vm-stop.json); no host GUI app was launched.

[Build assembly](custom-focus-events-evidence/build.mjs) temporarily registers
the experimental native library in the current Scheme engine and copies the
unchanged [k125 owner](custom-native-host-evidence/HostAdmission.swift). It freezes
all source/checkouts/package inputs across compilation, copies each binary, then
restores the original files even on build failure. Both retained build records
report success. The offline check confirms those original inputs remain restored.

The app container came from the retained k22 archive and its Scheme resources
predate the current tree. The deployed
[vscode library](custom-focus-events-evidence/deployed-vscode.sld) is retained;
the checker verifies exact agreement with the current definitions of
`current-vscode-notify-runner`, `vscode-notify`, `notify-part!` and
`focus-editor-tab!`. This is a current native executable exercising the actual
packaged Scheme notification seam, not qualification of a fully current app
resource bundle or overlay.

The [configuration](custom-focus-events-evidence/config.scm) redirects every
`focus-editor` notification to native admission without an editor-kind branch.
The controller invokes `code:focus-editor-tab!` with an inert peer and unique
tokens through the engine's global evaluation environment. The peer/token arrive
unchanged at the owner. This exercises the row operation and notification entry;
it does not exercise real companion selectors or prove every UI row emits them.

Per-arm before/after inventories cover 3,166 guest files: both app bundles,
companion files, configuration and the independent native probe. Each pair is
identical. The native binary differs between the red and final arms because the
final arm adds the AX observer. Build inventories identify the corresponding
source bytes; guest inventories identify the ad hoc signed binaries actually run.

## Native source and ownership

The [application-only source](custom-focus-events-evidence/AppOnlyExperiment.swift)
subscribes to Code's workspace deactivation/termination. The
[candidate](custom-focus-events-evidence/FocusExperiment.swift) additionally
registers `kAXFocusedWindowChangedNotification` on Code's application AX element
and installs the observer's source on the main run loop before publishing
readiness. Initial native reads and registration occur in the controller's main
run-loop turn, outside Scheme evaluation. Admission itself only updates memory
and enqueues the active worker.

Apple documents the
[focused-window notification](https://developer.apple.com/documentation/applicationservices/kaxfocusedwindowchangednotification),
[application-level registration](https://developer.apple.com/documentation/applicationservices/1462089-axobserveraddnotification)
and required
[run-loop source](https://developer.apple.com/documentation/applicationservices/1459139-axobservergetrunloopsource).
The local control also found registration returned success for an invented
notification name. That setup record proves neither delivery nor rejection of
unsupported observations. Actual window stimuli are the discriminating evidence.

Native callbacks perform a generation check, append a bounded in-memory record
and call the owner’s cancellation entry. They do no AX reads, socket operations
or Scheme evaluation. Cancellation/result callbacks and their capture cleanup
remain memory-only, including callbacks executed under the Scheme fence.
The journal holds at most 2,048 entries and the accepted records contain no drops;
this is instrumentation, not a product journal or a measured callback deadline.

One process-scoped source can cover active and waiting tickets without performing
registration during synchronous admission. Same-process window events cancel
conservatively without trying to identify the new target in the callback.
Disposal rejects admissions while the source remains available to draining work.
After the last actual return, main-thread teardown revokes the generation,
removes the run-loop source and notification registrations, and releases them.
This design still needs the real peer-to-native-process/window binding.

## Discriminating results

The [native trial](custom-focus-events-evidence/trial.mjs) uses independent AX
focus reads before/after agent-driven window changes. The
[lifecycle trial](custom-focus-events-evidence/lifecycle.mjs) separates events
from replacement and explicitly releases controlled pending work.

| Control | Observed result |
| --- | --- |
| Application-only, same Code PID with a different focused window | No window event; waiting 102 remains live; checker rejects the arm. |
| Application-only, departure to System Settings | Departure arrives; waiting 102 cancels without entering; active 101 remains owned until released. |
| App plus window source, same Code window switch | Window event cancels waiting 102; no worker for 102; active 101 remains owned until released. |
| Stale source while 301 is queued | Old generation is rejected; after resume, 301 enters and returns normally before any real focus loss. |
| Real window loss before queued 302 starts | Cancellation is recorded; resuming releases the scheduled ticket without entering its worker. |
| Sole native 501, runner already returned | Departure causes its first cancellation signal; native ownership remains until its body returns, then one cancelled result. |
| Native 401 plus fresh waiting 402 | Departure cancels 402; 401 remains retained. Replacement had already cancelled 401, so this phase does not attribute its cancellation to departure. |
| Disposal while 401's native body drains | Source still receives real window events; new 403 is refused; actual native return precedes one disposed result and source teardown. |
| Stale source/scope after teardown | Old generation is rejected and the closed scope refuses another native entry. |

The main trial's departure snapshot includes the preceding same-app cancellation.
Its departure check establishes event arrival; the red control and fresh 402
phase independently attribute waiting cancellation to departure.
Synthetic stale delivery tests generation rejection using a retained old context.
It does not recreate every possible raw AX callback/refcon race after removal.

One [independent review](custom-focus-events-evidence/review.md) corrected the
disposal outcome expectation and strengthened stale-event and active-native
attribution. The final lifecycle run and offline checker pass with those changes.
The earlier failed lifecycle record remains explicitly labelled. A setup crash
from calling LispKit's loader overload was fixed by supplying the engine's global
environment; that failed startup supplies no acceptance evidence.

The guest command launcher sometimes reported timeout even after emitting output.
Control publication is accepted only after the app's matching UUID completion
record. A probe's complete JSON is emitted after its synchronous native reads
return; when the launcher times out, that record proves those reads, not process
exit. Diagnostic observation intervals never release a worker or pending native
call. No measured native traversal, callback-latency or event-delivery budget is
claimed, and these intervals do not alter the separate 100 ms API-progress window.

## Reproduction and remaining boundary

Run `node docs/research/custom-focus-events-evidence/check.mjs` from the repository
root to verify the retained controls, lifecycle ordering, exact notification
definitions, build/source identities and unchanged input inventories without a VM.
Its retained result is [check-result.json](custom-focus-events-evidence/check-result.json).
The [file manifest](custom-focus-events-evidence/manifest.json) identifies the
evidence bytes; [actions.jsonl](custom-focus-events-evidence/actions.jsonl) retains
native stimuli, setup failures and launcher results.

For a fresh runtime reproduction, create a new owned clone and explicitly change
the pinned ID in `drive.mjs`; never silently use a default guest. `build.mjs red`
and `build.mjs final` assemble the two subjects. `setup.mjs` uses the k22 app
archive and k41 payload at their documented `/tmp` paths, `prepare.mjs` retains
the config transformation, and the probe builds with
`swiftc docs/research/custom-focus-events-evidence/probe.swift -o /tmp/k127-probe`.
The archives remain external prerequisites identified in the manifest, not
vendored installers. Upload them to the paths in `setup.mjs`, grant guest app
Accessibility permission for each signed build, open the two Code windows, focus
`k127-one`, and issue `control.mjs watch`. Capture input inventories around
`trial.mjs red`; replace the app, regrant permission, and capture inventories
around `trial.mjs final` followed by `lifecycle.mjs`. `restart.mjs` gives a fresh
trusted process without changing installed bytes. No fixture file is a proposed
shipping protocol or product API.

Live integration still owns current app resources, complete editor-row routing,
peer/window matching and stale native handles, observer failure/permission loss,
the real socket completion carrier and independent native settlement, finite
native limits, native binding/refusal cases, and repeated actual-overlay keyboard
delivery. Existing browser, notebook, loading and installation boundaries remain
with their owners. This event-source result earns no production planning leaf.
