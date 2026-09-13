# custom-native-peer-retirement-k69

**Integrates:** custom-native-peer-retirement-k68

## Goal
Triage the review's findings on the peer-process binding and terminal
reclamation design and apply the real ones to the candidate transaction spec,
its lifecycle abstraction, the parent spec, the glossary, the research note's
stated limits and the live runtime-experiment leaf, before
custom-native-storage-recovery-k67 consumes the contract.

## Context
Read the findings from the review leaf's own commit; they are anchored to
`docs/research/rejected-native-editor-transaction.md` at `493a11c6`, which no later
change has touched. The producer's decisions are in
custom-native-peer-retirement-k66 and the k65 brief. The review ran nothing
and spent no reviewer; this leaf may spend one narrow reviewer on a
non-mechanical change.

## Done when
- Each finding is classified and the accepted ones are applied in place: the
  spec's phase and receiver tables and validation seams, the parent spec's and
  glossary's cross-references, the research note's limits, and the body of
  whichever live leaf is to own the deferred actual-companion binding and
  surviving-window host-reload check. Where a change alters an ownership rule
  the lifecycle abstraction claims to cover, update the abstraction and rerun
  its verifier; where it does not, name the separate verification relied on.
- Rejected findings are recorded with the reason in this leaf's running log,
  not silently dropped.
- The k67, k62, k63 and k57 boundaries are preserved: no storage-recovery
  design, runtime bridge, native focus effect, shipping wire method,
  implementation planning or custom-editor waiver is introduced here.
  Substantial redesign is externalised as a new producer review chain beside
  this leaf rather than absorbed.

## Notes
The two medium findings concern the unspecified identity-opening phase
machine and the unowned deferral of the actual extension-host check; resolve
or explicitly accept them before k67 reads the contract as settled. Peer
retirement still certifies neither native-effect completion nor physical
command drain.

## Decisions (running log)

- Read review k68 from its own commit f8758ef7 against producer 493a11c6.
  The Jujutsu working copy starts empty. Graph startup refuses an incompatible
  active generation; no project, generation or coverage is established. Use
  bounded document/source reads without stopping other sessions.
- Finding 1 is a contract stated unclearly: specify identify/identified/begin
  states, both actors' opening deadlines, closed failure handling and the shared
  two-stream bound. Reservation precedes begin, not identify. Put the opening
  and shared-descriptor checks in normative Validation at the existing runtime
  seam; neither ownership abstraction covers this phase/queue composition.
- Finding 2 is a real reconciliation issue: k57 owns actual-companion process
  binding and extension-host reload in a surviving window. k65 retains its
  full completion condition until that evidence exists; k67 can consume the
  conditional storage contract without claiming the runtime check passed.
- Finding 5 is a contract stated unclearly: sweep first, then bounded replay
  only for the selected original peer, then capacity preflight and opening.
  Persist every nonempty deletion batch even with spare capacity; failure
  refuses that selection and retains the entries. No write for an empty batch.
  This clarifies the existing storage-failure rule; atomic persistence and
  repair remain k67. Both models abstract successful storage and exclude
  this transport ordering, so no ownership transition changes.
- Finding 3 is a real evidence-precision issue: add listener-owner inheritance,
  zombie unknown/retain classification, prompt-reaping dependence, injected
  EPERM and all-exited native full-table limits. Verify proc_info, socket
  lookup and fork source bytes against the retained SHA-256 manifest.
  Reject the review's kern_exec.c:2732 citation as noise: the pinned exec
  start-stamp copy is in kern_fork.c:1124-1127. The web reader returned different
  line/content views; direct fetched bytes match the manifest and govern.
- Finding 4 is a visible trade-off: record unique-ID/version observation as
  an unselected alternative, reopening if conservative retention impedes
  required recovery. Do not change a sound checked predicate merely to obtain
  a stronger key. Unique ID alone does not turn same-process exec into death;
  an incarnation-version rule would need its own binding/retirement evidence.
- Finding 6 is a real documentation gap: record rejection of age eviction and
  add socket-bound kernel evidence to the adoption ADR checklist. Executor
  registration/lease remains k62; explicitly require evaluating the shared
  observation predicate there, without claiming a socket challenge proves
  host-owned executor registration. No shipping ADR is earned by this
  unimplemented candidate and the existing ADR set stays intact.
- Spend the one narrow reviewer on opening event sequences and ownership:
  the compiler/models cannot establish the phase/queue contract. Its one
  finding is real: storage may finish after pre-begin expiry while the executor
  lives, leaving a durable reservation without a companion activation identity.
  The predecessor-exit and complete-tuple receipt rules do not retire it.
  Externalize that ownership design as custom-native-opening-retirement-k70
  before k67, requiring its same-stem design review before consumption. Keep
  the gap explicit in the candidate and consumers; no speculative retirement
  transition or model claim is added here. No second reviewer is spent.
- Reconcile k65's Done when into source/headless design plus explicit ownership
  of actual runtime acceptance in k55/k57. This removes the subtree-close
  dependency cycle without removing the required binding/reload check.
- Verification: all 11 changed Markdown files have no trailing whitespace and
  all 49 relative links resolve; the phase table includes identify, identified
  and begin. The nine model/probe/verifier subject digests match the retained
  worker, lifecycle and native reports. These are fresh integrity checks, not
  new test runs: ownership models, probes, reports and production source are
  unchanged. Phase/stream and storage-failure checks remain explicitly required
  at the runtime seam, with pre-begin retirement first assigned to k70.
  No GUI, host installation or native effect was run. k70 and k67 remain live,
  so retiring this integration closes no parent node.
