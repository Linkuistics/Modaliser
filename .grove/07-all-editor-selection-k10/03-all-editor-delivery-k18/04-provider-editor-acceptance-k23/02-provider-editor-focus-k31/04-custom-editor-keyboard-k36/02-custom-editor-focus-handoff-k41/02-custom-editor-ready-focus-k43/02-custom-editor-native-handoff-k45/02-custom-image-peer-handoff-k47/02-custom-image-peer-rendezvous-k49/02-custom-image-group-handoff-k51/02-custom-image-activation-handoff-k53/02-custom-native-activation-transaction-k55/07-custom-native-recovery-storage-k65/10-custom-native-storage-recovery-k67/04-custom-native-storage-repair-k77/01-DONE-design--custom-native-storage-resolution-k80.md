# custom-native-storage-resolution-k80


## Goal
Complete live same-boot resolution of an uncertain storage mutation when its
same-image seal can itself fail or commit without a delivered result. Preserve
the original operation's classification, cancellation and capacity without
replaying it or accepting a failed rollback as known no-commit.



## Context
Consume the integrated custom-native-storage-commits-k79 design, the current
storage spec and its temporary SQLite experiment. The parent k77 retains every
initialization, enrollment, format/space-bound, boot and damaged-repair obligation.
Use the existing storage seam; this child establishes no runtime lease or epoch
transition. A new later review must precede enrollment/repair consumption.

## Done when
- Specify a bounded original-operation and current-seal resolution state,
  exact before/after comparisons, sticky cancellation, joined connections,
  and success publication. Each failed seal is resolved from its own images;
  never replay the original transition or accept an arbitrary newer revision.
- Exercise repeated pre/post-COMMIT seal failures, read-only/full failures,
  failed rollback, stale images/results, capacity retention and eventual success
  against temporary SQLite files. Include assertion-specific live mutations.
- Describe bounded explicit retry, revision exhaustion, runtime death and the
  separate repair handoff. No retained uncertainty or lost callback may revive
  sends or infer a native completion certificate.
- Reconcile the storage/transaction/parent specs, glossary if vocabulary changes,
  experimental model, retained verification and research scope. Rerun relevant
  existing controls without claiming composition or power-loss proof.
- Cut a same-stem review-design leaf and retain all uncompleted k77 work as
  subsequent design children. No implementation or host GUI activity.

## Notes
The existing requirements authorize temporary-storage controls. Apply Grove's
AFK design workflow and existing seams, with no repeated requirements interview.
The required tree-level review supplies the fresh context; do not duplicate it
with an in-session reviewer.

## Decisions (running log)

- Keep the original Pending transition immutable while tracking at most one
  current seal and the original committed/no-commit classification. A seal is
  a revision-only image commit; retries classify it, then seal the observed
  image again. Every attempt is bounded and failed attempts keep ownership.
  The SQLite experiment is the direct instrument; the admission model stays
  an unchanged control with its atomic-commit premise.
- The first four new traces fail on the intended boundaries: retry after a
  committed-but-unreported seal rejects its own newer revision; a second finish
  reissues the original mutation; the last accepted revision advances to a value
  the reader rejects. Track one current seal before it may write, forbid a
  second original attempt, and validate the actual incremented revision before
  mutation. These are defects in the experimental realization, not a reason
  to weaken the original no-replay or bounded-revision contracts.
- A committed deletion with a lost result reported zero held positions while
  its owner remained pending. The new exact assertion fails `0 == 1` before
  repair. Capacity now unions every unresolved operation's original key with
  committed keys, including deletion; the existing serial guard already
  prevented actual reuse. The final representation therefore needs no separate
  reservation-only counting flag. Promotion and deletion keep their original
  result through seal commits.
- Same-boot resolution keeps only the immutable original pair and one current
  seal pair, plus the original outcome. A known rolled-back seal permits only
  its before image. Every explicit attempt issues at most one new seal, with
  sticky cancellation and no background loop. Runtime death uses the existing
  successor image/recovery rules instead of reconstructing a lost dialog outcome;
  no new disk journal or epoch transition is introduced.
- Final storage verification passes 69 named cases (64 storage traces and five
  verifier checks) and 23 exact-assertion mutation controls. A second final run
  reproduces every case/control and the complete report byte for byte; all four
  recorded executable/configuration digests match current files before and after.
  Ruff format/check at the Python skill's 100-column width and strict Pyright
  pass. The verifier rejected the first stale source anchor after formatting;
  only the corrected, assertion-matched run is retained.
- The unchanged admission model passes its 46 traces, 23 mutations and 2,000
  sampled traces in a private copy; its report matches the retained bytes, and
  all three executable inputs plus the existing report are unchanged. These
  instruments remain separate. Local inline-link validation passes with missing-
  file and missing-anchor controls rejected; no production build or GUI ran.
- k81 supplies the required adversarial read; doubt-driven-development and
  requesting-code-review therefore add no competing in-session reviewer. k82
  retains enrollment, complete format/space bounds and runtime exclusion, then
  k83 retains routine boot rollover before actionable epoch repair, each with
  its own review. The parent charter preserves every original k77 criterion.
  No hard-to-reverse architecture is adopted, so the existing ADR set remains
  current and the candidate's rules are recorded in its spec.
- Retirement audit: every condition of this bounded child is covered by the
  candidate, named controls or explicit runtime boundary. The original k77
  charter is byte-identical below its retitled header; all four child bodies
  are populated. k81/k82/k83 remain live, so retiring k80 closes no ancestor.
  The complete change contains only Grove artifacts, durable documentation and
  experimental evidence; native/runtime adoption and host delivery remain live.
