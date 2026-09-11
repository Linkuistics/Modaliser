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

## Notes
The diagnostic extension only observes TabInput classes. The CDP probe evaluates
read-only DOM expressions but its possible debugger/timing effects are not ruled
out. Discriminating VNC Tab probes run before it in the failing controls. The
native source has a 50 ms focus delayer and conditional load-time inner-frame
focus; source correspondence is a lead, not an event trace establishing causality.
