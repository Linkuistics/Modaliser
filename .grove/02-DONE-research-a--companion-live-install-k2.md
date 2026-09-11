# companion-live-install-k2

## Goal

Establish which mechanisms can make first installation and replacement of the
companion live while every VSCode window and shared extension host continues
running. Supply evidence for companion-live-install-k3's design, especially
migration of an already active copy of the shipped 1.0.0 companion.

## Context

- The root brief contains the user-set interruption boundary and agreed test
  seams; plan-k1 holds the user's own words. Neither is open for re-interview.
- VSCode 1.137.0 at commit `645f29cc3176500b4b5762ba887cf2a7f0ffdf2c` is the
  installed baseline. Inspect its source, with primary citations and version
  qualifications; distinguish a documented interface from an internal mechanism.
- `AbstractExtensionService` at that revision refuses removal once activation
  starts and refuses adding an already registered identity unless it is being
  removed. Its install-event path supports additions. These source observations
  do not prove that a CLI invocation activates this companion in existing windows.
- The shipped companion binds its server in `activate` and retains focus
  subscriptions in the VSCode context. Its `deactivate` closes the listener and
  unlinks its socket. Changing these functions on disk cannot change the instance
  already in memory; it has no owned reload contract.

## Done when

- A bounded, primary-source-cited evidence document answers the downstream design
  questions below. Pin inspected revisions and identify runtime claims still
  needing an isolated-editor experiment.
- Explain native installation through the running editor: new extensions,
  already active extensions, same-version installs, startup activation events,
  open windows, and profiles. Check whether Modaliser can locate the correct
  VSCode executable without requiring a user-installed `code` PATH shim.
- Compare native installation with a companion-owned reload lifecycle behind a
  stable entry point. Investigate failures involving module caches, incomplete
  payload publication, stale sockets, and subscription teardown, rather than
  relying on examples that merely announce hot reload.
- Answer legacy migration explicitly: how can an already active companion with
  no reload hook enter the new lifecycle under the user's exact no-window/no-host
  restart boundary? Do not introduce a one-time restart, assume a new hook was
  already loaded, or treat a second extension identity as proof the old peer has
  stopped claiming focus. If evaluated mechanisms cannot meet all constraints,
  state the incompatibility precisely for the design session to resolve.
- Identify the smallest decisive real-editor experiments for fresh installation,
  legacy migration, and later update. Specify observables that distinguish old
  from requested build behavior and prove continuity of unrelated work.

## Notes

One survey is commissioned; concentrate on these downstream design decisions.
The output is evidence, not permission to change the user's product contract.
Keep the bounded companion protocol and confirmed installation behavior in view.

The user explicitly requires testanyware. Load the `using-testanyware` skill and
use an isolated clone for any real VSCode experiment. Never install into, reload,
or otherwise drive the user's live editor or Groves. Stop only the clone created
for this work when finished. Do not mutate VSCode internals or inject through a
debugger while investigating what supported mechanisms can do.

## Decisions (running log)

- Pin platform observations to VSCode 1.137.0 commit
  `645f29cc3176500b4b5762ba887cf2a7f0ffdf2c`, confirmed by reading the installed
  app's manifests; inspect the matching upstream source without driving the
  user's editor. Separate source-supported behavior from VM acceptance evidence.
- The graph CLI cannot start because another pre-coordination or unverified
  generation is active. Use direct reads of the bounded installation, activation,
  socket, and focus-pointer sources; project, generation, and coverage remain
  unverified. Do not stop other sessions to repair the graph service.
- Native installation and live replacement are separate findings. The pinned
  editor watches new extension directories and profile metadata, correcting the
  startup-only premise in ADR-0028; active identity removal is still refused.
  Same-version profile keys are not build-content identities.
- The evaluated supported mechanisms cannot retire the active shipped 1.0.0
  companion's focus subscription under the no-window/no-host-restart boundary.
  Report this bounded incompatibility to companion-live-install-k3; do not weaken
  the contract, invent a legacy hook, or adopt a second identity as a proven migration.
- This leaf supplies source evidence and decisive experiment specifications.
  Real-editor acceptance remains unperformed and explicitly assigned downstream;
  no VM or editor is launched by this survey.

## Deliverable

`docs/research/companion-live-install-a.md` records the pinned source evidence,
native installation/profile paths, stable-loader prior art and failure modes,
bounded legacy incompatibility, and the F/L/U/R isolated-editor experiments.
The design consumer is companion-live-install-k3; no implementation or product
contract change is adopted by this research leaf.
