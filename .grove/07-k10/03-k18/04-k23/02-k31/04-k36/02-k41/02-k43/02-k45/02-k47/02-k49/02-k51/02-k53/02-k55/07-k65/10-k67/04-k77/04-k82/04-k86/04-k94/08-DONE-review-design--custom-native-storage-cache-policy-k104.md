# custom-native-storage-cache-policy-k104

**Reviews:** custom-native-storage-cache-policy-k103

## Goal
Adversarially inspect the coupled cache publication, reuse and truthful
retirement candidate before custom-native-storage-receivers-k98 consumes it.

## Context
Read the producer's committed artifact by its handle, its original criteria,
and the k94 parent. Inspect both specs, glossary, encoding research, codec,
cache model, traces, verifier and frozen report. Preserve the reviewed
application-binding contract and distinguish finite simulations from native
or SQLite persistence measurements.

## Done when
- Re-derive publication/refusal/cold/hit and successor paths for the compared
  policies, checking durable-commit counts independently of preparation requests.
- Contest stale-target recovery, invalidation versus initiation fencing and
  seeding eligibility, including interrupted stable selections and disposal.
- Contest preservation and fabrication of historical focus results through
  receipt no-commit, uncertain old/new images and successor recovery. Verify
  immutable receipts and no native continuation from stored labels.
- Inspect the isolated authority and outcome mutations, retained control
  identities, format/digest revision, and complete frozen subject/case inventory.
  Report evidence limits as well as defects; passing codec traces cannot prove
  native quiescence, durable filesystem ordering or companion admissibility.
- If integration is warranted, insert a same-stem integrate-review-design
  immediately before the first live sibling consumer (currently k98), pointing
  to this review rather than transcribing its findings into the charter.

## Notes
Inspection only. No production adoption, native witness, host GUI, implementation
planning or receiver redesign. k98 retains the companion seam and whole-subtree
reconciliation; k95/k91/k87/k83/k62/k63/k55/k57 keep their existing boundaries.
No ancestor closes on this experiment.

## Findings

Read against commit c17bbf0 (custom-native-storage-cache-policy-k103), which
the working tree still equals on an empty jj change. Line anchors are into that
commit's files. Findings only; no artifact was changed. Ordered by severity.

1. **Spec — the storage spec's Required transitions table still prescribes the
   format-3 standalone Cached commit that format 4 forbids.** The `Use
   preparation cache` row (`docs/research/rejected-native-editor-storage.md:487`)
   reads "Publish Cached only into Absent preparation on the offered Full
   Active after a live cache hit. Keep focus Absent and phase Full; commit
   before dependent inspection or focus." That is exactly the Full Cached/Absent
   publication the same file now refuses (`:243-245`, phase table `:272`), the
   transitions section denies (`:295` "No commit precedes marker inspection or
   ready"; `:297` "There is no standalone Cached commit") and the codec rejects
   at decode (`docs/research/custom-native-storage-encoding-evidence/format_model.py:274-281`,
   with the `allow-standalone-cache-publication` control). The table's own
   preamble says "Each row below is one expected-image commit" (`:479`), so a
   reader implementing from the roll-up issues the forbidden commit. Two
   neighbours are stale in the same way: the `Arm` row (`:488`) publishes "write
   kind and the original invocation's application binding" and does not say
   that a hit's focus Arm also fills the preparation cell with Cached in the
   same commit (`:297`), and `:254` "Arm fills the appropriate Absent cell"
   (singular) is now false for that transition. The rewrite reached the section
   and the phase table but not the summary table.

2. **Spec — the transaction spec's Executable recovery decisions row names a
   Full Active state format 4 cannot hold.** `docs/research/rejected-native-editor-transaction.md:457`
   ("valid Full Active unarmed reservation … This includes … Cached preparation
   with Absent or durably discharged focus") describes Full Cached/Absent, which
   `storage.md:244-245` confines to a terminal Receipt and the codec refuses. The
   action (executor-lost, preserve both cells) is right for Full Absent/Absent
   and for Cached with a discharged focus, and Receipt Cached/Absent is the
   "Durable terminal receipt" row (`:456`), so the clause is stale rather than
   wrong; but a successor reading the table looks for a record the reader can
   never decode. Same sweep class as finding 1.

3. **Design — seeding eligibility keeps an "uncancelled" conjunct that the
   design's own reuse principle rejects, with no stated reason and no priced
   cost.** Seeding requires known committed Accounted publication "while still
   uncancelled" and "Cancellation before this publication permanently blocks
   the invocation from seeding, even if late work succeeds"
   (`transaction.md:927-934`; `storage.md:296`, `:326-328`), and refusal and
   storage failure "close the same sticky initiation fence" (`:945-947`). The
   model makes every known no-commit and every uncertain outcome set
   `cancelled` (`cache_model.py:311-317`), seeds only when `not self.cancelled`
   (`:318-327`), and never seeds from `resolve` (`:332-348`). So a cold
   preparation with a positive result and a completion certificate whose
   accounting commit is a known no-commit, followed by the guarded retry the
   specs themselves require (`storage.md:326-328`; `transaction.md:981`),
   commits Accounted and is never seeded; the same holds for uncertain
   accounting resolved to the new image. The next explicit selection pays a
   cold write. Table row 2 (`:939`) says only "never seed from uncertain
   accounting" — a committed retry is not uncertain accounting, so the model is
   stricter than the row. k102 accepted k101's argument that reuse correctness
   depends on the target's state and the capture's validity, never on the
   invocation's fate, and k103 applied it to established entries (`:938-939`)
   but not to seeding; every other seeding condition (positive result,
   certificate, committed Accounted, capture equality) is still checked at the
   retry, and I can find no hazard the conjunct prevents that the binding check
   does not. It is not priced — the interrupted table's "before-seed" row
   (`:1387`) cancels by user action — and not exercised:
   `test_uncertain_preparation_account_does_not_seed_cache`
   (`test_cache.py:217-234`) covers only the uncertain path. State the
   correctness reason, or drop storage-caused fencing from seeding eligibility
   (keep capture-changing events, which the binding check already covers), and
   price whichever is chosen.

4. **Model — `inspect_marker`'s precondition bakes in a cold-path ordering the
   spec does not state, and excludes the error path.** `cache_model.py:201-209`
   refuses a marker verdict unless `self.prepared == self.binding` ("preparation
   not ready"). On the cold path `prepared` is set only when the
   account-preparation commit is known (`:318-327`), so the model cannot express
   a terminal marker refusal that arrives before Accounted publication is known,
   nor any inspection after an error-Accounted preparation. The spec orders only
   issue before inspection ("a miss takes the owned, journalled preparation path
   before marker inspection", `transaction.md:921-922`), shares one 1,000 ms
   budget across preparation, inspection, resolution and confirmation
   (`:1117-1123`), and says inspection may still refuse after preparation
   enabled accessibility (`:913-917`); nowhere does it require the synchronous
   Accounted commit to complete before the terminal verdict is consumed. If the
   runtime can refuse on marker absence first, that refusal closes the fence
   (`:945-947`), finding 3's conjunct blocks seeding, and table row 6 "Marker
   absence after successful cold preparation → Retain the established entry"
   (`:943`) is vacuous because nothing was established;
   `test_cold_marker_refusal_keeps_established_preparation`
   (`test_cache.py:524-536`) checks only the ordering the model admits. State the
   premise in the spec (terminal verdict consumed only after known Accounted
   publication, and what that costs the budget), or model the other ordering
   and say what it does to reuse.

5. **Design — the historical-result rule covers observe-then-stop only; the
   stop-then-late-observation ordering has no rule in either spec.** "Once
   positive focus has been observed, the historical-result rule … takes
   precedence over subsequent stop reasons" (`transaction.md:948-950`) and "Use
   expiry unless positive focus was already observed" (`:1138`) presuppose that
   the observation precedes the stop. The model enforces that ordering:
   `observe_focus` requires `_live()` (`cache_model.py:350-353`, `:117-128`), so
   it is impossible after cancellation, and `retire` then forces focus-observed
   iff `focus_observed` (`:365-368`). The reverse ordering is ordinary at
   runtime — focus issued, companion cancel on supersession or focus loss
   (`:945-946`) or executor expiry (`:1136-1139`) while the AX call is pending,
   then the call completes and confirmation observes focus — and the spec's own
   rules say the effect stands ("Already-issued effects cannot be retracted",
   `:1147`; "retain and account possible effects", `:938`). Whether that
   invocation's `settled` outcome (`:528`) is focus-observed, cancelled or
   expiry is settled nowhere in the specs. The model docstring (`:15-16`) and
   the research (`custom-native-storage-encoding.md:155-157`) defer "pending
   confirmation and late native-result classification", but the normative
   document is silent rather than deferring. Either state the rule (an
   observation obtained before retirement is the environment's fact and is
   reported regardless of when the stop arrived; say what a confirmation still
   pending at cancellation retires as), or record the deferral to k62/k57 in the
   transaction spec itself.

6. **Evidence — a retained control name now asserts the opposite of what it
   kills, and a retained case parameter no longer exercises what its name
   says.** `uncertainty-keeps-live-cache` (`verify_format.py:356-360`) mutates
   `if uncertain: self.cancel()` to `pass` and is killed by "uncertainty
   permitted continuation" (`test_cache.py:193`); the property its name states
   is now the designed behaviour, guarded by the adjacent assertion
   "uncertainty discarded established reuse" (`:194`) which no control names.
   `test_successor_retains_cached_provenance_but_no_live_cache[Absent]`
   (`test_cache.py:262-308`) never arms focus, so under format 4 its record is
   Full Absent/Absent throughout and its provenance assertion (`:300`) compares
   Absent with Absent; the stored-label control moved to `[Armed]`
   (`verify_format.py:379-382`) for this reason. The research states both
   retargets (`custom-native-storage-encoding.md:267-269`, `:286-288`), so this
   is naming and attribution, not a missing obligation: a reader of the report's
   `controls` list reads the name as the property. Rename, or annotate the
   entries in the report.

7. **Placement — the stale-hit escape's shape is not among the alternatives.**
   Alternatives considered (`transaction.md:1318-1402`) prices four publication
   policies and five interrupted workloads, but the chosen next-explicit-selection
   escape (`:942`, `:952-961`; `storage.md:306-309`) is not compared with an
   in-invocation cold fallback after a hit's terminal marker refusal (one write
   within the remaining budget, or refusal when it cannot fit). The k103 charter
   forbade retrying "the same invocation's write", and a hit issued no write.
   The chosen shape's user-visible cost — one failed selection per
   target-preparation loss, and for a persistently absent marker a cold write on
   every second selection (`:954-959` states the cause, not the steady state) —
   is a visible trade-off that belongs beside the others.

Assessed and not findings: the MDLSTR04 golden vector equals an independent
OpenSSL recomputation over the stated preimage (`8815b088…3abc`), and the same
instrument with MDLSTR03 reproduces k97's `b082c0eb…58cd`, so the discriminator
is live; the frozen report's six subject and four contract digests equal each
other and the working tree's files, all 282 cases pass, all 45 controls record
expected failure, rejected wrong-line and wrong-message probes and unchanged
mutant subjects, and the three quality commands recorded exit 0; case
identities are k102's 234 less `user_version=4` plus `=5` and 48 new, and all
36 prior control identities remain by name with nine added, matching the
producer's log item by item rather than by total; every commit count in both
Alternatives tables re-derives from the model's operation set (Arm/account two
per write, Receipt one, reclaim one, seal one, failed attempt zero) and the
"Focus over Absent" and "Separate publication" columns follow from their stated
transitions; the format-4 rule is enforced at decode with a killing control; the
successor-authority control isolates the executor guard (traced the mutant
through `_live` to a simulated issue); the historical-outcome controls are
specific because `retire` checks `focus_observed` before it calls `cancel()`;
the successor path takes the established image as a supplied premise, which the
model docstring states; no ADR is earned under the three-part test for a
reversible, unadopted candidate, consistent with k92 through k101; the seam
count is unchanged at one codec-backed model; local anchors resolve; k98, k95,
k91, k87, k83, k62, k63, k55 and k57 keep their boundaries and k94 stays live.

Evidence limits the integrator should carry, not defects: the traces are finite
scripted simulations with supplied certificates, exclusion, join and seal
premises; no SQLite fault is injected into a cache transition; native timing,
preparation persistence, target-loss frequency and companion admissibility are
unmeasured; same-peer reselection is modeled at its cancellation boundary with
no Waiter queue; marker polls are abstracted to one terminal verdict; commit
counts exclude opening publication; the alternative columns are derived, not
executed.

## Decisions (running log)

- Bootstrapped from the mandate; the handle resolves to a live leaf and the
  working tree equals the producer's commit c17bbf0 on an empty jj change. Read
  the producer's diff by handle, its charter, the k97/k101/k102 chain it
  consumes, the k94 brief chain and the glossary. No in-session reviewer: a
  review spends none. Verify-tier graph tooling was not used; bounded reads of
  the named sources instead. Recomputed the MDLSTR04 vector with OpenSSL and
  watched the same instrument reproduce k97's MDLSTR03 vector; compared the
  report's ten frozen digests to the tree and its case and control identities
  to the k102 report by name rather than by total; re-derived every commit
  count in both Alternatives tables from the model's operation set.
- Findings 1 through 5 are worth acting on (a normative roll-up row that
  prescribes the commit format 4 forbids, a stale recovery-row state, an
  unjustified and unpriced seeding conjunct, an ordering premise the model
  bakes in and the spec omits, and an unsettled outcome for a late positive
  observation), so an integration is cut with the producer's bare stem,
  carrying this review's handle and not the findings. The first sibling entry
  after this review in k94 with live work is the receivers design k98, so
  custom-native-storage-cache-policy-k105 is inserted ahead of it; k98 moves
  from 09 to 10 with no content rewrite. k94, k98 and every ancestor remain
  live; no node closes and nothing is promoted.
