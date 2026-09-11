# Legacy companion migration keeps the host running

The first migration from the shipped companion may leave its resident instance
running until the host exits naturally. Modaliser then addresses a separately
installed successor through an independent routing namespace. This exception is
limited to that first migration: later updates must completely dispose the
runtime they replace. Installation never restarts VSCode, reloads a window, or
restarts a shared extension host.

The trade-off is temporary legacy resource retention in exchange for continuity
of the user's other extensions, terminals, and Groves. The human explicitly
approved this limited exception and required a testanyware experiment. **Approval
of the exception does not establish runtime feasibility or authorize reporting
live installation before it is observed.** The complete mechanism remains
unsettled in [Companion installation](../specs/companion-installation.md).

## Why this boundary is necessary

For the shipped `antony.modaliser-companion` 1.0.0 and the inspected VSCode
1.137.0, native installation does not remove an already active identity. The
legacy activation exposes no management API, and its own teardown does not own
the focus subscription retained in the extension context. A future loader
cannot provide that missing first handoff to code already running.
[Platform and migration evidence](../research/companion-live-install-a.md#legacy-migration-the-missing-capability)
identifies the exact interfaces and inspected versions; the pinned
[active-removal guard](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/services/extensions/common/abstractExtensionService.ts#L370-L404)
refuses removal once activation has started.

## What the exception permits

Legacy sockets and focus callbacks may remain alive, and their continued
responses must be reported as coexistence. Isolation means new Modaliser reads
and successor discovery never consult the legacy namespace. It does not mean
the old instance has been deactivated. Previously drawn legacy rows keep their
original peer/token addresses and can only reach the originally addressed part
or nothing; no token is forwarded or translated into the successor.

The successor's pointer and sockets must be independent of every write and
sweep the legacy instance can perform. Repeated installs must converge on one
successor identity. The migration must also establish how later windows start
the selected successor without starting another legacy instance, while already
open hosts continue. Partial results and retry remain explicit; a disk marker
cannot stand in for requested-build behavior.

The first isolated experiment must establish those properties and host/work
continuity before the lifecycle design is handed to implementation planning.
The installed payload, consent, and source-built release constraints remain in
[the companion packaging decision](0028-companion-extension-ships-in-the-app-and-installs-on-request.md).

## Alternatives

- **Require immediate complete legacy disposal.** The evaluated supported routes
  cannot establish it under the no-restart boundary. Reopen if the platform gains
  a supported single-active-extension teardown or a demonstrated complete hook
  is found in the shipped resident entry.
- **Require a one-time host restart.** Rejected because it interrupts the work
  the installation exists to preserve. No installer fallback may perform it.
- **Let the successor compete for the legacy pointer.** Rejected because the
  old focus callback can write again. A final pointer value is not isolation;
  separate routing and repeated focus-switch observations are required.
- **Manipulate private host state or inject a disposer.** Not selected: the
  accepted exception gives a route to investigate through native additions
  without depending on private deactivation machinery.
