# all-tab-dispatch-k21


## Goal
Implement the all-type editor activation mechanism settled by
tab-activation-contract-k20, preserving its explicit identity guarantees.



## Context
The all-tab-activation-k17 brief retains the original obligations. Read the
design outcome and notebook-selection-races-k16 tests before changing dispatch.

## Done when
- Every listed type has working bounded activation; editor-grid terminals are
  included as required, with the terminal listing relationship documented.
- Inert tests fail then pass for stale/closed/replaced targets, duplicate
  resources, reordered tabs/groups, pending commands/loads, focus changes and
  overlapping requests. Exercise the real adapter seam as well as policy.
- Reconcile the spec, glossary, comments, fixtures and affected consumers with
  the accepted behavior; preserve the bounded token-based wire protocol.
- Automated checks pass and the exact remaining GUI acceptance cases are
  handed to all-editor-delivery-k18. Do not reuse companion 1.3.0 for new bytes.

## Notes
Do not implement the positional fallback under an atomic-identity claim. If the
design cannot meet the brief, follow its explicit human decision rather than
treating this implementation leaf as approval to weaken the contract.
