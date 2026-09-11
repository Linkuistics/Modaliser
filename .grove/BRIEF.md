# Modaliser companion live installation — brief

## Goal

Install and update the VSCode companion while VSCode stays in use. The user's
reason is that they virtually always have Groves running and cannot restart the
editor. Only the Modaliser companion may reload; the window, shared extension
host, other extensions, terminals, and running Groves must remain undisturbed.

## Done when

- Both the confirmed install action in Modaliser and the source-checkout
  installer can make the requested companion build live without restarting
  VSCode, reloading a window, or restarting a shared extension host.
- Fresh installation, replacement of an already running shipped companion,
  later upgrades, and changed developer builds with the same package version
  are covered. A migration that requires a one-time restart does not meet the
  user's requirement.
- The requested build becomes usable in already open supported VSCode windows;
  later windows start with that build. A brief interruption of companion service
  is acceptable. Installation on disk alone is not reported as live success.
- Failure leaves running work undisturbed, reports what did and did not take
  effect, and permits retry. A disk marker must not hide the only recovery action
  while an old companion is still serving requests.
- Reload preserves the existing peer/token targeting contract: an old row must
  never act on a different window or part after replacement. Focus-pointer
  ownership, listener disposal, and repeated reloads are verified, with only the
  approved first-migration legacy exception below.
- The real-editor checks below establish the no-restart property. Relevant
  automated tests pass, and the ADRs, glossary, installed README, release-facing
  instructions, and installer messages describe the resulting behavior.

## Decomposition

The user also requested a top-level `v` / `VisualJJ` action on the VSCode overlay
that activates the VisualJJ sidebar. This independent addition is carried by
visualjj-sidebar-k5 and is part of this Grove's completion check. Its GUI
verification follows the same testanyware-only rule below.

The requirements and interruption boundary are settled in plan-k1. The mechanism
needs evidence before design: VSCode can add extensions live, but its native
replacement path refuses to remove an extension whose activation has started.
Resolve native installation, companion-owned reload, and migration from the
currently shipped activation-only companion before cutting implementation work.

- companion-live-install-k2 establishes platform and migration evidence.
- companion-live-install-k3 establishes the durable design from that evidence;
  its subtree now separates the agreed contract, the approved testanyware
  migration experiment, and the final lifecycle design.
- companion-live-install-k4 cuts working implementation increments from the
  settled design, with real-editor verification explicitly owned.

Keep the next increment small, but do not close this workstream on fresh
installation alone. A working upgrade of the existing companion is part of the
same user-facing outcome.

## Approved first-migration exception

After the supported-mechanism evidence showed that the shipped resident entry
has no complete shutdown hook, the human approved: "Allow the limited legacy
exception and test it." Only that existing legacy instance may retain its socket
and focus subscription until its host exits naturally. New Modaliser routing
must use the separately installed successor's independent namespace and must not
fall back to the legacy pointer. Old rows keep their original peer/token binding.
Later owned updates still require complete teardown; no editor/window/shared-host
restart is authorized. The experiment must also establish how later windows
avoid starting a new legacy instance. This exception changes the original
immediate-disposal condition only; it does not count as runtime evidence.

The durable decision is
`docs/adr/legacy-companion-migration-keeps-the-host-running.md`; the contract is
`docs/specs/companion-installation.md`. Run companion-live-migration-k7's isolated
testanyware experiment before companion-live-install-k8 adopts the final
lifecycle mechanism and companion-live-install-k4 plans implementation.

## Pointers

- ADR-0028: `docs/adr/0028-companion-extension-ships-in-the-app-and-installs-on-request.md`.
  Its restart-based installation assumption is precisely what this work changes;
  it is not an accepted exception to the new requirement. Preserve the existing
  explicit install request and bundled release workflow unless evidence warrants
  a separately recorded design change.
- ADR-0026 and ADR-0027, plus `docs/specs/vscode-window-parts.md`: the bounded
  companion protocol, window addressing, and peer/token contracts.
- ADR-0023: outward effects stay behind inert-by-default test seams.
- `docs/adr/legacy-companion-migration-keeps-the-host-running.md`: the human's
  approved legacy exception, which overrides the original disposal condition
  only for the first resident legacy instance.
- `docs/specs/companion-installation.md`: the durable live-install contract and
  its current evidence boundary.
- Glossary: VSCode companion extension, Companion payload, Peer, Token,
  Last-focused pointer file.
- Current install flow: `scripts/install-vscode-extension.sh`,
  `scripts/install-companion-payload.sh`, `scripts/build-app.sh`, and the
  companion-install section of `Sources/Modaliser/Scheme/lib/modaliser/apps/vscode.sld`.
- Current activation lifecycle: `vscode-extension/src/extension.ts`.

## Agreed test seams

The user confirmed: "Yes, use those test seams."

- Exercise the Modaliser install operation through its existing payload input
  and recording shell runner. Exercise installer filesystem effects in temporary
  directories through the shared installer entry point. Cover fresh installation,
  legacy migration, upgrade, same-version changed builds, repeated installation,
  and failed/partial replacement.
- Exercise the companion through its existing `PeerEnv` and real temporary-socket
  tests. Put reload ownership behind one lifecycle seam, as high as possible,
  covering disposal of listeners/subscriptions, peer identity, pointer ownership,
  stale actions, repeated reloads, and failed activation with a usable recovery.
- Use testanyware with isolated VSCode windows in a VM for the property fakes
  cannot establish. This is an explicit user requirement. Load the
  `using-testanyware` skill before any real-editor experiment, use a clone owned
  by that test session, and stop that clone when finished.
  Keep a Grove/terminal job and an independent extension active across install
  and upgrade, observe their continuity and app/window/extension-host identities,
  and demonstrate behavior from the requested companion build in each window.
  Include an already running copy of the currently shipped companion and a later
  opened window. Do not test reload by interrupting the user's live editor.

## Notes

The user additionally stated: "Make sure to test these using testanyware so you
don't interfere with my running sessions." Carry this instruction into every
leaf that performs real-editor checks. Pure offline tests may use the existing
inert seams and temporary directories; no GUI test may use the user's desktop.

The product questions do not meet the threshold for a full grilling: the user
has settled the goal and the interruption boundary. Remaining uncertainty is in
the technical mechanism and its evidence, not a request to reconsider the
no-restart requirement. Do not re-interview settled ground in later sessions.

This session's graph lookup could not start because a pre-coordination or
unverified codebase-memory generation was active. Project, generation, and graph
coverage are therefore unverified. The installation and lifecycle observations
above come from direct reads of the named sources; no exhaustive graph claim is
made. Re-establish graph availability in the next session without stopping other
sessions to obtain it.

The installed VSCode reports 1.137.0, commit
`645f29cc3176500b4b5762ba887cf2a7f0ffdf2c`. In that revision,
[`AbstractExtensionService.canRemoveExtension`](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/services/extensions/common/abstractExtensionService.ts)
returns false once activation has started, and `_canAddExtension` refuses an
already registered identity unless it is being removed. Installing a VSIX is a
candidate for fresh activation, not evidence that active upgrades work. The
shipped companion currently exposes activation/deactivation wiring and no
companion-owned reload lifecycle; migrating that running version needs its own
proof.

The settled behavioral contract and first-migration exception now live in the
durable spec and decision above. Keep them current as the experiments settle the
mechanism. Do not change release instructions to promise live reload before the
implementation and real-editor evidence support it.
