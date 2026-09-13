# provider-loading-observation-k32


## Goal
Measure provider loading versus native command settlement and the adapter's
100 ms post-command API-observation window, then reconcile provider acceptance.

## Context
Consume the k30 baseline, k36's independent custom acceptance and k38's browser
evidence. There is no notebook-remedy dependency; k39/k35 are abandoned.
The initial GUI pacing intervals
were not latency measurements. No production/instrumented command timing was
captured in k30, so correct selection does not establish a provider-load bound.

## Done when
- Use an owned TestAnyware clone and real custom/notebook/notebook-diff fixtures;
  include the now-verified Integrated Browser as the real unknown-kind case.
- Record command start/settlement, relevant tab/group API updates and provider
  readiness where observable, distinguishing initial and repeated/recreated
  loads. Verify that a slow pending command is not treated as a 100 ms timeout.
  The window begins after command settlement and bounds observation of selection
  progress, not provider-content readiness. There is no established loading
  defect to repair unless these measurements demonstrate one.
- Keep any diagnostic instrumentation separate from original/final-byte GUI
  controls; hash every measured input before/after and compare per item.
- Reconcile provider row selection, notebook's passing cell focus, custom's
  discriminating key probe and browser reading focus. Record notebook-diff's
  actual native cell-focus failure as the retained limitation; its remedy is
  outside this delivery. Use fresh terminal input controls for any new key probe.
- Document versions, reproducible fixtures, outcomes and limits, stop the owned
  clone, and promote the provider result to the delivery brief. Fix or decompose
  outstanding in-scope failures before closing provider-editor-acceptance-k23.

## Notes
Final uniquely versioned installation and host restart boundaries remain k25.
