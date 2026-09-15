# custom-native-permission-helper-capture-k218

## Goal
Repair the copied guest helper's capture receipt path before k217 consumes it,
with executable inert launcher/capture controls and preserved predecessor bytes.

## Context
k213 found an apparent out-of-scope defect in frozen tools/helper.mjs capture:
after screencapture returns, it references operation, sequence and stderrPath
from the separate native() function. These are not in capture's scope. Also
capture errors are caught/journaled by the controller while the CLI's local
evidenceComplete variable is never set false. Reproduce and triage these exact
claims rather than assuming the documentation proves capture behavior.

## Done when
Copy before repair; preserve k207/helper-result and native/composition receipts.
Exercise successful and failed capture through the actual copied launcher with
inert executable seams, never the host desktop. Ensure responsible capture
failure reaches the CLI result, while declared semantic steps and native prefix
classification retain their documented behavior. Consume k213's copied complete-
ancestry controller in the new launcher and verify all controller requests use
it. Freeze runnable inputs/results and hand the checked launcher to k217. No
guest, reservation or admission; responsible-process native permission/content
validation remains k192's runtime obligation.
