# custom-native-executor-lifecycle-k61

**Reviews:** custom-native-executor-lifecycle-k60

## Goal
Adversarially review the executor lifecycle design against k60's original
contract before further platform design or the actual-overlay experiment
consumes it.

## Context
Read the producer's committed diff, current native-transaction/window-parts
specs, glossary and both ownership abstractions with their verifier controls.
The source seams remain editorActivation.ts, server.ts, the Scheme VSCode
operation, UnixSocketLibrary.swift, AccessibilityLibrary.swift, ShellLibrary.swift
and SchemeEngine's callback fence. Resolve the producer commit by its handle.
k62 and k63 name bounded platform evidence questions; they supply no evidence
until performed.

## Done when
- Contest executor-loss recovery, identity reuse and exclusive lease ownership,
  the durable record's arm/issue/return/retirement order, corrupt or absent
  storage, alive-but-disconnected behavior, and effects outliving the caller.
  Determine whether the conditional recovery rules and evidence prerequisites
  meet the original contract without disguising an accepted permanent wedge.
- Contest global admission versus per-peer command draining, lost done and
  receipt-accepted replies, full recovery capacity, later explicit selection,
  peer replacement/window close, latest waiting selection and stale callbacks.
  Inspect the old-command confinement assumption independently of bookkeeping.
- Contest the Scheme/native division and the actual executability of its
  contracts: asynchronous framing, eval-lock reentry, cancellation reaching
  native work, issue fencing, final resolve/compare/set, truthful joining,
  exclusive runtime replacement and inert defaults. Check legacy compatibility.
- Treat accessibility preparation as a persistent write: inspect actor,
  application checks before marker exposure, journal ownership, cancellation,
  initiation budget and the possible preparation of an application whose later
  peer marker refuses. Check single-attempt and effect-completion claims.
- Challenge model scope, witnesses and falsification controls. Neither a
  nativeCompleted/certifyQuiescence event nor a positive abstract peer-generation
  replacement proves its platform implementation. Review the late-offer trace
  and both focused samplers without crediting the broad run's zero write counts.
- Produce findings only. Preserve requirements and use the review kind's
  integration handoff if warranted; place it before the next live sibling.
  No competing in-session reviewer, runtime bridge, host GUI or acceptance waiver.

## Notes
The producer's models concern ownership, not native focus or a complete dialog.
Review the complete artifact and original contract, not only these named doubts.
k57 retains automatic keyboard acceptance after design review and platform evidence.
