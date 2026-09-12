# provider-loading-observation-k32


## Goal
Measure provider loading versus native command settlement and the adapter's
100 ms post-command API-observation window, then reconcile provider acceptance.

## Context
Consume the k30 baseline and k31 focus remedy. The initial GUI pacing intervals
were not latency measurements. No production/instrumented command timing was
captured in k30, so correct selection does not establish a provider-load bound.

## Done when
- Use an owned TestAnyware clone and real custom/notebook/notebook-diff fixtures.
- Record command start/settlement, relevant tab/group API updates and provider
  readiness where observable, distinguishing initial and repeated/recreated
  loads. Verify that a slow pending command is not treated as a 100 ms timeout.
- Keep any diagnostic instrumentation separate from original/final-byte GUI
  controls; hash every measured input before/after and compare per item.
- Reconcile selection and discriminating keyboard-focus evidence for all three
  provider kinds after k31; carry explicit unavailable real-unknown coverage.
- Document versions, reproducible fixtures, outcomes and limits, stop the owned
  clone, and promote the provider result to the delivery brief. Fix or decompose
  outstanding failures before closing provider-editor-acceptance-k23.

## Notes
Final uniquely versioned installation and host restart boundaries remain k25.
