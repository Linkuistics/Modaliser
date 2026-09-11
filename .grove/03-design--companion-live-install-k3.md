# companion-live-install-k3

## Goal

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

## Done when

- The design names the installation/activation path, ownership of reload, how
  existing windows discover and acknowledge the requested build, and how later
  windows start with it. Distinguish package version, build identity, installed
  bytes, and active behavior where those distinctions affect correctness.
- Migration from the currently shipped companion is justified by evidence. If
  no migration within the user's boundary is supported by the evidence, expose
  that exact incompatibility to the human rather than silently narrowing scope
  or designing a host restart.
- Replacement owns a bounded lifecycle: finish or refuse old work, dispose old
  listeners/subscriptions, maintain focus ownership, and prevent stale peer/token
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

## Notes

A native VSIX installer is a candidate for first activation, not an established
answer for active upgrades. A stable bootstrap/reloadable payload must likewise
explain legacy migration before it can be a settled design.

The user requires testanyware for all real-editor experiments, using the
`using-testanyware` skill and an isolated clone. Their live editor and Groves
must not be the test environment. The next planning leaf already exists; do not
cut implementation leaves in this design session.
