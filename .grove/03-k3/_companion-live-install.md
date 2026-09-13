# companion-live-install-k3 — brief

## Goal

Close the live-install design path on the human's decision to keep the existing
installation and user-controlled VSCode restart. The original design charter
below is no longer an active requirement.

## Done when

- The packaging decision and installation spec describe the retained flow, and
  the unused legacy-coexistence decision and its citations are reconciled.
- The experiment's owned VM is stopped, with no real-editor migration success
  claimed. The remaining migration/lifecycle leaves and their planning consumer
  are abandoned on the human's instruction.
- The root brief preserves the independent VisualJJ request and its testanyware
  verification requirement. No production change is needed for this closeout.

## Original goal

Design companion installation and replacement that meets the root brief's
no-window/no-shared-host-restart contract, using companion-live-install-k2's
evidence. Deliver the minimum coherent durable design/ADR changes needed for
companion-live-install-k4 to plan implementation.

## Context

- The requirements and test seams are settled in plan-k1 and the root brief.
  Synthesise them; do not re-run the requirements interview.
- Read companion-live-install-k2's evidence and the ADRs named by the root brief.
  ADR-0028's current restart assumption is not a permitted fallback.
- The no-restart boundary includes an already active legacy companion as well as
  later updates. First installation alone is not the requested outcome.
- The human approved a first-migration exception during the original design.
  Its record was removed when the no-restart requirement was withdrawn; the
  current installation choice is in
  `docs/adr/0028-companion-extension-ships-in-the-app-and-installs-on-request.md`.
  Under that earlier charter, immediate
  disposal of the resident legacy instance is no longer required; namespace
  isolation, honest coexistence reporting, eventual cessation of new legacy
  activations, and all other no-restart/targeting requirements still apply.

## Original done when

- The design names the installation/activation path, ownership of reload, how
  existing windows discover and acknowledge the requested build, and how later
  windows start with it. Distinguish package version, build identity, installed
  bytes, and active behavior where those distinctions affect correctness.
- Migration from the currently shipped companion, including the approved legacy
  exception, is justified by evidence. If no migration within that boundary is
  supported by the evidence, expose
  that exact incompatibility to the human rather than silently narrowing scope
  or designing a host restart.
- Later owned replacement has a bounded lifecycle: finish or refuse old work,
  dispose old listeners/subscriptions, maintain focus ownership, and prevent stale peer/token
  actions from reaching new parts. Define partial failure, retry, and repeated
  install behavior without leaving the install row falsely retired.
- Both released-app and developer installation remain usable. Packaged output
  is built from source, not committed as an unverified binary. Preserve existing
  intentional installation and tooling constraints, or record the evidence and
  trade-off for changing one.
- Durable design/ADR documents record the no-restart contract and chosen
  mechanism without duplicating the brief. Use the agreed seams and distinguish
  automated evidence from real-editor evidence still required.
- Resolve runtime feasibility gaps before handing the design to planning,
  cutting a focused experiment ahead of this leaf if needed. Decide whether the
  landed lifecycle design needs adversarial review. If so, place the review
  ahead of its planning consumer; integration is created only after findings.

## Decomposition

- companion-installation-contract-k6 records the agreed contract, the approved
  legacy exception, source-grounded documentation corrections, and this evidence
  dependency. It does not claim the entire node's design is complete.
- companion-live-migration-k7 performs the focused testanyware experiment and
  records the migration mechanism supported by its observations, or the exact
  residual gap. This runs before committing to a lifecycle design.
- companion-live-install-k8 settles the full loader/publication/acknowledgment
  lifecycle from that evidence, reconciles the durable artifact set, and decides
  adversarial review before the root planning consumer.

## Notes

A native VSIX installer is a candidate for first activation, not an established
answer for active upgrades. A stable bootstrap/reloadable payload must likewise
explain legacy migration before it can be a settled design.

The user requires testanyware for all real-editor experiments, using the
`using-testanyware` skill and an isolated clone. Their live editor and Groves
must not be the test environment. The next planning leaf already exists; do not
cut implementation leaves in this design session.

## Decisions (running log)

- The graph CLI cannot start because a pre-coordination or unverified generation
  is active. Project, generation, and coverage remain unverified. Use direct
  reads of the named lifecycle and installation sources; do not stop other
  sessions to obtain the graph.
- The shipped activation returns no public management API. Its socket dispatch
  accepts only the three existing part operations, and its exported deactivate
  function does not own the focus subscription retained in the VSCode context.
  Native active replacement and a future loader therefore do not establish the
  required first handoff. Keep this incompatibility explicit; do not adopt a
  loader as a complete design before resolving it.
- Ask the human about one limited alternative: permit the resident legacy
  instance to remain outside Modaliser's new routing until its host exits
  naturally, while a separately installed successor owns future reloads. This
  retains the no-restart boundary but changes immediate legacy disposal. The
  question was pending at that point; the later approval is recorded below and
  does not establish a runtime result.
- The human additionally requested a top-level `v` item on the VSCode overlay
  that activates the VisualJJ sidebar. Externalize this independent concern as
  visualjj-sidebar-k5, ahead of companion-live-install-k4. It must target the
  sidebar, preserve the user's composition, and carry the testanyware rule.
- No formal model can establish a missing platform or resident-code capability.
  Use the inspected API/source and an isolated-editor experiment for feasibility;
  reconsider lifecycle modelling only once a concrete migration exists.
- Record the agreed contract and the exact migration decision in
  `docs/specs/companion-installation.md`. Correct the packaging decision and
  payload glossary without claiming the current installer is live. The source
  guard was re-read at the pinned VSCode revision; the existing release messages
  remain implementation work. No lifecycle design has landed to review yet;
  decide its review after the migration mechanism and runtime feasibility settle.
- The human answered: "Allow the limited legacy exception and test it." Accept
  coexistence of the resident shipped legacy instance until natural host exit,
  limited to first migration. The no-window/no-shared-host-restart requirement
  remains intact; later owned reloads still require complete disposal. Runtime
  feasibility is not implied by this approval.
- Split this enlarged design task at the runtime-evidence seam. This session
  completes the contract/exception child; a focused design experiment uses
  testanyware to establish migration feasibility, and the following design child
  settles the full reload lifecycle before the existing planning consumer.
- The human then withdrew the no-restart requirement as overkill, accepting
  ordinary VSCode restarts, and asked to continue. Keep the current installer;
  abandon companion-live-migration-k7, companion-live-install-k8, and
  companion-live-install-k4. The experiment stopped at guest preflight without
  an editor install or runtime measurement; its owned VM was stopped. The root
  brief and durable installation documents carry the retained boundary forward.
