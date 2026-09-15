# custom-native-permission-causal-instrument-k202

**Reviews:** custom-native-permission-causal-instrument-k201

## Goal
Adversarially review the completed copied causal instrument, its consuming checker and frozen controls/build handoff against the original k191 obligations and native-permission-row-entry protocol. This review allocates no guest and changes no producer artifacts.

## Context
Read the producer commit by its stable handle, docs/research/custom-permission-row-evidence/repaired/INSTRUMENT.md and ../instrument-result.json. The producer used its one in-session review on the retained synchronization seams; this fresh review concerns the actual implemented path and reader together. The six-file bootstrap set, strict witness, original authority behavior and no additional nested subsystem-lock constraint remain binding. Baseline/ and predecessor receipts remain immutable.

## Done when
- Produce findings against the actual native-origin/worker/capture/source/return path and checker, including the precise boundaries of conservative generation and gate-revision reconstruction, unchanged lock/authority behavior, and complete evidence coverage.
- Verify the source/control/build maps and bootstrap handoff against original requirements. Keep synthetic evidence separate from native qualification and do not infer phase admission from offline success.
- Follow grove-review-impl for findings and any integration leaf. k191 closes only after reconciliation against its original conditions; k192 and native/final owners retain their scope.

## Findings

Reviewed the producer commit e80f248 by handle, read against the current tree
(no intervening commit). Anchors are repo paths under
`docs/research/custom-permission-row-evidence/repaired/`, abbreviated to the
file, at the lines in that commit. Inspection only: no test, build or control
was run and no producer artifact was changed.

### Confirmed against the k191 obligations (no finding)

- Lock and authority behaviour unchanged. The only new lock is the ring's own
  (`DenialDeliveryWitness`, `instrumented/KeyboardPermissionGate.swift:155`),
  taken with nothing held: the route appends after releasing its lock and after
  `recordedPermissionLoss` returns (`PermissionLossRoute.swift:67`); the worker
  appends after `loss` returns and before re-taking its own lock
  (`PermissionAccessWorker.swift:78`); `InputProbe.snapshot` releases its lock
  before reading the ring (`InputProbe.swift:37`). Origin and bracket reads take
  one owner lock each (`FocusExperiment.state`, gate `beginObservation`, which is
  a pure read). No authority predicate reads `denialGeneration`,
  `denialGenerationTransition` or any ring row; the only reader is
  `denialSourceState` (`FocusExperiment.swift:333`). Worker occupation spans
  delivery and the return append; capture loss still precedes source loss.
- Both `generation += 1` sites (`FocusExperiment.swift:607`, `:896`) are the only
  writers and both carry the transition markers; no other assignment exists.
- The strict witness is byte-identical (`verify-instrument.mjs` digest check) and
  the gate file is prefix-identical; `permissionWitness` row schema is untouched.
- Replacement map covers the same 18 targets and engine marker as the retained
  k178 recipe (`baseline/build.mjs`); the six bootstrap files match both retained
  before maps and the actual during-inputs; the new hash differs from both
  references; production `before.json == after.json`; the commit touches nothing
  under `Sources/`. All twelve control programs are receipted and the recorded
  rejection reason of every schedule and mutation in
  `instrument-controls-final/output-causal-check.json` is the intended one.
- `nativeAdmission`/`nativeQualification` are false everywhere; no slot reserved.

### 1. Checker rejects a whole interval on an in-flight delivery at its tail (medium, valid)

`instrumented/causal-oracle.mjs:66-69` asserts, for every `source-delivery` row,
that the raw stream holds its `observation-finished` and the causal stream its
`delivery-return`. Both are whole-verification throws, not per-observation
rejections. `InputProbe.snapshot` captures `permissionWitness` first and
`denialDelivery` second (`InputProbe.swift:34-37`), and the worker appends
`observation-finished` only after the route's `source-delivery` and its own
`delivery-return`. So a snapshot taken between those appends carries a delivery
whose finish is absent, and a measurement interval ending on such a snapshot
loses every qualifying denial before it. The strict witness tolerates the same
state as `pendingAtEnd`; the causal reader has no equivalent. Neither oracle
takes an end boundary, so k192 cannot trim the tail without dropping coverage.
Expected: an unfinished delivery at the interval end is unqualified, not
inconsistent; or `INSTRUMENT.md` states that the consumer must end the interval
on a snapshot with no occupied worker and k192 enforces it.

### 2. Checker branches with no exercising schedule; rejection reasons unpinned (medium, valid)

`causal-check.mjs` drives nine schedules and nine mutations, but these reader
paths are never taken: the positive pending-intent revocation
(`causal-oracle.mjs:114`, the branch the spec names as "pending authority"),
`disposed source` (`:108`), `changed saved peer` (`:107`), `delivery moved to
main`/`return moved to main` (`:83-84`), clock reversal (`:125`), and the
`result.stopped` skip. The positive fixture starts ready/bound, so only the
`source` step ever supplies `revoked`. Both `causal-check.mjs:238` and
`verify-instrument.mjs:62` use `assert.throws(fn, undefined, mode)`, which
accepts any throw; the recorded reasons are correct today (checked by hand) but
a checker regression that changes *why* a schedule rejects passes both. Expected:
a pending-intent positive schedule (pendingPeer set, ready false), a stopped
worker schedule, and reason-pinned rejections; revalidation should compare
`error.message` to the recorded `result.rejected`.

### 3. Conservative boundaries the reader enforces but `INSTRUMENT.md` does not state (low, valid)

`INSTRUMENT.md` (Evidence path, Reader sections) states the generation, gate
revision and installation-identity rules. The reader additionally requires:
(a) the saved peer in every transition pair to equal the origin peer
(`causal-oracle.mjs:107`), so a binding that completes after the native read
began rejects even with equal generation and identity; (b) `disposed == false`
in every pair (`:108`); (c) `captureIdentity > 0` but no origin-side capture
identity, so the revision brackets are read from whichever capture is installed
at delivery (one per library today, `KeyboardLibrary.swift:89`). The k202 charter
asks for the precise boundaries; (a) and (b) belong in the handoff so k192's
readers do not discover them from a rejection.

### 4. Generation control counts marked blocks, not writers (low, valid)

`instrumented/generation-check.mjs:9` asserts two marker-wrapped blocks and
exercises each, but never asserts that the total number of `generation`
assignments equals that count. A third, unmarked `generation += 1` would leave
this control green. Expected: count every write to `generation` and require it
to equal the marked-block count.

### 5. Dead scaffolding in the causal fixture (low, noise)

`causal-check.mjs:157` is `if true { … } else { … }`; the else branch (controlled
loss, hold, `stale`/`stopped`/`unknown` handling) and the `missing`/`self` pid
modes at `:141` are unreachable and none of those modes is in the schedule list.
They read as coverage that does not exist. Those modes are covered by the
inherited programs, so this is clarity only.

### 6. Orphan unbound artifact at the evidence root (low, valid)

`repaired/causal-mutations.json` is the stdout of a mutation run in a different
temporary directory (`…-red-YExaCF`) from the receipted final run
(`…-red-apxSu6`). It is not in `instrument-result.json` `files`, not mentioned
by `INSTRUMENT.md`, and duplicates `instrument-controls-final/causal-mutations.log`.
Related: `instrument.mjs:60` runs `causal-mutation-check.mjs` against the repo
`instrumented/` tree while the other eleven programs run on the temporary copy;
harmless under the before/after input freeze, but the subject differs.

### 7. Final build receipt is an incremental build (low, visible trade-off)

`instrument-build-final/swift-build.log` shows a 1.49 s build of 6/23 tasks;
the full compilation of the injected sources is in the preliminary
`instrument-build/` run (30 s, 866 tasks). The Swift inputs are identical across
the two runs (only `.mjs`/`.json` scaffolds differ) and both produced
`79797c0c…`, so the digest is sound. `INSTRUMENT.md` says the preliminary roots
are not revalidation roots without saying the final compile evidence rests on
them. Expected: one sentence in Limits and handoff.

### 8. Glossary wording is stale (low, valid)

`CONTEXT.md:860` still calls the denial-delivery record "the proposed
non-authoritative causal record". k201 materialised it in the instrumented copy;
"proposed" should go, with the term otherwise unchanged.

## Decisions (running log)

- Findings 1 and 2 concern the reader that will gate a scarce native slot and
  are actionable without touching authority, lock order or the strict witness;
  they earn an integration leaf. Cut `integrate-review-impl` on the k191 node by
  plain `leaf-add`: no sibling entry after this review holds live work.
- No native admission, qualification or k191 closure follows from this review.
  k191 closes only when its last live leaf (the integration) retires and its
  Done when is reconciled there.
