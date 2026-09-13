# custom-native-executor-lifecycle-k64

**Integrates:** custom-native-executor-lifecycle-k61

## Goal
Triage the review's findings on the executor lifecycle design and apply the
real ones to `docs/research/rejected-native-editor-transaction.md`, its lifecycle
abstraction, the parent window-parts spec and the glossary, before k62 and k63
build on the contract.

## Context
Read the findings from the review leaf's own commit; they are anchored to the
spec at `10129a7`, which no later change has touched. The producer's decisions
are in `custom-native-executor-lifecycle-k60` and the k55 brief. The review ran
nothing and spent no reviewer; this leaf may spend one narrow reviewer on a
non-mechanical change.

## Done when
- Each finding is classified and the accepted ones are applied in place: spec
  text, admission and recovery rules, the companion-side queue, the seam
  contracts, and the parent spec's and glossary's cross-references. Where a
  change alters an ownership rule the lifecycle abstraction claims to cover,
  update the abstraction and rerun its verifier; where it does not, name the
  separate verification the design relies on instead.
- Rejected findings are recorded with the reason in this leaf's running log,
  not silently dropped.
- The k57 boundary is preserved: no runtime bridge, native focus effect,
  shipping wire method, implementation planning or custom-editor waiver is
  introduced here. Substantial redesign is externalised as a new producer
  review chain beside this leaf rather than absorbed. k62 and k63 keep their
  evidence questions; adjust their bodies only where an accepted finding
  changes what they must establish.

## Notes
The two high findings concern the live path's completion disposition and the
recovery table's drain; resolve or explicitly accept them before k62 and k63
read the contract as settled. Native keyboard delivery remains k57's to prove
in an owned TestAnyware clone.

## Decisions (running log)

- Read the findings from review commit `2c55789e`, against its producer
  `10129a7d`. Graph startup again refuses an incompatible active generation;
  no project, generation or coverage is established. Use bounded direct source
  reads for the named adapter and models; do not stop other graph sessions.
- Finding 1: real contract gap. No live-write completion class is currently
  established, including successful returns and cancellation after arming.
  Do not invent AX evidence here: explicitly prohibit k57's write path until
  k62 supplies reviewed dispositions, including a live never-issued witness.
  Preserve the current conservative model until that ownership rule is designed.
- Findings 2 and 5: real issues requiring storage/recovery design, not a local
  wording fix. Create custom-native-recovery-storage-k65 before k62, with its
  producer review required before consumption. It owns positive old-peer death
  evidence, bounded-table reclamation, first-use versus lost storage, and an
  actionable corrupt-storage outcome. No age eviction or unsafe reset is adopted.
- Finding 3: visible accepted trade-off. Keep admission before sends: it provides
  one durable active reservation and refuses foreign work before queue mutation.
  Focus-loss notification is asynchronous and does not retract an issued call.
  Per-peer admission would require a different ownership/storage design. Record
  the availability cost and rejected alternative; it does not justify indefinite
  refusal from the still-unresolved completion or storage prerequisites.
- Finding 4: unclear contract and real verification omission. The companion
  needs an attachment gate on its single waiting slot; the existing adapter
  cannot be reused unchanged. State active/waiting stream and replay bounds,
  local supersession and deferred-command seam tests. Neither model verifies
  the composition of admission, attachment, replay and latest-waiting behavior.
- Finding 6: unclear native contract. The three operations belong to one
  invocation-bound runtime, with shared cancellation/record ownership. Native
  EOF-to-cancel and durable-arm-to-issue orderings need Swift seam tests while
  Scheme's inert runtime verifies policy. Reject the claim that native coupling
  is inherently untestable; document the separate test surface.
- Finding 7: real limitation in the fresh-check argument. Active-strip selection
  does not observe the active public group. Add the surviving-window late-group
  command counterexample to k63 and preserve its drain-fence obligation.
- Findings 8 and 11: unclear preparation policy and adoption omissions. Define
  the conservative cold-cache preparation rule, retain its persistent cost,
  and list the three adoption ADR subjects without prematurely adopting them.
- Finding 9: accept the model scope limits and missing alive-restart mutation
  coverage; narrow the evidence claims. A pending debt cannot be certified away
  by the present model. The disconnect trace is a guard example, not independent
  liveness evidence. Reject equal sampler counts as evidence of transcription
  error; rerun both existing verifiers and retain their identified reports.
  Receipt loss is modeled as absent delivery, not a lifecycle loss event.
- Finding 10: unclear installation contract and terminology. A mutable parameter
  alone cannot enforce uninstall joining. Require a retained host registration
  checked by participating sends and name its seam tests; use running-application
  metadata, reserving Workspace for the glossary's VSCode meaning.
- Verification: both unchanged model/verifier sets ran on Quint 0.32.0.
  Worker: 22 named traces, 8 rejected mutations, both samplers. Lifecycle:
  30 named traces, 14 rejected mutations, all three samplers. Each named witness
  count matches the README, including the independently reproduced 897 counts.
  Retained reports identify all six source subjects; every SHA-256 still matches
  the current files after completion. Local Markdown targets in both specs and
  the model README resolve. No ownership transition was changed or newly claimed
  as model-verified: completion/barrier design remains k62, storage/lifetime
  redesign k65, attachment/replay composition and native ordering require their
  explicitly named runtime seams. No new ADR is earned before candidate adoption.
