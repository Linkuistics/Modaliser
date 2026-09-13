# Binding a companion peer to its native focus source

A saved companion peer now supplies a checked association with the native Code
process/window watched before editor admission, in an isolated experiment.
Hidden or missing markers, a different peer, an obsolete connection and lost
focus refuse admission. Actual application departure cancels controlled pending
work; the native subscriptions remain until that work returns. A fresh peer
after extension-host replacement requires a fresh association.

This establishes source acquisition and lifetime, with controlled worker/native
bodies. It does not connect the [Swift socket carrier](custom-native-swift-carrier.md)
to real image focus, adopt production status UI or establish keyboard delivery.
The [current handoff spec](../specs/vscode-native-editor-transaction.md) records
the earned boundary under [Editor actions use live state](../adr/editor-actions-use-live-state.md).

## The checked association

The [companion hook](custom-source-binding-evidence/peer.ts) runs inside the
actual companion, through a scratch modification of its existing socket server.
It creates one transient status item for a connection addressed directly to the
saved peer. It invokes no editor navigation. The peer refuses another source
connection or an unfocused window, and destroys the connection on focus loss.
Connection close disposes the item and its focus subscription.

The [host experiment](custom-source-binding-evidence/FocusExperiment.swift)
installs native app/window notifications before observation, captures the
foreground Code PID and focused AX window, then opens that saved peer outside
Scheme evaluation. The [native observation](custom-source-binding-evidence/BindingObservation.swift)
requires one exact marker identifier in the captured window, verifies the
marker's `AXWindow` by native reference equality, and rechecks the foreground
process and focused window. It then asks the same connection to validate the
marker and the companion's focus again before publishing readiness.

The identifier mapping is the source-verified framework behavior established
by the [earlier marker controls](custom-peer-native-window.md), not a public
promise that Code's native identifier representation is stable. Public status
item creation is supported; native exposure remains a compatibility condition.
No title, filename, frozen geometry or globally visible image supplies identity.

| Candidate | Trade-off |
| --- | --- |
| Foreground native process alone | Supplies no association with the saved companion peer. |
| Persistent per-peer marker | Needs a separate check that the observed marker still belongs to the live peer. |
| Connection-owned transient marker, validated again by that peer | Supplies the tested association and a concrete invalidation channel; requires native marker visibility and one retained source connection. |

The third candidate is exercised here. It remains a reversible experimental
choice, so the existing ADR set needs no new record. A native focus association
requires runtime observations; an abstract model cannot establish it.

## Readiness and lifetime

The existing [Swift admission owner](custom-native-host-evidence/HostAdmission.swift)
keeps one active invocation and one replaceable waiting value. Source acquisition
owns one separate serial worker/connection. Waiting editor values create neither
source work nor sockets. Synchronous Scheme admission only checks the published
source and saved peer and performs bounded in-memory owner operations.

Readiness publication, revocation and the complete handoff into that owner share
an arbitration lock. Socket/native I/O stays outside both that lock and the
Scheme evaluation fence. A worker observing invalid input or disconnect revokes
readiness and owner eligibility immediately on that worker; it queues only
native cleanup onto the main run loop. A queued readiness callback must see the
revocation. The worker also rejects already-buffered or available invalid bytes
before queuing publication.

This corrects the defect found by the one inherited in-session review. The
[before-fix native record](custom-source-binding-evidence/readiness-red-exposed.json)
contains a transient `binding-ready` despite an invalid suffix following a live
reply. Its final readiness is false, so a final-state-only check would accept it.
The final invalid-frame trial rejects that suffix without any readiness event.
The verifier rejects both the retained red record and a deliberate transient
readiness mutation of the passing record. No second reviewer was used.

Source revocation cancels active/waiting work without inventing return. A queued
worker stays owned until its callback runs; a controlled native body stays owned
after runner return until its own return. Replacement is refused during that
drain. Disposal rejects new admission immediately. Subscriptions are removed
only after the source worker and admitted work have returned.

The unchanged [callback route](custom-focus-lifetime-evidence/FocusCallbackRoute.swift)
compares non-reused numeric cookies without dereferencing them. It retires the
route before native teardown and releases captures outside the modifying access,
as established by the [callback-lifetime controls](custom-native-focus-lifetime.md).
The new stale-cookie trial exercises rejection while a successor source is ready;
it does not claim that macOS delivered an old queued callback after removal.

## Runtime controls

The final [environment](custom-source-binding-evidence/environment.json) was
macOS 26.5 (25F71), Code 1.137.0 at
`645f29cc3176500b4b5762ba887cf2a7f0ffdf2c`, in the explicitly pinned clone
`custom-source-binding-k133`. Modaliser PID 918 watched Code PID 790. Independent,
agent-launched native readings identify the focused process/window; they are
read-only controls, never the source used by admission.

The [verification record](custom-source-binding-evidence/verification.json)
names all 19 final source/lifecycle trials and the separate overlay entry check.

| Control | Result |
| --- | --- |
| Six successful acquisitions across both windows and peer replacement | Each obtains a new marker; native process/window readings agree before and after. |
| Hidden item, nonexistent marker, invalid suffix | No readiness event; a following admission creates no worker. |
| Different peer at admission | Refuses the foreign row, cancels waiting work and retains the queued worker/source until return. |
| Switch from `alpha.txt` to `beta.txt` in the same Code process | Actual window event arrives; queued work is cancelled and subscriptions survive until its callback returns. |
| Address the first peer while the second window is foreground | The actual companion refuses; the foreground window cannot substitute. |
| Terminate the second window's extension host | Connection loss cancels queued work while Code's native process/window remains. The obsolete peer refuses; Code's replacement peer subsequently binds with a new marker. |
| Old callback cookie after replacement | Rejected without revoking the current source. |
| Depart Code for Finder with a native body held after runner return | App-departure notification causes the first cancellation signal; rebinding refuses until native return precedes source teardown. |
| Acquire while Finder is foreground | Refused before source observation; subsequent admission creates no worker. |
| Dispose while native work is held | Further admission refuses; native return precedes the disposed result and subscription teardown. |

The same-window switch trial receives transport loss before the AX window event;
it proves composed delivery and cancellation, not exclusive attribution to AX.
The separate application-departure trial records that native notification before
the first cancellation signal. These are observed sequences, not event-order or
latency guarantees.

The [overlay entry check](custom-source-binding-evidence/overlay.json) sends F6
then the editor row's `h` key through the actual configuration. The saved peer
and token reach synchronous admission and the controlled native body; its
release leaves the source ready. The screenshot did not capture a visible
overlay panel and is not visual-rendering evidence. The key stimulus, unchanged
configuration and in-app admission/return sequence establish this entry path.
No companion editor navigation or real native focus action runs in that check.

## Bounds, identities and limits

Successful final acquisitions used 720–3,035 attribute reads over one to four
passes, taking approximately 46–150 ms. These measured cases do not select
production limits. The candidate caps acquisition at 12,000 reads, 1,500 visited
nodes per pass, depth 50 and three elapsed seconds checked before reads. A native
call already entered can exceed that time; its worker remains retained until
return. The source's total lifetime, reported at worker return, is separate from
acquisition duration.

The [cold-tree refusal](custom-source-binding-evidence/qualified-cold-tree-refusal.json)
reached the read limit after about 445 ms with a 13-node tree and never became
ready. It is excluded from positive acceptance. A later explicit acquisition
observed the exposed tree and passed. Cold availability and suitable product
observation budgets remain unresolved; no readiness sleep or automatic retry was
introduced to hide that result.

The [wire](custom-source-binding-evidence/BindingWire.swift) uses finite
one-second frame/connect observations, 4,096 buffered bytes and a 192-byte key
limit, with a 10 ms poll. The four fresh [local wire checks](custom-source-binding-evidence/qualified-wire.json)
cover silence, a buffered fragment, a later fragment and EOF. The inherited
[wire red controls](custom-source-binding-evidence/wire-red.json) preserve the
earlier fragment failures. This is neither a closed production schema nor a
fuzzing assessment. A silent connected source needs no heartbeat; this does not
prove remote responsiveness. Failure revokes association, not an editor
invocation's actual completion.

The final build compiles the fixture inside current Modaliser and restores every
temporary production-source edit. The companion generator builds a scratch copy
of current source with only the experimental hook/wiring. Assembly identifies
300 current Scheme, dependency-library, metadata and companion payload inputs.
The final signed guest executable matches all 22,274,560 bytes preceding its code
signature, normalizing only the two signature-length fields:
[binary comparison](custom-source-binding-evidence/qualified-binary-identity.json).

Each source/lifecycle trial freezes 2,466 local compiler/experiment inputs;
the overlay check freezes 2,464. The
[before](custom-source-binding-evidence/qualified-before-identity.txt) and
[after](custom-source-binding-evidence/qualified-after-identity.txt) inventories
match all 3,111 named guest files, covering both app bundles, the fixture
companion, configuration and independent probe. The verifier also checks every
assembled destination and the final executable identity. Original exploratory,
pre-arbitration and incomplete-run records remain separately labelled; only the
named final cohort supplies the acceptance above. The
[action ledger](custom-source-binding-evidence/resumed-actions.jsonl) includes
the earlier resumed run and this continuation; [VM start](custom-source-binding-evidence/vm-start.json)
identifies the new clone. It is now [stopped](custom-source-binding-evidence/vm-stop.json).

Some agent-launched probes produced complete native JSON but the launcher timed
out. That JSON follows the synchronous native reads and establishes those reads;
no process-exit claim follows from it. In-app controls require matching UUID
completion events. Neither launcher timeout nor marker disappearance substitutes
for controlled worker/native return. No host GUI or installation was changed.

Graph verification became available in this continuation at project
`Users-antony-Development-Modaliser`, initially generation
`2026-09-14T04:33:02Z` in fast mode. Coverage reported the experiment subtree
excluded, so its complete sources were read directly. Graph snippets and a
bounded both-direction trace checked the actual companion activation/server
entry. The [final coverage record](custom-source-binding-evidence/graph-coverage.json)
captures the subsequent full-index background refresh and 101 checked paths;
the Scheme definitions still required direct source fallback. No exhaustive
graph or repository-wide completeness claim is made.

## Reproduction and remaining integration

Verify retained evidence from the repository root without a VM:

```sh
node docs/research/custom-source-binding-evidence/verify.mjs --current
swiftc docs/research/custom-source-binding-evidence/BindingWire.swift docs/research/custom-source-binding-evidence/WireChecks.swift -o /tmp/k133-wire-checks
/tmp/k133-wire-checks quiet
/tmp/k133-wire-checks buffered-fragment
/tmp/k133-wire-checks later-fragment
/tmp/k133-wire-checks eof
```

Omit `--current` when the original dependency checkout or experiment inputs have
changed. For new native measurements, create a new owned clone and explicitly
update the driver pin before measuring. Recreate the app archives from the
pinned installed version, then use `companion.mjs`, `build.mjs final`,
`assemble.mjs` and `setup.mjs` with fresh scratch paths. The assembly/companion
scripts refuse existing staging directories. Grant only the guest Modaliser's
normal Accessibility permission, open the fixture editor, and use `cohort.mjs`
in the verification record's order. A `positive-*` trial uses the arguments
`positive <trial-name>`. Return Code to the foreground after the unfocused
control, and run `overlay-check.mjs` after `positive-final` and before disposal.
Take guest inventories around the complete cohort and stop the owned clone.

Full integration still owns acquisition scheduling and failure feedback, actual
permission loss, current marker/layout/content-link validation, real native
focus, transport completion and measured product bounds, and the remaining
group/window/keyboard matrix. The source experiment adds no image-focus waiver,
persistent recovery machinery or production-planning prerequisite beyond that
existing work. Browser, notebook, loading and final versioned-installation
scopes remain unchanged.
