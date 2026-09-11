# webview-focus-recovery-k28


## Goal
Resolve keyboard focus after native navigation recreates a release-notes webview,
within the accepted saved group/slot/name contract.



## Context
Read docs/research/webview-initial-focus.md and webview-focus-evidence. The actual
input is TabInputWebview. Native next-editor navigation and a first native tab
click can leave the inner document unfocused even after ten seconds; body click
and later explicit native focus recover. An immediate extra focus command after
navigation failed in a guest-only experiment and was restored. Initial overlay
success was not consistent and must not be taken as a fixed result.

## Done when
- Use a newly owned testanyware clone; never drive host apps or reuse another
  session's clone. Recreate the guest using the retained setup and probes.
- Isolate the focus loss during webview recreation against installed/minimum
  VSCode source, including asynchronous focus/load ordering. Distinguish observer
  effects and timing from readiness rather than guessing a delay.
- Establish a supported native recovery within the existing contract and verify
  it with meaningful inert regression coverage plus fresh, never-body-clicked
  webview GUI controls from terminal focus. Include the already-selected case
  and re-navigation after the webview is hidden; observe keyboard effect before
  attaching the CDP observer. Preserve cancellation and one-command-at-a-time.
- If no supported recovery can meet the criterion, record the concrete limitation
  and escalate its acceptance to the human. Do not silently exempt native failures
  or mark webview delivery accepted; do not substitute DOM scripting/body clicks
  or arbitrary sleeps as the production solution.
- Retain versions/source citations/evidence and stop the owned clone. Host
  delivery and fresh companion identity remain with k25.

## Decisions (running log)
- 2026-09-11: Own fresh TestAnyware clone `webview-k28`; reuse the retained
  archives and observer paths inside that clone only. Graph startup again fails
  on an incompatible active generation; use bounded source fallback.
- 2026-09-11: The minimum 1.136.0 and installed-commit upstream preload and
  WebviewElement sources are byte-identical in the downloaded comparisons.
  Investigate focus/load ordering with native controls before proposing recovery;
  tab selection and command settlement alone do not establish inner readiness.

- 2026-09-11: Unmodified native next-editor navigation fails after hiding the
  webview, while explicit group focus on the already-visible webview recovers.
  Logging in the guest captures initial focus with empty iframe src, subsequent
  src assignment, and a delayed guard with active BODY/isFocused false, suppressing
  the focus send. Readiness can precede the failed guard; increasing its delay
  does not address that guard's lost-focus state. No production fix is established.
- 2026-09-11: Spend the one in-session doubt review on diagnostic instrumentation
  fidelity. An initial window reload loaded the preload logger but not the
  workbench logger; only the full guest Code restart with CachedData moved aside
  yields both. Do not treat file hashes alone as active-byte proof.
- 2026-09-11: The review's promotion-branch evidence gap is actionable: record
  saved wasFocused and promotion return separately; the corrected trace confirms
  false. Other findings are retained probe limitations: optional/throwing focus
  attempt versus success, omitted undefined fields, snapshot context coverage and
  outer-only timeout, instrumentation timing and send attempt versus receipt.
  No claim relies on those being stronger guarantees; no second review needed.
- 2026-09-11: Final restored-byte, no-debugging-port controls reproduce navigation
  failure and already-visible native focus success without CDP. Record the
  bounded native limitation in docs/research/webview-focus-recovery.md and route
  its acceptance to human requirements leaf webview-native-focus-acceptance-k29.
  No production change, inert behavioral regression, host delivery or exception
  is claimed. The parent keyboard-focus criterion stays open.
- 2026-09-11: Owned clone stop is confirmed. Retained command envelopes, per-path
  original/instrumented/restored hashes, error-free document evaluations, failing
  and positive trace predicates, deterministic probe generation, CSP hash, JS
  syntax and research-document links passed the checks recorded in
  docs/research/webview-recovery-evidence/verification.txt. Retire this leaf's
  documented-limitation branch; k29 keeps k26 and the delivery parent live.

## Diagnostic constraints
The diagnostic extension only observes TabInput classes. The CDP probe evaluates
read-only DOM expressions but its possible debugger/timing effects are not ruled
out. Discriminating VNC Tab probes run before it in the failing controls. The
native source has a 50 ms focus delayer and conditional load-time inner-frame
focus; source correspondence is a lead, not an event trace establishing causality.
