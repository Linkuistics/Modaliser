# custom-native-permission-row-entry-k189

**Integrates:** custom-native-permission-row-entry-k187

## Goal

Triage the review's findings against docs/specs/native-permission-row-entry.md
and apply the real ones, so that custom-native-permission-row-execution-k188
plans materialization and finite execution against a reconciled protocol.

## Context

- Read the findings from the review leaf's own commit
  (custom-native-permission-row-entry-k187). This body carries the handle and
  not the list, so that rejecting a finding remains a legitimate outcome.
- docs/specs/native-permission-row-entry.md is the artifact;
  docs/specs/vscode-native-editor-transaction.md links it and must stay
  consistent with whatever the reconciled protocol says.
- The retained seams the review cites: docs/research/custom-permission-verdict-evidence
  (worker, loss route, source arbitration), docs/research/custom-permission-entry-history-evidence
  (checkbox helper, setup journals, Accessibility pane snapshots) and
  docs/research/custom-native-permission-entry-sequence.md (k171 timing).
- The human's scope choice is settled: keep the native criterion and design
  the row-removal experiment. No finding reopens it, and no finding changes
  the global guest allowance.

## Done when

1. Every finding in the review's commit is classified in this leaf's running
   log: applied, rejected with the reason, or recorded in the spec as an
   accepted experimental limit with its consequence.
2. Accepted findings are applied to docs/specs/native-permission-row-entry.md,
   and to CONTEXT.md or the transaction spec where a finding lands there,
   without changing the native criterion, the guest allowance, any frozen
   evidence, native source or strict oracle.
3. All relative links in the touched documents resolve, and the transaction
   spec's link paragraph and the parent brief remain consistent with the
   reconciled protocol.
4. No guest, native measurement or instrument build occurs here.

## Notes

Inspection and document edits only. The integrate allowance permits one narrow
in-session reviewer; externalize any substantial redesign as a new producer
review chain beside this leaf rather than absorbing it. Preserve every
predecessor evidence directory and every original acceptance owner.
