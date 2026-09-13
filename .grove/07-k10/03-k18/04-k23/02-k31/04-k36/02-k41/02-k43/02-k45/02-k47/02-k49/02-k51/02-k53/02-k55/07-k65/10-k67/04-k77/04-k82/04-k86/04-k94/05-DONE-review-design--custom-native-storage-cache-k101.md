# custom-native-storage-cache-k101

**Reviews:** custom-native-storage-cache-k97


## Goal
Adversarially inspect the Cached preparation design and its ownership/byte
representation before the receiver and allocation work consumes it.



## Context
Read the producer's committed artifact by its handle, k97's original criteria
and the k94 parent. The affected artifacts are the storage/transaction specs,
glossary, encoding research, format and cache models, tests, verifier and frozen
report. Consume the reviewed application binding from k96/k99/k100.

## Done when
- Re-derive whether Cached preserves the accepted single-entry cache contract
  without inventing an invocation-owned write, losing prior possible effects,
  or granting a successor live cache, target or completion authority. Contest
  cache establishment, cancellation/invalidation, engine/process replacement,
  exact entry/exit transitions, retirement tags and immutable outcomes.
- Inspect uncertain cache/Arm/account/receipt commits and the model's recovery
  consumer. Separate codec validity, independent simulated native debt, exact
  before/after outcomes and supplied join/seal/exclusion evidence. Look for
  claims that exceed finite traces or silently rely on a fixture premise.
- Verify version/digest separation, prior positive/binding/receipt controls,
  mutation attribution and frozen subjects. Assess the explicit repeated-write
  trade-off without treating simulated requests as native measurements.
- Record findings against the committed producer. If integration is warranted,
  insert the same-stem integrate-review-design before the first live sibling
  consumer, currently custom-native-storage-receivers-k98; point its charter
  to this review rather than copying findings into its requirements.

## Notes
Inspection only. No production adoption, native witness, GUI or receiver
redesign. k98 retains the companion seam and complete semantics reconciliation;
k95/k91/k87/k83/k62/k63/k55/k57 retain read validation, allocation, publication,
recovery, native and runtime acceptance. Reviewing this child closes no ancestor.

## Findings

Read against commit 9797132 (custom-native-storage-cache-k97), which the
working tree still equals. Line anchors are into that commit's files. Findings
only; no artifact was changed. Ordered by severity.

1. **Design — a stale cache hit has no escape route, and k97 states away the
   one that would have existed.** The hit path skips the write whenever the
   live entry names the current complete binding with a still-valid capture
   (`docs/research/rejected-native-editor-transaction.md:917-920`); the marker may
   be invisible until the target's accessibility is enabled (`:911-913`); and
   after a hit "this invocation cannot fall back to cold preparation"
   (`docs/research/rejected-native-editor-storage.md:293`). Every invalidation
   trigger is a capture event — application change, unavailable/unsupported,
   alternation (`transaction.md:934-936`) — and k97 adds the sentence that a
   later marker refusal leaves reuse intact (`:931-933`). So if the target's
   `AXManualAccessibility` state is cleared by anything that is not a capture
   change, every retry hits, skips, fails marker inspection and refuses, until
   the application changes, Modaliser relaunches, or a cancellation happens to
   wipe the entry (finding 3). The spec's own reasoning contemplates other
   clients touching the attribute (`:946-948`), and the model has no such
   event: `observe_application`
   (`docs/research/custom-native-storage-encoding-evidence/cache_model.py:163-170`)
   varies only the capture. How often the trigger occurs is unmeasured. State
   the residual and its escape, or invalidate the live entry on a
   marker-absence refusal that follows a hit — one cold write on the next
   selection, against a loop.

2. **Design — the durable Cached commit on the hit path buys no recovery
   information, and the two zero-commit alternatives were not compared.**
   Successor handling is identical for Absent/Absent and Cached/Absent
   (`storage.md:322-325`; `transaction.md:455`), and no live owner reads the
   tag. Its cost is one synchronous-EXTRA plus fullfsync commit
   (`storage.md:427-432`) placed before marker inspection
   (`transaction.md:952-953`; `storage.md:289`) inside the 1,000 ms budget that
   already includes preparation (`transaction.md:1097-1098`). The trade-off
   paragraph compares only against always-preparing and prices the hit as "one
   cache-publication commit instead of the cold Arm/account pair" (`:965-969`).
   That baseline is wrong: the cache exists to avoid the AX write, not a
   commit, and the hit path's pre-k97 commit count was zero. Two shapes keep
   every stated property at zero extra commits: (a) permit a present focus cell
   over Absent preparation — the cold path can never produce it, since Arm
   never returns a cell to Absent (`storage.md:246-250`), so Absent-plus-focus
   is unambiguous provenance; or (b) keep the tag and publish it in the same
   expected-image commit as focus Arm (Absent/Absent to Cached/Armed), which
   also removes the Cached-only Receipt state. The "commit before marker
   inspection" ordering has no stated reason either: cold preparation precedes
   inspection because the marker may be invisible, but a hit has nothing to
   precede. Either shape is a format decision and so an integration call, not a
   review fix. The k94 charter's comparison against changing the preparation
   policy was made; the comparison set was too small.

3. **Design — invalidation on cancellation and uncertain storage is broader
   than any stated correctness argument, and the priced number excludes it.**
   The model clears the process-wide entry on every cancellation
   (`cache_model.py:159-161`), reached from any no-commit or uncertain `finish`
   (`:253-259`) and from any capture change; the spec states the rule as
   "conservatively" (`transaction.md:937-940`) two sentences before stating
   that preparation persists in the target regardless of cancellation
   (`:946-948`). Reuse correctness depends on the target's state and the
   capture's validity, never on the current invocation's fate. The common
   interruption is a same-peer re-selection, which cancels the active
   invocation by design (`transaction.md:130`), so a user who re-selects while
   a selection is in flight pays a cold write every time; an uncertain
   reclamation of an already-retired receipt also wipes the entry
   (`test_cache.py:400-414`). The policy-cost trace counts only uninterrupted
   selections (`test_cache.py:306-316`;
   `docs/research/custom-native-storage-encoding.md:163`), so "one write for
   four stable selections" is measured under conditions that exclude exactly
   the cost k99 finding 9 asked k97 to price. Either state the correctness
   reason for each trigger, or narrow invalidation to capture-changing events
   plus the seeding invocation's own cancellation. Relatedly, the model treats
   refusal and cancellation as distinct (`retire("refusal")` never calls
   `cancel`) while the runtime's refusal path is unspecified on this point; if
   refusal is routed through the cancellation cell (`transaction.md:1071-1077`),
   `:931-933` is false in practice.

4. **Model — the `not self.cancelled` conjunct on focus-observed retirement
   downgrades an observed focus to `cancelled` after a receipt no-commit; no
   spec rule and no mutation covers it.** `retire` requires the invocation
   uncancelled to record `focus-observed` (`cache_model.py:306-309`). In
   `test_uncertain_cache_trace_preserves_outcome_and_cancellation[False-retire]`
   the focus is Accounted and observed, the receipt commit is a certified
   no-commit, and after resolution the trace retires the record as `cancelled`
   (`test_cache.py:176-206`, the branch at `:202-204`). The storage spec fixes
   the committed-but-unreported case (`storage.md:318-319`) and is silent on
   which outcome a re-attempted retirement carries after a no-commit; the
   companion-facing `settled` outcome (`transaction.md:526`) would then report
   `cancelled` for an invocation whose native focus succeeded and was observed.
   The only mutation on this line, `accounted-is-focus-observed`
   (`verify_format.py:312`), removes the `focus_observed` half and leaves the
   `cancelled` half unexercised. State the rule — a truthful terminal outcome
   survives storage-caused sticky cancellation, or why it must not — and add
   the control.

5. **Evidence — successor native-work safety rests on an executor check no
   mutation contests.** `stored-label-seeds-successor` (`verify_format.py:283`)
   loads only `successor.prepared`, and the assertion it kills is the
   cache-emptiness check (`test_cache.py:278`); the assertion that matters,
   `refused(successor.arm_focus)` at `:281`, is guarded by `_live`'s
   `record.executor == self.executor and self.binding is not None`
   (`cache_model.py:106-109`), which no mutation touches. A mutant that also
   loaded the binding from the stored cell would still be refused by the
   executor clause, and a mutant dropping that clause is unexercised.
   Separately, the research note attributes "Cached as focus, Cached counted as
   a write, refusal of valid cached focus" to the "separate cache mutations"
   (`custom-native-storage-encoding.md:223-225`) although those three run
   against `format_model.py` under `MUTATIONS`; the report's `source_file`
   field has it right.

6. **Placement — the cache trade-off is not in "Alternatives considered".**
   The always-preparing comparison sits in the section body
   (`transaction.md:965-975`) while `:1291-1398` lists every other candidate
   choice, including the binding entry k100 moved there after k99 finding 8.
   Once finding 2 is priced, the compared shapes belong in that section
   together.

Assessed and not findings: version and digest separation is coherent — user
version 3 with domain `MDLSTR03`, versions 1 and 2 refused without file
modification, and the golden vector at `test_format.py:243` equals an
independent OpenSSL recomputation (`b082c0eb…58cd`) over the stated preimage;
the frozen report's six `subjects_before` and `subjects_after` digests equal
each other and the working tree's files, 234 named cases pass, all 36 controls
record rejected wrong-line and wrong-message probes, and the three quality
commands exit 0; case identities are k100's 169 plus 29 new format cases and
36 new traces, with only `user_version=3` advancing to `=4`; the 21 prior
controls (k93's multi-record, Waiter and receipt-equality; k96/k100's binding,
ordinal-only and digest-vector) are retained by name; the codec refuses Cached
as a focus disposition, on Waiter/Partial/LocalRetired records, and as success
without Accounted focus, and its NoNativeWork/NativeQuiescent derivation is
structural and consistent with the pre-k97 treatment of NotIssued; the model
keeps simulated native debt independent of call return, refuses NotIssued after
issue, seeds only after a positive result plus committed Accounted plus
eligibility, and denies a successor any live cache, target or completion
authority, with the exclusion/join/same-boot premises stated as inputs and each
false combination refused; the sentence that global admission requires prior
native work to have retired (`storage.md:302-304`) is carried by the release
rules at `transaction.md:182-189`; local anchors resolve; no ADR is earned under
the three-part test for a reversible, unadopted candidate, consistent with
k92/k93/k99/k100; k98, k95, k91, k87, k83, k62, k63, k55 and k57 keep their
boundaries in the intro and remaining-boundary text, and k94 stays live.

## Decisions (running log)

- Bootstrapped from the mandate; the handle resolves to a live leaf and the
  working tree equals the producer's commit 9797132 on an empty jj change. Read
  the producer's diff by handle, the k99/k100 review and integration it
  consumes, the k94 brief chain and the glossary. No in-session reviewer: a
  review spends none. Recomputed the MDLSTR03 vector with OpenSSL and compared
  the report's subject digests to the tree rather than trusting the log.
- Findings 1 through 4 are worth acting on (a liveness trap in the live
  contract, an unpriced format-shaping alternative, an unpriced invalidation
  breadth, and a receipt-truthfulness rule with a missing control), so an
  integration is cut with the bare stem, carrying this review's handle and not
  the findings. The first sibling entry after this review in k94 with live work
  is the receivers design k98, so custom-native-storage-cache-k102 is inserted
  ahead of it. k94, k98 and every ancestor remain live; no node closes.
