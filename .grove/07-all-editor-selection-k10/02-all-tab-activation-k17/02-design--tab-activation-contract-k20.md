# tab-activation-contract-k20


## Goal
Resolve how all editor types can be activated under the exact-existing-tab
contract, including the extension-host/workbench race.



## Context
Consume `docs/research/vscode-tab-activation-boundary.md` and its actual-handler
replay. The command's promise does not represent editor loading completion.
Source evidence is bounded; this is not proof no other mechanism exists.

## Done when
- Establish a source-supported activation mechanism for every tab type and
  group, including terminal-to-editor focus, preview and overlapping loads.
- State where identity is checked relative to the workbench mutation. An index
  check on the extension replica or a post-action check is not atomic identity.
- If only best-effort positional selection is available, bring the concrete
  trade-off to the human before relaxing the parent's no-substitute requirement.
  Do not abandon the requested all-editor work or approve workbench injection
  by implication. A bounded identity operation would need its own support and
  lifecycle evidence.
- Update the current-state contract and sharpen all-tab-dispatch-k21 with the
  accepted mechanism, race behavior and test seam. Reconcile the parent criteria
  only if the human explicitly changes them.

## Notes
Check API/source compatibility with the manifest minimum as well as the
installed editor. A fixed command name alone is not an identity guarantee.
