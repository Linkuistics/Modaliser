# Live installation of the VSCode companion: platform and migration evidence

Research date: 2026-09-11. This survey supplies evidence for the companion live
installation design; it does not adopt an implementation or relax the requirement
that windows, shared extension hosts, other extensions, terminals, and Groves
continue running. A brief interruption of companion service is allowed.

The decisive finding is a **legacy migration gap**. Native installation can feed
new extensions into a running editor. A companion-owned loader could replace its
own runtime after that loader is active. Neither mechanism supplies the missing
shutdown/disposal hook in an already active shipped 1.0.0 companion. The evaluated
supported interfaces cannot establish that migration under the stated boundary.
The argument and its limits are in “Legacy migration” below.

## Evidence boundary

- **VSCode baseline:** 1.137.0, commit
  `645f29cc3176500b4b5762ba887cf2a7f0ffdf2c`. Confirmed by reading `package.json`
  and `product.json` in the installed macOS app, without launching or controlling
  it. All VSCode source links below pin this commit. Implementation observations
  are version-specific, not promises of a supported API.
- **Modaliser baseline:** commit `5560660464ed4e27fe264e10c2c1632270b39718`,
  companion package `antony.modaliser-companion` 1.0.0, `engines.vscode`
  `^1.136.0`, CommonJS output, `extensionKind: ["ui"]`, and
  `onStartupFinished`. Local relative links name the inspected sources; use this
  revision if those files later change.
- **Other corpora:** Node.js 22.20.0 documentation for longstanding module,
  socket, and filesystem contracts; this is a documentation pin, not a
  measurement of the editor's embedded Node version. `hediet/node-reload` at
  `7797880267f4328e578d9d7cc9cf25a1f03ba0fc` (2025-01-29) and
  `tomjs/vite-plugin-vscode` at `f4f23d5ba0846e0df604f8d926a3643b4e6316ad`
  (2026-08-29). Unversioned official documentation was read on the research date.
- **Local discovery:** the graph CLI refused startup because a pre-coordination
  or unverified generation was active. Project, generation, and index coverage
  could not be established; no graph completeness claim is made. Direct source
  reads cover the named installer, activation, protocol, pointer, socket,
  allocator, and application-discovery functions.
- **Runtime evidence:** none collected in a real editor by this survey. No VM,
  editor install, restart, debugger injection, or internal mutation was performed.
  The experiments below remain acceptance work, including the native CLI's
  behavior across already open windows.

## Native installation: what reaches an existing window

Both current entry points end at the same directory-copy implementation:
the [checkout installer][local-checkout] builds the TypeScript output and invokes
the [shared payload installer][local-installer]; the
[Modaliser install action][local-vscode] invokes its bundled copy after consent.
Changing to native installation therefore needs to reconcile both callers and
their completion reporting.

The supported user interface accepts a VSIX path through
`code --install-extension <path>`, with `--profile` for a named profile and
`--force` to avoid prompts. Producing that VSIX during the app build does not
require committing it. The existing rejection of a *committed, unverified*
VSIX in [the packaging ADR][local-packaging] does not by itself reject this
build-time artifact. [Official CLI documentation][cli-doc]

The implementation separates installation from activation:

1. The desktop CLI recognizes extension-management arguments and runs
   `cliProcessMain`. It does not send a companion activation RPC to a selected
   window. That process uses the native installation service with a profile's
   extensions resource. [CLI dispatch][vs-cli], [CLI process][vs-cli-process]
2. A running native service watches profile extension metadata. Its external
   change detector compares keys of the form `identifier@version`; detected
   additions become installation events. This provides a source-level path from
   another process's installation to the editor, but not an acknowledgment that
   any particular window is serving the requested code.
   [ExtensionsWatcher][vs-watcher], [external installation events][vs-install]
3. Each window receives events filtered to its current profile, or an
   application-scoped installation. The workbench multiplexes these into the
   extension service. [Native profile filter][vs-native-profile],
   [profile-aware channel][vs-profile-channel], [workbench service][vs-workbench]
4. `AbstractExtensionService` converts valid, enabled installations into registry
   deltas and updates the relevant hosts. Its added-extension activation logic
   recognizes previously requested events, `*`, and `onStartupFinished`, among
   other cases. Therefore that startup event is not limited to extensions
   present at process startup. [Registry and activation delta][vs-delta]

That final path has a decisive guard: removal is refused once activation has
started. An already registered identity cannot be added unless it is among the
accepted removals. A direct update event requests both operations, but an active
extension fails the first condition. Disable/uninstall events use the same
removal mechanism. [Active-identity checks][vs-delta]

This agrees with the documented user flow: updating, disabling, or uninstalling
can prompt **Restart Extensions**, which restarts the extension host. Keeping a
window visible through that operation does not satisfy this workstream's
shared-host continuity requirement. [Extension management guide][marketplace-doc]

### First install, versions, and publication

| Case | Evidence and consequence |
|---|---|
| Identity absent in an open, enabled, compatible profile | The addition path can activate the companion after startup. CLI-to-live behavior and completion timing still need experiment F below. [Activation delta][vs-delta] |
| Identity registered but never activated | The active-removal veto does not apply. Direct native update events may replace it; do not extrapolate this to the always-started companion or every external event route. [Activation delta][vs-delta] |
| Already active 1.0.0, higher version VSIX | Installation can update disk while the registered runtime remains old. An installation exit status is insufficient evidence of live replacement. [VSIX installation][vs-install], [extension management guide][marketplace-doc] |
| Changed VSIX, same package version | The VSIX path accepts equal versions and explicitly replaces existing bytes. `--force` is not a cache flush or activation override; its version check permits downgrades. Cross-process profile comparison has no content digest, so changed bytes alone need not produce an added key. [CLI VSIX validation][vs-cli-install], [VSIX installation][vs-install], [watcher keys][vs-watcher] |
| Gallery identity with an explicitly already installed version | The CLI has an already-installed shortcut. Do not infer VSIX replacement behavior from a Marketplace identity invocation. [Gallery versus VSIX branches][vs-cli-install] |
| Window opened later | It starts from that profile's installed, enabled, compatible extension selection. With a loader, the runtime selection is a further step that must choose the published build. Disk visibility in one profile is not universal installation. [Profile filtering][vs-native-profile], [CLI profile selection][vs-cli-process] |

**Correction to the current startup-only premise:** the pinned native service
also watches immediate new directories under its user extension location. It
ignores known directories, dot-prefixed staging paths, and deletion remnants;
an externally added extension without an installed timestamp is added to the
default profile. Thus a completed new directory can become discoverable without
restart. That is an internal behavior, not a reliable replacement contract.
[External directory watcher][vs-install]

The current [shared installer][local-installer] creates the visible destination
and then copies the manifest, README, and compiled files individually. **Inference:**
a watcher may scan before publication finishes. Recreating a known pathname is
also not a fresh-discovery guarantee. The installer’s last-written
`.modaliser-installed` marker protects its own disk-completion predicate; VSCode
does not consult that marker in this watcher. These are reasons to distinguish a
completed native install from the current directory copy, even for first install.
[External directory watcher][vs-install], [installed predicate][local-vscode]

Native extraction offers useful publication prior art: a hidden temporary
directory is extracted and renamed into place. It is not a blanket rollback
guarantee. Same-version VSIX handling can delete the existing copy before
extraction, and deletion failure produces an instruction to restart VSCode.
The new installer must report failure without performing that restart or
mistaking it for success. [Extraction and same-version paths][vs-install]

### Profiles, remote windows, and finding the executable

Without `--profile`, the inspected CLI installation selects the default profile.
For installation, an unknown named profile throws; the documentation's general
description of creating a missing profile when *opening a window* is not this
branch. Two already open windows with different profiles therefore need an
explicit coverage strategy. Installing into the default profile does not mean
installing into every profile. [CLI profile selection][vs-cli-process],
[native event filter][vs-native-profile]

Application scope exists internally and has a documented user action, **Apply
Extension to all Profiles**. The inspected CLI install branch has no equivalent
application-scope option; `--do-not-sync` sets machine scope, which is different.
Design must specify supported profiles and how each becomes covered, rather than
silently enabling unrelated extensions or switching an open window's profile.
[Profiles documentation][profiles-doc], [CLI options construction][vs-cli-process]

The companion's `ui` placement asks to run locally even for an SSH/container
window, where its Unix socket can reach Modaliser. Actual host selection and user
overrides still matter. This survey's platform baseline is stable VSCode on
macOS; Insiders, forks, custom user-data roots, and custom extension locations
cannot be inferred from `~/.vscode/extensions`. Record unsupported cases or
resolve their actual installation context; do not report universal success from
a single default-profile probe. [Companion manifest][local-manifest],
[extension-host documentation][host-doc], [CLI isolation options][cli-doc]

**A user-installed `code` PATH shim is unnecessary.** The macOS bundle includes
`Contents/Resources/app/bin/code`. The inspected launcher resolves its own app
path and invokes that bundle's Electron executable and `out/cli.js`; the same
script was read from the installed app. [Pinned launcher][vs-launcher]

For a running editor, native host code can obtain its
[`NSRunningApplication.bundleURL`][apple-running]. When it is not running,
[`NSWorkspace.urlForApplication(withBundleIdentifier:)`][apple-resolve] resolves
the installed app. Modaliser already uses the latter in
[AppLibrary][local-app], although carrying the selected CLI path into the
installer remains design work. Prefer the actual running bundle when multiple
copies exist, then validate its identity and launcher. For the checkout script,
the same resolution can be supplied explicitly or performed by a host-side
adapter; requiring `command -v code` is not a platform limitation.

One concrete routing trap: the launcher checks `VSCODE_IPC_HOOK_CLI` and can
delegate to a remote CLI found on PATH. The installation design should construct
the intended local invocation environment and preserve the correct profile and
user-data context. Blindly inheriting an integrated terminal's routing state is
not proof that the local companion was installed. [Launcher routing][vs-launcher]

## Companion-owned reload: useful precedent and limits

The platform need not reactivate an extension for that extension to manage its
own runtime. A stable entry can own a management channel and the VSCode adapter,
load one companion runtime generation, stop it, and load another. This is a
candidate architecture, not a proven migration or an adopted design.

The existing [activation adapter][local-extension] and `PeerEnv` already separate
most behavior from the real `vscode` namespace. Passing that adapter into loaded
code also keeps VSCode API ownership at the recognized extension entry. Loading
code from an arbitrary external directory should not be assumed to give it the
same extension-specific API context. The host associates module loading with
extension locations. [Host module loading][vs-host-node],
[extension path index and activation context][vs-host-common]

Three systems help distinguish the useful parts from the claims they cannot
support:

| System | Borrowable evidence | Walk-away check: what remains when removed? |
|---|---|---|
| VSCode native VSIX management | Editor-owned profile registration, archive validation, temporary extraction, and installation events. It cannot establish active companion replacement. [Native installer][vs-install] | The VSIX, manifest, README, compiled source, and workspace documents are ordinary files. Removing Modaliser leaves the independently installed extension. Native extension removal may await host restart; live processes are separate from these legible artifacts. [Packaging contract][local-packaging], [management guide][marketplace-doc] |
| `@hediet/node-reload` | Its documented entry must enable tracking before importing reloadable modules. `hotReloadExportedItem` associates a replacement with disposal of the old instance. [Pinned README][reload-readme], [replacement source][reload-item] | The application modules remain readable source. Without the runtime dependency the unmodified loader import cannot execute; preserving ordinary activation requires an explicit non-reload path. Its untracked-item branch runs the supplied handler once. [Replacement source][reload-item] |
| `@tomjs/vite-plugin-vscode` | The pinned README promises webview HMR. Its extension build watcher runs an optional success callback; that is not evidence of listener/subscription replacement in a running extension. [Pinned README][vite-readme], [build source][vite-build] | Already built extension JS and webview HTML remain ordinary artifacts; rebuilding the configured project still needs the plugin or a replacement build recipe. [Pinned README][vite-readme] |

The Node reloader is evidence for an owned lifecycle, not a library adoption
recommendation. Its implementation intercepts `Module.prototype.require/load`
process-wide and uses private `_resolveFilename`. That brings a shared-host
interaction this companion does not need to assume. Its replacement callback
reloads the module, disposes the current value, then constructs the replacement.
**Source-derived failure condition:** if construction throws after disposal,
this function has no restoration branch for the disposed instance. No primary
production post-mortem was found proving failure recovery or legacy-companion
migration for this library. [Node interception][reload-node],
[replacement ordering][reload-item]

The historical VSCode request for automatic extension-development reload also
distinguishes webview HMR from extension-host code changes. Neither a webview demo
nor a development-window reload proves the required production lifecycle.
[VSCode issue 190917][reload-issue]

### Failure modes the lifecycle must answer

These are design obligations inferred from the cited contracts, not measured
failures of an unbuilt loader.

| Failure mode | Evidence and implication |
|---|---|
| Requiring a changed file returns old code | CommonJS caches by resolved filename. Deleting only the entry's cache key does not by itself invalidate its separately cached dependencies. An immutable build directory for the entire owned graph, or narrowly scoped graph eviction, needs an explicit policy. Existing references still need disposal. [Node module cache][node-cjs] |
| Clearing caches affects unrelated extensions | A host-wide cache sweep or module interception crosses the companion's boundary. Scope ownership to the companion payload; do not evict `vscode`, shared dependencies, or native addons. Node documents addon reload errors. [Node module cache][node-cjs], [reloader interception][reload-node] |
| ESM cache busting leaves mixed generations | ESM has its own cache; `require.cache` does not clear it. A query/fragment loads a separate module, but changing only the entry URL does not give unchanged dependency URLs new identities. Directory generation is a different operation from entry query busting. Long-run retention still needs measurement. [Node ESM cache and URLs][node-esm] |
| A watcher reacts to half a build or misses replacement | File events do not acknowledge complete publication. On macOS/Linux a watch attached to a replaced file can remain on the old inode. Publish a complete generation, then a selection record; a management request or reconciliation must handle missed/coalesced events. [Node watch caveats][node-fs], [native extraction precedent][vs-install] |
| Disk copy succeeds while the old runtime serves | Package version, disk marker, and live build are different facts. The current cached install gate only tests the marker at the version path, and an already-installed press returns early. A changed same-version build can leave the only retry action hidden. [Installed predicate and action][local-vscode], [installer marker][local-installer] |
| `deactivate()` is treated as complete teardown | The shipped function closes/unlinks the socket but does not dispose the focus subscription stored in `context.subscriptions`. VSCode separately disposes that array during host-owned deactivation; asynchronous disposers in the array are not awaited. The owned reload boundary must explicitly await its own teardown. [Companion wiring][local-extension], [host deactivation][vs-host-common], [ExtensionContext contract][vs-api] |
| Old accepted requests survive listener close | `net.Server.close()` stops new connections and waits for existing ones. The companion dispatches asynchronously. Quiesce or refuse old requests, including continuations already past their initial check, and bound draining without killing the shared host. [Node server close][node-net], [socket server][local-server] |
| The new registry answers an old row | A row addresses `(peer socket, token)`. Reusing an endpoint with a fresh token counter can redirect it. Preserve the addressing contract across every reload. The current allocator uses `Date.now`, PID, randomness, and existence checks; same-host rapid reload makes the PID stable, and an existence check does not remember a retired pathname. Test forced collisions/clock repetition rather than treating this as a proof of historical non-reuse. [Peer contract][local-peer], [allocator][local-paths] |
| Old and new instances both claim focus | The old callback survives until its disposable is invoked. A new write of `focused` is not revocation of that callback. Claim only when the new listener is ready; teardown must neither overwrite nor remove another window's claim. [Focus subscription][local-focus], [pointer write][local-pointer], [activation ordering][local-extension] |
| Replacement fails after old service stops | The stable management entry must remain able to report failure and retry. Keep a last usable payload; define whether recovery starts a fresh peer from it or leaves service unavailable with retry accessible. Do not resurrect old row addresses or announce the requested build on rollback. The reloader precedent has no transactional restoration in its replacement function. [Replacement source][reload-item], [peer contract][local-peer] |

The resulting live-success evidence must come from the serving instance: requested
content identity, active peer, and a response produced by that runtime in each
covered window. A build digest echoed from a manifest by an unchanged bootstrap
alone is insufficient. The current `parts` reply has protocol version 1 but no
build identity, so protocol compatibility cannot distinguish two developer
builds. [Reply construction][local-parts], [protocol specification][local-spec]

The stable entry is itself a compatibility boundary. Its manifest, activation
events, and already loaded bootstrap cannot be assumed to change through a
runtime swap. Design must state which build changes the resident loader can
accept, what happens on incompatibility, and how its bounded management operation
fits [the protocol exposure decision][local-protocol]. A generic workbench-command
passthrough is not needed to request one companion lifecycle operation.

## Legacy migration: the missing capability

The baseline's `activate(context)` returns `void`; its public extension API is
therefore not the CommonJS object containing the two lifecycle functions.
VSCode's `Extension.exports` is the **return value of activation**, and its public
`Extension` interface offers activation, not a deactivation/reload operation.
The actual host keeps the module and context-disposal machinery separately.
[Companion entry][local-extension], [public Extension contract][vs-api],
[activation result and host deactivation][vs-host-common]

The only incoming legacy wire operations are `parts`, `focus-terminal`, and
`focus-editor`. An unknown management method gets an error; there is no route
through that dispatch table to stop the listener or remove the focus callback.
[Legacy dispatch][local-dispatch]

| Evaluated migration | Why it does not establish the required handoff |
|---|---|
| Install over the same identity; disable/uninstall then reinstall | Disk/enablement state can change, but active removal is vetoed. Accepting Restart Extensions violates the shared-host boundary. [Active-removal source][vs-delta], [documented management flow][marketplace-doc] |
| Edit `main` or add a reload command on disk | The new hook is not in the already loaded entry. Neither existing module references nor the legacy method table become the new program. [Host loader][vs-host-node], [legacy dispatch][local-dispatch] |
| Install a helper or a differently named successor | This may activate as an addition, but it obtains no public legacy disposer. Both instances can retain focus subscriptions. A second identity or a new pointer write is not proof of old-peer quiescence. [Public API][vs-api], [focus policy][local-focus] |
| Ask `getExtension(...).activate()` or its `exports` to stop it | The shipped activation returns no management API. Reaching the public extension object does not expose the host's retained context. [Public API][vs-api], [activation result][vs-host-common], [companion entry][local-extension] |
| Import the legacy entry file directly and call its CommonJS `deactivate` export | This is not its public VSCode API. Even if it resolves the existing cached module, that function does not dispose the separately retained focus subscription. If it resolves a new module, its globals do not own the original listener. [Companion teardown][local-extension], [Node cache semantics][node-cjs] |
| Unlink the socket, overwrite the pointer, or move to another namespace | Unlinking does not invoke callback disposal. The old subscriber can write again; a new namespace can bypass it but leaves the old listener/subscription alive. That would change the required migration outcome, not prove it. [Legacy ownership][local-extension], [pointer callback][local-focus] |
| Move the running legacy extension into a private host | Experimental affinity allocation preserves existing locations and refuses new configured affinity after hosts are running. It is not a supported retroactive isolation mechanism. [Affinity allocation][vs-affinity] |
| Debugger injection, private extension-service calls, or host termination | These are outside the commissioned supported-mechanism investigation; none was attempted. They cannot serve as evidence for a supported, companion-only installation contract. |

**Bounded incompatibility:** for this shipped entry and inspected VSCode version,
the evaluated supported routes supply neither a call into the resident companion
that releases all its effects, nor a platform operation that removes just that
active extension. Future loaders do not retroactively supply this missing first
handoff. This is not a proof against arbitrary code injection or a future VSCode
API, and no such workaround has been validated here.

No primary source was found documenting a supported single-active-extension
reload that disposes an arbitrary legacy extension's subscriptions while its
shared host continues. The positive evidence above is stronger than that search
silence: the relevant public interface, registry veto, and actual legacy
ownership are all identified. The design session must expose this exact conflict
if it cannot establish another compliant mechanism. At the survey boundary, a
one-time restart, a legacy peer left running under a new namespace, or
fresh-install-only delivery was not an authorized substitute. The later approved
coexistence exception is recorded under "Design handoff and adoption" below;
the source finding remains unchanged.

## Smallest decisive real-editor experiments

These experiments are **specified, not run**. Before any of them, load
`using-testanyware`, create a clone owned by that experiment, and run all GUI,
installation, process observation, and socket probes inside it. Stop only that
clone when finished. Never use the developer's live VSCode, sockets, or Groves.

Use the pinned editor build, two already open windows on distinct folders,
two editor groups with distinguishable tabs, and integrated terminal work in
each. Start an independent sentinel extension **before** installing the
companion. It should record its activation nonce, host PID/start time, monotonically
increasing heartbeats, and a callable response. Keep a terminal job with its own
PID/start time, persistent nonce, and monotonically appended output; include a
disposable Grove running in the guest for final acceptance.

Record app/main-process identity, OS window identities, renderer process
identities, all relevant extension-host identities, terminal job identities,
sentinel activation nonces, and observations immediately before/during/after the
operation. PID alone is insufficient without start time/nonce. A surviving
terminal job alone does not establish that the extension hosts stayed unchanged;
the independent sentinel and host/renderer observations test that separate
requirement. Set an observable heartbeat-gap threshold for the experiment rather
than calling every delay a restart.

| Experiment | Minimal operation and decisive observations |
|---|---|
| **F — first native installation** | Start both windows without the companion. Install the built VSIX using the absolute bundle CLI with `code` absent from PATH. Require actual requested-build behavior from both windows without focus cycling first; then switch focus and verify their pointer/peer responses. Open a third window later and verify its build. Check process identities and sentinel/job continuity. Repeat the profile-sensitive part with one non-default profile and explicit `--profile`; an intentionally uninstalled profile is the negative control. |
| **L — active legacy migration** | Start the **unmodified shipped 1.0.0** in both windows before the candidate action; save each old peer and row. Prove the legacy peer answers and can claim focus. Install a distinguishable candidate while preserving process identities. Require requested-build behavior in both windows, disposal/quiescence of the old listeners, and no old focus claims after repeated window switches. Probe saved sockets directly. For any second-identity proposal, capture writes to the pointer and test the old socket even when the successor appears to win focus. A native disk install with old behavior still responding is a failed migration, even with exit status zero. |
| **U — later owned updates** | Only after the stable loader can legitimately be active, publish B over A, then C with B's package version but changed code, then repeat C. Change a transitive helper too, so a stale dependency cache cannot pass. Record the runtime-produced content identity and a distinctive response/action from every window, plus peer rotation or equivalent generation protection. Check old rows, focus switches, accepted in-flight requests, and a later-opened window. |
| **R — failure and retry** | Within U's fixture, publish an incomplete candidate, make runtime construction fail after preparation, and interrupt an installer between staging and publication. Require explicit per-window outcomes, no false live acknowledgment, a usable retry action, bounded service loss, and no disturbance to the sentinel or jobs. Repeat successful reloads with listener/subscription counts and memory observations; no claim of bounded retention follows from one swap. |

For L, changing the original entry to add instrumentation would invalidate the
legacy premise. Use an external guest-side socket/filesystem observer and the
independent sentinel, not an injected hook. For a proposed mechanism that exposes
no direct subscription count, “the final pointer usually names the new peer”
cannot prove disposal: direct lifecycle evidence or observed old writes can
disprove the claim, and lack of such evidence must remain a limitation.

The offline seams cover complementary properties: the shared installer in
temporary directories; Modaliser's payload input and recording shell runner;
and a single owned companion lifecycle above `PeerEnv` with temporary sockets.
Force endpoint collisions, stale actions, teardown failures, repeated requests,
and partial per-window acknowledgment there. Keep them inert by default under
[the outward-effects ADR][local-seams]. Those tests do not replace F/L/U's
real-editor evidence.

## Design handoff and adoption

The [companion packaging decision][local-packaging] adopts this survey's
correction to the startup-only premise and its separation of disk installation
from live replacement. [Companion installation](../specs/companion-installation.md)
records the agreed behavioral contract and the still-unresolved runtime mechanism.
[Legacy companion migration keeps the host running](../adr/legacy-companion-migration-keeps-the-host-running.md)
records the human's approval of temporary legacy coexistence and the requirement
to test it. The survey's legacy-disposal finding remains valid; the accepted
requirement changed. No complete reload architecture has been adopted.

For experiment L, apply that exception: continuing legacy responses and old
pointer writes are expected and must be observed explicitly; new routing must
remain independent. Establish how later windows avoid starting another legacy
instance. The original immediate-disposal criteria still apply to later owned
runtime replacements, not to that first resident legacy instance. No experiment
result is claimed by this adoption note.

The design consumer must settle the legacy conflict before treating a stable
loader as a deliverable solution. The remaining concrete decisions are:

- Supported editor/profile/user-data coverage and how to enumerate or otherwise
  account for open windows, including an absent or wedged companion. The existing
  focused-pointer protocol names one peer, not the complete set of windows.
- Separate package version, immutable payload identity, selected disk build, and
  runtime acknowledgment; define per-window partial success and retry.
- Ownership of the stable entry, runtime compatibility, payload publication,
  in-flight work, subscription teardown, pointer claims, and non-recurring peer
  identities under repeated same-host reload.
- Preserve explicit installation consent and app-bundled/source-checkout entry
  points. Put packaging changes and runtime changes behind the agreed seams.

No architecture is adopted by this survey, and no new ADR is warranted yet.
As a mechanism is settled, the design must reconcile [the packaging ADR][local-packaging],
[protocol exposure][local-protocol], [peer addressing][local-peer], the
[window-parts spec][local-spec], and the companion glossary as it adopts findings.
The packaging decision now removes the blanket startup-only explanation without
promising that the current copy installer provides live replacement, with the
two-way survey/ADR bridge above. Release-facing restart instructions
must change only with the implementation and editor evidence that replace them.

Search silence remains explicit: no production migration proof was found for
the hot-reload libraries; no primary evidence established the native CLI's
all-open-window timing here; and no supported complete legacy handoff was found.
These are unresolved evidence boundaries, not permission to report disk state
as live success.

[vs-delta]: https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/services/extensions/common/abstractExtensionService.ts#L184-L455
[vs-cli]: https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/code/node/cli.ts#L125-L146
[vs-cli-process]: https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/code/node/cliProcessMain.ts#L305-L328
[vs-cli-install]: https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/platform/extensionManagement/common/extensionManagementCLI.ts#L180-L327
[vs-install]: https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/platform/extensionManagement/node/extensionManagementService.ts
[vs-watcher]: https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/platform/extensionManagement/node/extensionsWatcher.ts#L135-L217
[vs-native-profile]: https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/services/extensionManagement/electron-browser/nativeExtensionManagementService.ts#L39-L41
[vs-profile-channel]: https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/services/extensionManagement/common/extensionManagementChannelClient.ts#L54-L66
[vs-workbench]: https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/services/extensionManagement/common/extensionManagementService.ts#L135-L174
[vs-host-common]: https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/api/common/extHostExtensionService.ts
[vs-host-node]: https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/api/node/extHostExtensionService.ts#L180-L225
[vs-api]: https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vscode-dts/vscode.d.ts#L8331-L8432
[vs-affinity]: https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/services/extensions/common/extensionRunningLocationTracker.ts#L149-L211
[vs-launcher]: https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/resources/darwin/bin/code.sh
[cli-doc]: https://code.visualstudio.com/docs/configure/command-line
[marketplace-doc]: https://code.visualstudio.com/docs/configure/extensions/extension-marketplace
[profiles-doc]: https://code.visualstudio.com/docs/configure/profiles
[host-doc]: https://code.visualstudio.com/api/advanced-topics/extension-host
[apple-running]: https://developer.apple.com/documentation/appkit/nsrunningapplication/bundleurl
[apple-resolve]: https://developer.apple.com/documentation/appkit/nsworkspace/urlforapplication(withbundleidentifier:)
[node-cjs]: https://nodejs.org/download/release/v22.20.0/docs/api/modules.html#caching
[node-esm]: https://nodejs.org/download/release/v22.20.0/docs/api/esm.html#urls
[node-net]: https://nodejs.org/download/release/v22.20.0/docs/api/net.html#serverclosecallback
[node-fs]: https://nodejs.org/download/release/v22.20.0/docs/api/fs.html#caveats
[reload-readme]: https://github.com/hediet/node-reload/blob/7797880267f4328e578d9d7cc9cf25a1f03ba0fc/README.md
[reload-item]: https://github.com/hediet/node-reload/blob/7797880267f4328e578d9d7cc9cf25a1f03ba0fc/src/hotReloadExportedItem.ts
[reload-node]: https://github.com/hediet/node-reload/blob/7797880267f4328e578d9d7cc9cf25a1f03ba0fc/src/nodeApi.ts
[vite-readme]: https://github.com/tomjs/vite-plugin-vscode/blob/f4f23d5ba0846e0df604f8d926a3643b4e6316ad/README.md
[vite-build]: https://github.com/tomjs/vite-plugin-vscode/blob/f4f23d5ba0846e0df604f8d926a3643b4e6316ad/src/build.ts
[reload-issue]: https://github.com/microsoft/vscode/issues/190917
[local-manifest]: ../../vscode-extension/package.json
[local-extension]: ../../vscode-extension/src/extension.ts
[local-focus]: ../../vscode-extension/src/focusPointer.ts
[local-pointer]: ../../vscode-extension/src/pointer.ts
[local-dispatch]: ../../vscode-extension/src/dispatch.ts
[local-server]: ../../vscode-extension/src/server.ts
[local-paths]: ../../vscode-extension/src/paths.ts
[local-parts]: ../../vscode-extension/src/parts.ts
[local-installer]: ../../scripts/install-companion-payload.sh
[local-checkout]: ../../scripts/install-vscode-extension.sh
[local-vscode]: ../../Sources/Modaliser/Scheme/lib/modaliser/apps/vscode.sld
[local-app]: ../../Sources/Modaliser/AppLibrary.swift
[local-spec]: ../specs/vscode-window-parts.md
[local-protocol]: ../adr/0026-vscode-parts-come-from-a-companion-extension.md
[local-peer]: ../adr/0027-vscode-window-addressed-by-pointer-acted-on-by-peer.md
[local-packaging]: ../adr/0028-companion-extension-ships-in-the-app-and-installs-on-request.md
[local-seams]: ../adr/0023-native-reach-is-host-installed.md
