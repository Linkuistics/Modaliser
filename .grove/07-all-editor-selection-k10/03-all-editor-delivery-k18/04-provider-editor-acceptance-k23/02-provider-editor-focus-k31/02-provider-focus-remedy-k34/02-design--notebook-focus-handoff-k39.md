# notebook-focus-handoff-k39


## Goal
Complete the unresolved notebook-diff target and selection-completion design
from provider-focus-remedy-k34 after the Integrated Browser priority work.

## Context
Consume `docs/research/provider-accessibility-targets.md` and the k33 diagnosis.
Direct AX activation exposes native cell text areas, including DOM class
ancestry, but no AX focus or targeted click has been tried. The current
one-way notification gives Modaliser no selection-completion result.

## Done when
- Satisfy the original k34 node contract with a live focus-action proof and
  explicit saved-target/owning-window/sequencing behavior, including split
  groups and absent/collapsed/hidden content.
- Prefer any applicable remedy already established by integrated-browser-focus-k38
  and its successors. Do not duplicate a native handoff or add an independent
  worker with competing cancellation rules.
- Verify target semantics against both installed and minimum supported source.
  AX tree positions and DOM classes in one fixture are evidence to investigate,
  not stable peer/group identities. Re-read live targets before any action.
- Update the spec and hand concrete implementation/acceptance cases to
  provider-focus-remedy-k35. Preserve inert seams and isolated GUI controls;
  stop only the owned clone.

## Notes
The human does not use notebooks and prioritizes Integrated Browser. This leaf
remains later work; its diagnosis must not substitute for browser acceptance.
