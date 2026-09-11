# Companion installation

## Problem and design boundary

Installing the requested companion build must make it usable while VSCode stays
in use. Windows, shared extension hosts, other extensions, integrated terminals,
and running Groves must continue undisturbed. A brief interruption of companion
service is acceptable.

This document records the agreed behavioral contract, the approved first-migration
exception, and the runtime evidence still needed. **No complete live-install
mechanism is adopted yet.** The current
copy installer does not implement this contract. Its delivery and consent
decisions remain in [the companion packaging decision](../adr/0028-companion-extension-ships-in-the-app-and-installs-on-request.md);
part addressing remains in [the peer-addressing decision](../adr/0027-vscode-window-addressed-by-pointer-acted-on-by-peer.md).

## Required behavior

Both the confirmed Modaliser install action and the source-checkout installer
must provide the same installation outcome. Release payloads are built from
source during packaging; users of the released app do not need a source checkout,
npm, or a separately installed `code` PATH shim. Installing the companion remains
an intentional request, with affected editor/profile coverage and durable writes
explained before they occur.

The installation cases are first installation, replacement of the already active
shipped companion, later updates, changed developer builds with an unchanged
package version, and repetition of the same requested build. None permits an
editor restart, a window reload, or a shared extension-host restart, including
as a one-time migration step or automatic failure recovery.

The requested build must serve already open supported windows and be selected by
later windows. The supported editor, profile, and user-data contexts must be
explicit: installing in the default profile is not evidence about every profile.
An absent, disabled, incompatible, or unresponsive instance cannot be omitted
from a success claim merely because it did not register itself.

### Installed bytes and active behavior

These facts must remain distinct in the installer and its result:

| Fact | What it establishes |
|---|---|
| Package version | Extension-manager version and compatibility selection |
| Build identity | Identity of the complete requested executable payload, including transitive owned modules; changed bytes with the same package version are distinguishable |
| Installed build | Complete bytes available on disk for activation |
| Selected build | The published choice a later activation should load |
| Active build | The runtime generation actually serving a particular window |

A copied file, completion marker, selected-build record, or successful native
installation exit establishes no active-build acknowledgment. Live success
requires the requested runtime's identity and usable behavior in the windows the
operation claims to cover. The completion result distinguishes disk publication,
active confirmations, failures, and unaccounted-for windows. If the complete
window set cannot be established, the result must state that limitation.

The install/retry action remains reachable when any requested activation is
unconfirmed or failed. A marker for the same package version must not hide it or
turn a retry into an early return while old code still serves. Repeating a
successfully active build need not replace a healthy runtime. Repeating after
partial success must reconcile the outstanding windows without disturbing those
already serving the requested build.

### Replacement lifecycle

Apart from the resident legacy exception below, a replacement must own and await
its teardown, including socket listeners,
accepted requests, focus subscriptions, timers, and other resources it created.
Once replacement begins, old work must either finish within a bounded drain or
be refused; an asynchronous continuation must not escape that boundary and act
after its generation has retired. A timeout must report failure without stopping
the shared host.

New service is announced only once it can answer. A failed candidate leaves a
usable recovery path, whether the old generation is still serving or companion
service is temporarily unavailable. The result names that state accurately;
rollback is not inferred from a staged directory or a failed construction call.

A row remains bound to the peer and token that produced it. Replacement cannot
reuse that address for another part, forward an old token into a new registry,
or resolve the last-focused pointer again when acting. A departing generation
must cease focus claims and must not remove another window's pointer claim.
Repeated replacements must preserve these properties, including forced clock,
randomness, and endpoint-collision cases in tests.

## First migration: approved exception, pending experiment

The inspected baseline is the shipped `antony.modaliser-companion` 1.0.0 and
VSCode 1.137.0 at commit `645f29cc3176500b4b5762ba887cf2a7f0ffdf2c`.
[The platform and migration evidence](../research/companion-live-install-a.md#legacy-migration-the-missing-capability)
identifies three material constraints:

- Native extension additions can reach a running editor, but the inspected
  service refuses removal after activation starts. Replacing installed bytes
  does not supply removal of the resident active instance.
- The shipped activation exposes no management API; the public extension API
  offers activation, not a complete deactivation operation. Its wire protocol
  also has no reload request.
- Its module-level teardown closes/unlinks its socket without disposing the
  focus subscription retained by VSCode. Calling that export is therefore
  insufficient even if the caller could reach the original loaded module.

These evaluated supported mechanisms cannot establish immediate complete legacy
teardown while the shared host continues. This is a bounded finding about the
named baseline and interfaces, not a proof about arbitrary injection or future
platform capabilities. No real-editor migration experiment has established a
different result.

### Mechanism candidates

| Alternative | Consequence |
|---|---|
| Native same-identity install alone | Useful for disk delivery and potentially first activation; fails to establish active legacy replacement |
| Stable entry with an owned reloadable runtime | Candidate for later updates once that entry is active; does not supply the legacy entry's missing handoff |
| Separately installed successor with an independent routing namespace | Approved for investigation under the limited legacy-disposal exception; runtime feasibility remains unproven |

The human approved the limited exception in
[Legacy companion migration keeps the host running](../adr/legacy-companion-migration-keeps-the-host-running.md)
and required testing it. That decision defines the residual legacy resources,
routing isolation, and old-row contract; it does not supply an implemented
migration. The next experiment must establish native addition in existing
windows, namespace separation through repeated focus switches, old-row behavior,
later windows, and how the old installation stops starting new legacy instances
without restarting existing hosts. If the experiment fails, the failure remains
a design gap; it does not authorize a restart or weaken the later-update
disposal contract.

## Agreed verification seams

The Modaliser operation uses its existing injected payload input and recording
shell runner. The shared installer is exercised against temporary filesystem
roots. The companion uses `PeerEnv`, real temporary sockets, and one lifecycle
seam high enough to own teardown and replacement. Outward capabilities stay
[inert until the host installs them](../adr/0023-native-reach-is-host-installed.md).

Offline checks cover partial publication, retries, same-version changed builds,
failure during activation/teardown, stale actions, pointer ownership, forced
address collisions, and repeated replacement. They establish local behavior,
not the platform's ability to add or replace an extension in a running editor.

Real-editor checks use testanyware and only a clone owned by the test session;
the developer's running editor and Groves are never a test environment. Observe
app, window, renderer, and extension-host identities; an independent extension's
activation nonce and heartbeat; and a terminal/Grove job's identity and progress.
Demonstrate requested-build behavior in multiple existing windows and a later
window. The [research experiment matrix](../research/companion-live-install-a.md#smallest-decisive-real-editor-experiments)
defines the initial cases. For the first migration, apply the approved exception:
old responses/writes are recorded as retained legacy behavior, while new routing
must remain independent. Later owned updates still require full teardown.
No live-install experiment has passed yet.

Release-facing instructions and installer success messages must change with the
implementation and this runtime evidence, not ahead of them.
