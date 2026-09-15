# custom-native-permission-row-execution-k199

**Integrates:** custom-native-permission-row-execution-k198

## Goal

Triage the review's findings against the planned row-execution subtree
(the k183 Row execution charter, node briefs k190/k194 and leaves k191, k192,
k193, k195, k196, k197) and apply the real ones, so that the first live
execution node starts from a reconciled plan.

## Context

- Read the findings from the review leaf's own commit
  (custom-native-permission-row-execution-k198). This body carries the handle
  and not the list, so that rejecting a finding remains a legitimate outcome.
- The artifact is the tree itself: task bodies and the k183 charter. The
  reconciled protocol is docs/specs/native-permission-row-entry.md; k189 owns
  its dispositions and they are not reopened here.
- The findings cite Sources/Modaliser/LifecycleLibrary.swift,
  PermissionOnboardingWindow.swift, RequiredPermission.swift and
  ModaliserAppDelegate.swift, and the two retained candidate-build receipts
  under docs/research/custom-permission-authority-evidence and
  custom-permission-verdict-evidence. Verify against those, not the review's
  summary of them.

## Done when

1. Every finding in the review's commit is classified in this leaf's running
   log: applied, rejected with the reason, or recorded as an accepted
   experimental limit with its consequence stated where it binds.
2. Accepted findings are applied by reshaping the tree: charter text in the
   k183 brief, leaf bodies under k190/k194, and any leaf cut with the grow
   verbs. No source, spec, evidence, oracle or glossary edit; no guest, build
   or measurement.
3. The global allowance (one feasibility, two primary, at most one
   conditional slot), the human's native criterion and the approved
   row-operation scope are unchanged by every applied finding.
4. The tree remains valid for the driver: `grove-llm pick` returns the first
   live execution leaf and `brief-chain` resolves for it.

## Notes

The integrate allowance permits one narrow in-session reviewer. A finding
that demands the plan be rethought rather than repaired becomes a new
producer review chain beside this leaf, not an edit here.
