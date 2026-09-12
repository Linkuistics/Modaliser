# provider-focus-remedy-k35

## Goal
Deliver notebook-diff keyboard focus through the actual overlay using the remedy
established by provider-focus-remedy-k34.

## Context
Consume k34's design and `docs/research/provider-focus-diagnosis.md`. Keep the
existing saved peer/group/slot/name contract and inert outward test seams.

## Done when
- Implement the supported remedy at the designed seam, with failing-then-passing
  inert regression coverage for sequencing, target rejection and focus loss.
- In an owned TestAnyware clone, actual overlay selection from terminal-panel
  focus selects the intended notebook diff and delivers a discriminating cell
  key effect. Cover already-selected, hidden/reopened, and materially different
  content/layout cases required by the design. Recheck ordinary notebook focus.
- Retain native/click controls separately from actual overlay success. Record
  exact final bytes, immutable subjects and appropriate automated/GUI checks.
- Update durable docs and k31's handoff, stop only the owned clone, and leave
  host versioning/install to k25 and provider-loading measurements to k32.

## Notes
Pointer/click permission is already granted. No host GUI tests. No extension of
the Release Notes exception. If the design changes substantially, externalize
that concrete gap rather than pretending an unverified remedy is delivered.
