# custom-native-storage-cache-policy-k103


## Goal
Repair the cache policy and durable hit/retirement transitions as one coherent
candidate before custom-native-storage-receivers-k98 consumes them.

## Context
Consume custom-native-storage-cache-k102's classifications of the review in
cf92debd (custom-native-storage-cache-k101) and the format-3 baseline from
custom-native-storage-cache-k97. The current specs explicitly retain unresolved
policy gaps; their existing normative transition text describes the experiment,
not an approved repair. Use the storage/transaction specs, CONTEXT.md and
docs/research/custom-native-storage-encoding.md with its encoding-evidence
directory. Application binding from k96/k99/k100 is unchanged.

The seam is one cache-owned selection from offered Full Active through durable
retirement/reclamation, plus a later explicit selection or successor. The cache
publication boundary determines both interruption costs and what refusal can
retain. Resolve these together rather than silently patching one guard.

## Done when
- Compare separate Cached publication, Cached combined atomically with focus
  Arm, and focus over Absent preparation against always preparing. Count extra
  durable commits separately from preparation requests. Derive refusal-before-
  focus, cold/hit, uncertainty and successor cases; do not assume the review
  proves either alternative. Preserve single-entry reuse unless a changed
  policy's trade-off is explicitly resolved. Place the comparison in the
  transaction spec's Alternatives considered.
- Give stale hits an explicit escape after target preparation disappears with
  unchanged application/capture. Exercise that environment event, marker
  absence, a later explicit selection and eventual preparation eligibility.
  Do not guess a target or retry the same invocation's write; distinguish
  unmeasured native frequency from modeled recovery behavior.
- State which events invalidate established reuse and why, separately from
  sticky cancellation fencing further initiation and from eligibility to seed.
  Define refusal versus cancellation. Exercise same-peer reselection, cancellation
  before/after seeding, receipt/reclamation no-commit and uncertainty, capture
  change and disposal. Price interrupted stable selections as well as alternating
  ones; simulated counts are not native timing/persistence measurements.
- Settle the terminal outcome after positive focus observation and an uncommitted
  receipt attempt. Distinguish retaining a historical observation from permitting
  new effects after cancellation; preserve an already committed receipt unchanged.
  Cover known no-commit, uncertain old/new images and successor handling. Add an
  exact assertion/mutation contesting storage-caused loss or fabrication of the
  observed result, not merely the absence of a positive focus observation.
- Contest successor native authority with an isolated control: the existing
  stored-label mutation kills only cache emptiness, while cancellation masks
  executor/capture guards. Exercise attempted reconstruction of live authority
  from stored fields and require failure at the intended native-authorization
  assertion. Do not claim each guard covered merely from a general refusal.
- Reconcile both specs, glossary, research, codec/cache model, traces and verifier.
  Revise the format version and digest domain if accepted field combinations
  change; reject earlier formats without file modification. Retain k93,
  k96/k100 and k97 positive/control identities, explaining any intentionally
  replaced policy control and preserving its original safety obligation.
  Regenerate the report after freezing every subject, compare named cases and
  controls, and retain wrong-line/wrong-message discriminator failures.
- Cut a same-stem review-design naming this producer ahead of k98; any resulting
  integration precedes k98 as well. No consumer uses an unreviewed redesign.

## Notes
No production adoption, host GUI, native witness, installation or implementation
planning. k98 retains companion receiver admissibility and whole-subtree
reconciliation; k95/k91 retain read validation and peak bounds; k87/k83/k62/k63/
k55/k57 retain publication, recovery, native and runtime evidence. No ancestor
closes on this experiment. Graph discovery and coverage failed during k102 with
the incompatible generation diagnostic; no graph evidence was established.

## Decisions (running log)

- Bootstrapped the mandated design on the empty jj change after k102. Read the
  brief chain, glossary, cited decisions and k97/k101/k102 artifacts. Verify-tier
  graph discovery, symbol search and coverage all refuse the incompatible active
  generation; no project, generation or coverage is established. Use the named
  experimental sources directly without stopping another session.
- Keep the existing codec-backed finite trace seam. This coupled policy design
  is reversible and unadopted, so it belongs in the current specs rather than an
  ADR. A required tree-level review supplies the independent adversarial read;
  an in-session reviewer would duplicate that scheduled work.
- Choose deferred Cached provenance: a hit stays live-only until the mandatory
  focus Arm, or joins the terminal Receipt if refusal/cancellation comes first.
  Compare it with separate publication, implicit Absent provenance and always
  preparing, counting persistence independently from native preparation requests.
  Forbid standalone Full Cached/Absent in format 4 / MDLSTR04 while preserving
  Cached-only terminal receipts. No published earlier format is reinterpreted.
- Separate sticky initiation fencing from established preparation reuse. Retain
  a seeded entry across cancellation and storage uncertainty; drop it for capture
  invalidation, disposal, and marker absence after a hit. The latter enables cold
  preparation on a later explicit selection, never a retry or retarget in the
  failed invocation. Cancellation before seeding permanently blocks that seed.
- Preserve a live owner's historical positive focus observation through receipt
  no-commit/uncertainty and require the truthful focus-observed retirement. A
  successor lacking a committed receipt cannot reconstruct that observation;
  retain executor-lost recovery and unchanged replay of any committed receipt.
- New regression cases first reproduced the extra hit commit, cancellation's
  blanket eviction, receipt no-commit loss of observed focus, and stored-binding
  substitution for a live capture. A later opening's unavailable capture also
  left a phantom prepared entry in the baseline model; three failing cases now
  require immediate eviction, alongside a disposal trace preserving issued debt.
- Preserve Cached-only no-work receipts by joining provenance to retirement
  when focus is never armed. Keep earlier case/control IDs: the former standalone
  Full Cached case now checks refusal, cache-publication traces cover atomic
  focus Arm, and the uncertainty control retains initiation fencing rather than
  requiring blanket eviction. The research records each changed policy meaning.
- Modelled cancellation after seeding retains one preparation request across
  four stable selections; before-seeding cancellation or alternation costs four.
  Request counts and committed Arm/account/receipt/reclaim/seal operations are
  separate. The four alternatives and interrupted workloads are priced in the
  transaction spec without claiming native frequency, latency or persistence.
- Scheduled custom-native-storage-cache-policy-k104 directly before k98, naming
  this producer and its original contract. The parent brief now carries the
  candidate and review handoff; k98 and all downstream boundaries remain live.
- Final verification passes 282 named cases and 45 assertion-specific mutations,
  including rejected wrong-line/wrong-message evidence; Ruff check, formatting
  and strict Pyright all exit 0 under the verifier's exact interpreter/cwd.
  Independent OpenSSL pins the MDLSTR04 digest. The final report freezes six
  executable/configuration subjects and the four contract documents; every
  before/after digest matches the current files.
- Compared named results to the preceding committed report: all 36 prior control
  identities remain and nine are added; 233 prior case identities remain, with
  only the unknown-version case moving from 4 to 5. The two intentional control
  retargets are documented in the research. All local contract links resolve.
  Terminal marker absence means the final bounded-observation refusal, not an
  intermediate poll. Pending confirmation/late native-result classification
  remains outside this model and with the native witness/runtime work.
- The required design deliverables and review handoff are complete. k104 and
  k98 remain live beneath k94, so no parent-chain close or promotion is due.
  No production, host GUI, installation, native witness or planning work lands.
