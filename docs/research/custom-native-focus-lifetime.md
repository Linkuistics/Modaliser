# Native focus callback retirement

A bounded callback route now rejects an old AX callback cookie after its Swift
capture has been released. The candidate also delivers real Code window and
application events after 32 native source replacements. Those events cancel
waiting work through the existing admission owner while pending native work
remains owned until actual return, including through disposal.

This is a callback-lifetime experiment in a temporary Modaliser app. Its worker
and native bodies are controlled gates. It earns no live socket/native carrier,
peer/window binding, image focus action or keyboard delivery. The
[handoff spec](../specs/vscode-native-editor-transaction.md) incorporates this
boundary and remains unshipped under
[Editor actions use live state](../adr/editor-actions-use-live-state.md).

## Why another lifetime check was needed

The [earlier event experiment](custom-native-focus-events.md) dereferenced an
unretained Swift context before checking its generation. Its stale-event control
kept that context alive. That establishes generation rejection, but cannot
establish safety after the raw callback context has been released.

Apple describes the registration's
[refcon](https://developer.apple.com/documentation/applicationservices/1462089-axobserveraddnotification)
as application-defined data passed to the
[AX callback](https://developer.apple.com/documentation/applicationservices/axobservercallback).
Neither API description supplies the callback-quiescence guarantee needed to
infer that notification removal permits releasing a raw Swift object pointer.
The experiment therefore avoids depending on that inference.

| Candidate | Lifetime cost or unresolved obligation |
| --- | --- |
| Unretained object pointer, then generation check | The object must already be alive to reach the check. |
| Retain each retired object until an assumed AX drain | Needs a justified quiescence boundary; retaining all retired objects otherwise grows with replacements. |
| Non-reused numeric cookie, looked up in one current route | Avoids dereferencing the callback value; requires process-lived routing, serialized access and refusal at identity exhaustion. |

The third candidate is retained. This is a reversible local ownership choice;
it does not meet Grove's hard-to-reverse requirement for a separate ADR.

## The bounded route

[FocusCallbackRoute](custom-focus-lifetime-evidence/FocusCallbackRoute.swift)
owns one current cookie and callback. The process-lived shared instance issues
nonzero integer cookies monotonically and refuses further installation after
the last representable value. It refuses a second live source. It retains no
retired callback collection. The old cookie kept by instrumentation is an
integer, not a reference to a Swift object.

The AX refcon holds those bits through Swift's
[raw-pointer representation](https://developer.apple.com/documentation/swift/unsafemutablerawpointer).
Delivery converts the bits back to an integer and compares against the current
entry before invoking it. It never loads memory through that pointer. Install,
retire and delivery assert main-thread execution; the native wrapper installs
its AX run-loop source on the main run loop. This experiment establishes that
confined design, not a thread-safe general callback registry.

Retirement clears the matching entry before native source removal and releases
its captures after the property modification ends. An already executing delivery
retains its approved entry until that synchronous callback returns. Old-cookie
retirement cannot erase a successor. Callback bodies and capture destruction
must remain bounded in-memory work; numeric routing grants no permission for
AX reads, socket I/O or Scheme evaluation inside them.

The [native wrapper](custom-focus-lifetime-evidence/FocusExperiment.swift)
retires the route on observer-creation/registration failure and before normal
teardown. A controlled failure after real observer creation exercises rollback
before notification registration. An initial-read failure also removes acquired
subscriptions. The source stays available while admitted work drains; disposal
rejects admission immediately and tears down only after the last actual return.
The injected rollback does not simulate every native error or permission change.

## Executable lifetime controls and review

[Route checks](custom-focus-lifetime-evidence/route-results.json) observe capture
release through weak references, reject old raw cookies after release, preserve
current delivery, and exercise 1,000 install/retire cycles plus exhaustion.
The empty implementation fails. Removing cookie comparison fails stale rejection
while current delivery still passes. Retaining a retired capture fails its
release assertion while current delivery still passes. Every variant compiles;
an unrelated compiler failure or timeout is not a negative control.

One [independent bounded review](custom-focus-lifetime-evidence/review.md)
reproduced a Swift exclusivity crash when a released capture's deinitializer
installed a successor during the current entry's modifying access. The original
probe aborts in a debug build; optimization masks the fault. Retaining the removed
entry until after the property modification fixes that case.

The [reentrant checks](custom-focus-lifetime-evidence/ReentrantChecks.swift)
also retire a route from its own active callback, invoke a successor, and observe
that the old capture stays alive until that delivery returns. The final route
passes debug and optimized builds. A
[reproducible regression control](custom-focus-lifetime-evidence/retirement-regression.json)
removes only the keepalive from the final source and reproduces the debug abort.
The original before-fix record remains separately labelled. The local correction
is established through this executable seam; no second in-session reviewer was
used. The full carrier still owes its earned live design review.

## Native subject and results

The explicitly owned TestAnyware clone was `custom-focus-lifetime-k128`, from
`testanyware-golden-macos-tahoe`. Its
[environment](custom-focus-lifetime-evidence/environment.json) was macOS 26.5
(25F71), Code 1.137.0. The qualified cohort used one trusted Modaliser process,
PID 1083, observing Code PID 761 with `k129-one` and `Welcome — k129-two`.
Independent AX probes establish the actual focused process and window before
and after each stimulus. The clone is
[stopped](custom-focus-lifetime-evidence/vm-stop.json).

| Control | Qualified observation |
| --- | --- |
| Failure after AX observer creation | Route retires, readiness remains false, selection 90 is refused without a worker, and its old cookie is rejected. |
| 32 source replacements | Each stop is followed by successful installation; a subsequent real same-process window event comes through the final generation. |
| Real window change with active 101 and waiting 102 | Waiting 102 cancels once without a worker. Active 101 remains owned until released. |
| Old cookie while 301 is queued | No focus loss or cancellation; 301 subsequently enters and returns normally. |
| Real window change before queued 302 starts | The scheduled ticket remains owned until its callback returns, then cancels without entering the worker. |
| Sole native 501 after runner return | App departure causes its first cancellation signal. Native return later precedes its cancelled result. |
| Native 401 and fresh waiting 402 | App departure cancels 402; 401 remains retained. Its cancellation had already been signalled by replacement. |
| Disposal while native 401 drains | New 403 is refused; real window events still arrive. Native return precedes the disposed result and source teardown. |
| Old cookie and closed dispatch scope after teardown | Both reject further effects. |

The main trial's departure snapshot includes the preceding same-process window
cancellation, so it proves departure arrival. The fresh 402 phase independently
attributes waiting cancellation to application departure. All accepted snapshots
contain complete event sequences and zero dropped records. An offline mutation
removing the same-process window event is rejected while the independent
departure check continues to pass.

The stale-cookie controls call the exact routing entry with an old integer;
they do not assert that macOS itself delivered a queued callback after removal.
Their lifetime argument is that the callback value is never an object address
that must remain allocated. They establish neither all AX handle races nor
native event ordering or delivery-latency guarantees.

## Input identity and execution limits

The [build](custom-focus-lifetime-evidence/final-build.json) freezes 2,442
source, dependency-checkout and package inputs. It temporarily registers the
fixture library in the current Scheme engine, uses the unchanged
[Swift admission owner](custom-native-host-evidence/HostAdmission.swift), then
restores those inputs. The full build succeeds. The companion's current source
also builds; its compiled source membership defines the fixture payload.

Unlike the preceding fixture, the current
[assembly](custom-focus-lifetime-evidence/assembly.json) replaces the complete
Scheme tree, LispKit library resources and companion payload, plus the current
app metadata: 299 source-to-destination identities. The checker compares every
member in those guest resource roots, including both companion copies. The
outer app containers and Code come from the retained archive. This qualifies
the listed resources and experimental native entry, not the release-packaging
workflow or actual overlay navigation. The
[configuration](custom-focus-lifetime-evidence/config.scm) invokes the actual
Scheme row operation with an inert peer and unique tokens.

The assembly record's executable hash describes the initial setup build, made
before the review fix. The final build record identifies the corrected executable
uploaded before the qualified cohort. A
[binary comparison](custom-focus-lifetime-evidence/binary-identity.json) checks
all 22,163,056 bytes preceding its code signature, normalizing only the two
signature-length fields. They match the guest executable. The signed guest
hash is present in both native input inventories.

The [cohort](custom-focus-lifetime-evidence/cohort-results.json) freezes 2,506
local inputs around every trial and 3,109 guest file identities around the full
run. Both before/after comparisons are equal. This includes the measurement
scripts, current app/dependency sources, deployed resources, companion source
and output, configuration and independent native probe. The scripts and files
are identified in the [manifest](custom-focus-lifetime-evidence/manifest.json).

The [action ledger](custom-focus-lifetime-evidence/actions.jsonl) also retains
setup and permission-refresh actions. An earlier setup attempt did not observe
its `watch-fail` command returning; its
[incomplete record](custom-focus-lifetime-evidence/setup-replacement-incomplete.json)
is excluded. It establishes no native failure diagnosis or acceptance result.
The qualified cohort starts with a fresh trusted process and unchanged final
bytes. Permission refresh occurred only inside the owned guest.

The guest launcher sometimes reports timeout after producing output. Control
commands qualify only through a matching in-app UUID completion. An independent
probe's complete JSON is emitted after its synchronous native reads return;
it proves those reads, without treating a launcher timeout as process exit.
The fixture's observation intervals never release pending work. Its bounded
2,048-row journal and polling intervals establish no production timing or
traversal budget, and do not alter the separate 100 ms API-progress window.

Graph project discovery and candidate coverage were unavailable: the CLI first
reported an active unverified generation, and a later discovery attempt could
not start its daemon. No project, generation or graph coverage was established.
The review uses bounded source evidence; it makes no repository-wide structural
or completeness claim.

## Reproduction and remaining obligations

From the repository root, run the following without a VM:

```sh
node docs/research/custom-focus-lifetime-evidence/check.mjs
node docs/research/custom-focus-lifetime-evidence/check-route.mjs
node docs/research/custom-focus-lifetime-evidence/check-retirement-regression.mjs
```

The first command checks retained evidence and current repository source hashes.
Its `--current` option additionally requires the original local dependency,
compiled-output and `/tmp` inputs and verifies the restored build membership.
The [retained result](custom-focus-lifetime-evidence/check-result.json) includes
that full check. The two executable probes require Swift and regenerate their
result files; use a separate checkout if preserving the manifest exactly.
The historical `check-reentry.mjs red` mode needs the before-fix source; use the
retirement-regression command to reproduce that failure from current source.

For a new native run, create a new owned clone and change the explicit pin in
the driver. Build the companion, compile the independent probe, run the final
build and current-resource assembly scripts, and upload the retained k22 app
archive to the path in setup. Assembly refuses an existing staging directory.
The external archive's identity is in the manifest; it is not a vendored
installer. Setup and replacement affect only the named clone. Grant the guest
app Accessibility permission, open the two Code windows and the Accessibility
settings window, and start a fresh trusted fixture. `cohort.mjs` runs acquisition,
replacement and native lifecycle trials between identity inventories. Stop only
the owned clone. Fixture files are not proposed product APIs or protocols.

Live integration still owns complete editor-row routing, saved-peer/native-window
binding, actual acquisition failures and permission loss, stale native handles,
the socket completion carrier and independent navigation/hook/native/helper
returns, bounded refusal feedback and native limits, the wider binding/refusal
matrix, and repeated actual-overlay keyboard delivery on final bytes. Browser,
notebook, provider-loading and final versioned-installation boundaries retain
their existing owners. This lifetime result earns no production planning leaf.
