# custom-native-opening-retirement-k71

**Reviews:** custom-native-opening-retirement-k70

## Goal
Adversarially inspect the opening retirement contract and its bounded evidence
before custom-native-storage-recovery-k67 consumes it.

## Context
Find the producer commit by its stable handle and compare its diff with the
current candidate transaction spec, parent window-parts spec, glossary and model
handoff. Read the 34 named opening traces, 12 mutation controls, sampled witness
counts and input identities. The earlier worker/lifecycle abstractions remain
unchanged and are not composed with this one. No in-session reviewer was spent.

## Done when
- Contest the distinction between synchronized live no-send evidence, a valid
  partial durable reservation after predecessor exclusion, and Full after a
  crash. Try reserve/bind completion after expiry, lost acceptance, a begin
  delivered after local retirement, and attachment buffered before cancellation.
- Check whether local retirement can forget an activation capable of navigation,
  fabricate a receipt obligation, release another active owner's slot, or allow
  a late callback/write to change a successor. Include the accepted-but-unattached
  active and waiting slots and the two-stream/16-slot limits.
- Check each atomic storage requirement for k67: expected key/phase, pending
  write ownership, complete-tuple-before-attachment, local retirement versus
  reclamation, failure at each boundary and recovery after a partial commit.
  Do not credit model storage commits or predecessor exclusion as platform proof.
- Read the actual test predicates and mutation targets; contest false greens,
  hidden full-tuple/queue assumptions and the stated model exclusions. Distinguish
  deterministic interruption evidence from sampled state witnesses.
- Check that k67 and k57 carry concrete storage/runtime obligations and that
  k62's native-effect/executor exclusion and k63's command-drain work stay live.
  No shipping protocol, automatic keyboard effect or implementation plan is
  established here.
- Produce findings only, anchored to the producer/current artifact. If integration
  is needed, insert its same-stem leaf before the first live sibling so k67
  cannot consume findings without triage.

## Notes
Use the review-design discipline. This review precedes storage consumption by
explicit producer mandate; do not add a competing in-session reviewer or fixes.

## Decisions (running log)

- Reviewed producer change `ffe9c912` (jj `vyrrmqpu`) against the current
  tree; the working copy was empty and no later change has touched any cited
  file, so line numbers below are both the producer's and the current
  artifact's. Subjects: the candidate spec, the parent spec, `CONTEXT.md`, the
  opening model, its test module, verifier and retained report, the models
  README, the k55/k65 briefs, the live k67/k57/k62/k63 bodies and the retired
  k66/k68/k69 chain. No test, build, verifier or model was run; the three
  subject SHA-256 digests were computed and match the retained report, with a
  fourth file as a differing control. Graph discovery was not used. No
  in-session reviewer was spent.
- Findings 1–3 warrant integration before the storage design consumes the
  contract: cut `integrate-review-design` with `leaf-insert` at
  `custom-native-storage-recovery-k67`, the first live sibling entry after
  this leaf in k65's directory.

## Findings

Line numbers are `docs/research/rejected-native-editor-transaction.md` at
`ffe9c912` unless another file is named; model files are under
`docs/specs/models/` at the same change. Ordered most severe first.

### 1. Medium — Full-tuple crash recovery manufactures a receipt for a tuple the companion is told to retire without one, and nothing says how that receipt is ever discharged

The chain: a crash with a Full, never-attached tuple takes receipt recovery
(286, 335): the successor persists `executor-lost` under the original tuple
and replays it (334). The companion, on the same crash, saw EOF on an
accepted-but-unattached activation and retired it *without* a receipt — the
rule k70 added at 112–116, 389 and 418. The receiver table then has no row
for the first `settled` arriving for a tuple retired that way: 418 addresses
an activation "with an assigned tuple", 423 an "identical terminal
duplicate" (this one was never received), and the recovery replies (443–446)
offer only `receipt-accepted`, `fully-retired` or `refused` ("mismatched or
evicted"). If the answer is `refused`, the executor has no deletion rule for
it — 477–478 delete only on `fully-retired` or positive peer-process exit —
and 462–464 forbid admitting another active invocation for that peer while
its terminal entry is unresolved. So one Modaliser crash in the
accepted→attached window leaves that peer's assisted selection blocked until
its extension host exits (604–609's restart step), for a case in which
nothing navigated and nothing native happened.

This is exactly the obligation k70's charter says not to invent ("no
companion activation or receipt obligation when none exists") and the
chosen alternative claims to avoid ("replaying a receipt to an unknown
tuple", 914–915). The Full ⇒ attachment-possible rule itself is sound (223–227)
and the `recover-volatile-no-send-witness` mutation discriminates it; the
gap is the *discharge* of the receipt it forces.

The model cannot expose this: `receipt(id, owner)`
(`editorOpeningRetirement.qnt` 152–157) requires only `disk == NativeReceipt`
and owner match — the companion always acknowledges — so
`fullTupleRecoveryUsesOriginalOwnerTest` shows the executor's correlation,
not that the receipt is dischargeable. The model also lets a *live* owner
take this path: `canRetireNative` (109–114) does not require `attachIssued`,
so a live executor holding Full with a no-send witness may choose a receipt
where the table (284) prescribes local retirement; no trace or invariant
fixes the live disposition.

Direction is the integrator's: a receiver row for "tuple retired without
receipt, first matching `settled`" answering `fully-retired` (and what the
companion retains to answer it after eviction); or a stated deletion rule
for `refused` on `executor-lost` for a never-attached tuple; or finding 3's
durable attach commitment, which shrinks the window to a crash between the
commit write and the enqueue. Whichever, say it, and give the live owner a
fixed disposition.

### 2. Medium — a same-peer waiter's durable record is indistinguishable from the active reservation after a crash, so the recovery table cannot be applied to two non-terminal records for one peer

The waiter persists a slot before its begin (219–220) and binds its tuple
durably on `accepted` (415); admission is checked only at the send fence.
So after a crash the successor can find *two* Full records for one peer: the
active one (possibly armed) and the waiter's, which is provably unattached
by construction (116: "Only when admitted does it become the durable active
reservation and attach") — but by *admission phase*, which the durable
vocabulary (partial / full / armed / terminal / local-retired) does not
record. The recovery table (329–337) is written for "the reservation",
singular; both records match its Full rows, so the waiter's takes receipt
recovery and produces a second `executor-lost` receipt for the peer, which
exceeds "one most recent retired receipt" per peer (451–453) and compounds
finding 1. The storage requirements (313–319) list expected-phase
replacement but no waiter→active promotion transition, so k67 has no phase
to realize. 291–293 ("retiring an unattached waiter never releases another
active owner's native slot") is the live half of the same composition and
is correctly assigned to k57 (k57 body 88–89); the crash half is assigned to
no one.

The model excludes the waiter (README 219–221) and, more than that, its
`pendingOpeningOwnsAdmission` invariant (`editorOpeningRetirement.qnt`
201–205) asserts that any Partial/Full record belongs to the admitted
opening — false for the design as specified. See finding 4.

Direction: either record admission durably (a phase or flag written at
admission, before `attached`, so a Full-unadmitted record retires locally
under 333's rule) or state that a waiter never holds Full before admission;
then give the successor an order for two records of one peer, and add the
transition to k67's list.

### 3. Medium-Low — the design applies "persist before issue" to native writes but not to the attachment send, and the alternative is neither adopted nor rejected

229–231: every native write persists **armed** before it can be committed to
issue, because its effect cannot be retracted. 223–227 make the tuple write
the attachment gate instead: Full means "attachment may have escaped". A
durable attach-commitment record written before enqueueing `attached`
bytes — the identical rule, at the identical shape of hazard — would let a
successor distinguish Full-unattached (locally retirable under 285, no
receipt) from Full-attach-committed (receipt path), and a crash between that
write and the enqueue would fail safe exactly as an armed-before-issue crash
does (235–237). Cost: one more durable write on a path that already accepts
two. Alternatives (912–926) record three options; this is not among them.
Not a defect of the chosen rule's safety — a visible trade-off left
unrecorded, and the one that decides finding 1's reach.

### 4. Low — `pendingOpeningOwnsAdmission` is presented as a contract property and is false for the specified design

`editorOpeningRetirement.qnt` 201–208 conjoins it into `safety`; README
226–236 credits `safety`-bearing traces as contract checks. Under the spec a
waiter holds Partial/Full while another opening is admitted (111–116,
219–220), so the invariant holds only for the one-opening slice. Likewise
`canRetireLocal` (96–102) requires `x.active == id`, so waiter local
retirement — the very rule k57 must check — is unexpressible here rather
than merely unmodelled. Direction: scope the invariant to the slice in its
name and the README, or split out the parts that are design properties
(Reserve/Bind pending ⇒ held by a live context) from the slice artefact
(⇒ `active == id`).

### 5. Low — several traces the README lists as discriminating are carried by a different guard, or have no control that has been seen to fail

- `pendingReserveCannotRetireTest` (`_test.qnt` 22): `retireLocal(1)` is
  disabled by `disk == Empty` as well as by `journalIdle`; the
  `retire-over-pending-storage` mutation (`verify-editor-opening.mjs` 48–49)
  leaves it green. Only `pendingTupleWriteCannotRetireTest` discriminates
  the journal guard; README 228 lists both under the same contract row.
- `disconnectDoesNotPermitTakeoverTest`, `disconnectDoesNotProveExitTest`
  (79–80) fail via `not(s.alive)` alone; no mutation touches that guard.
  `crashAloneDoesNotAuthorizeRecoveryTest` (81) *is* discriminating for the
  `excluded.contains` guard on `restart` (model 168), but no mutation removes
  it, so the control has never been seen to fail. README 233 lists all three
  as "discriminating traces".
- `staleCompletionCannotModifySuccessorTest`,
  `staleRetirementCannotModifySuccessorTest` (97–100): keys are never reused
  in the model, so a stale write to key 1 is disabled by construction
  (`pending == NoWrite`). The spec's concern (316, "mutate a reused slot")
  is capacity-slot reuse, which a key-indexed model cannot express. README
  235 cites them for "Old keys and owners cannot mutate successors".

Direction: add the missing mutations or reword those README rows as
illustrations, as the lifecycle README already does for its alive guard
(140–143). The remaining 12 mutations are each unique-anchored,
typecheck-gated and discriminating for their named target; the
`release-before-retirement-commit` mutation's second failure is recorded.

### 6. Low — the partial-record row is the design's only durability-dependent *release*, and it does not say whether a record from an earlier boot is "valid"

Every other row in 279–288 and 329–337 fails safe on doubt (retain,
refuse). 285/333 release admission with no receipt on the strength of
"Partial ⇒ attachment could not have been sent", which is true only if the
Bind write was *durable* before `attached` was enqueued (223–227). Lost
page-cache writes across an OS crash would show Partial while attachment —
and, since armed is written to the same store later, native writes — may
have escaped. The receipt sweep defers a different boot explicitly (561);
the partial row does not. Direction: parallel 561 in 285/333 (same boot, or
storage proves Bind-before-attached across power loss), and name that
specific ordering in k67's list at 313–319 as the one whose failure is
unsafe rather than unavailable.

### 7. Low — the model's peer can never close first, and that exclusion is not listed

`peerEOF` requires `closed` (model 91–95) and `deliverBegin` has no
companion deadline (64–68), so companion-side expiry (411, 413: begin after
the companion's 200 ms), refusal of an excess `identify` (409) and a write
error on begin/attached to a peer-closed stream are outside the model. The
README's exclusion lists (219–224, 260–263) name waiter composition, identity
challenge, capture, offers, effects and storage, not this. The spec covers
these in prose only. Direction: list it, or add a `peerRefuse`/`peerExpire`
event and a trace for begin issued into a closed stream.

### 8. Low — the sampled witnesses cannot separate live-executor local retirement from successor retirement

`editor-opening-verification.json`: broad `witnessedLocalRetirement` 87 =
`witnessedRestartWithRetirement` 87, `witnessedAcceptedLocalRetirement` 1,
steady 0/0/0. So sampled evidence for the live rows (282–284) is at most one
trace; the README (244–249) says deterministic traces supply them but
presents 87 as "reaches local retirement". A witness for `owner == executor`
at the `RetireLocal` commit would make the gap visible. Also
`witnessedRefusal` is 5000/5000 and 1000/1000: every trace hits a no-op
refused `request`, so 80-step traces are padded, as the lifecycle README
already warns for itself (294–296) and this section does not.

### 9. Low — grove task handles and process state inside the normative spec

k70 added bare `k67`/`k62` into a disposition-table cell (286) and `k67`/
`k57` into prose (302, 317, 880), and "This producer requires design review
before the storage design consumes it" (44–45). The spec now carries 11 such
references (208, 286, 302, 317, 569, 615, 880, 887–889, 936), following the
k66/k69 pattern rather than starting it. `docs/specs/` outlives `.grove/`;
after teardown a bare `k67` names nothing and cannot be grepped for. Not
k70's invention, but k70 put it in a table cell. Direction: name the *seam*
that owns each obligation (the storage contract, the executor-lifetime
witness, the runtime experiment) and leave the leaf mapping to the briefs;
move "requires design review" out of the spec.

### 10. Low — the chosen local-retirement decision is missing from the adoption ADR checklist

902–907 name four subjects to test at adoption; k69 added the fourth for
exactly this reason. "Retire never-attached openings locally, without a wire
receipt" has rejected alternatives (917–926) and fixes the storage phase
vocabulary; add it.

### Contested and found sound

- The three-way distinction: the disposition rows 279–288 are pairwise
  consistent with `canRetireLocal`/`canRetireNative` and with the phase and
  receiver tables; Full ⇒ attachment-possible is necessary given 223–227 and
  no successor can do better without finding 3's write.
- Reserve completion after expiry (`expiryDuringReserveTest`), lost
  acceptance (`lostAcceptanceRetiresWithoutReceiptTest`), begin delivered
  after local retirement and reclamation
  (`uncertainBeginMayArriveAfterReclaimTest` with the two
  `lateAcceptanceCannot*` refusals), attachment buffered before cancellation
  (`cancellationCannotRecallAttachmentTest`,
  `closedPeerRefusesLateAttachmentTest`): each has a deterministic trace, and
  each trace asserts what its name says.
- Local retirement cannot forget a navigable activation:
  `localRetirementHasNoEffects`, `navigationRequiresAttachment` and
  `attachmentRequiresTuple` hold in 6,000 sampled traces; the fence at
  259–265 and 415 covers the live case; `retire-issued-attachment` and
  `navigate-before-attachment` discriminate. A late `accepted` cannot bind
  or attach after stop (`canSend`), matching 262–263 and 428–432.
- Retirement and reclamation commit before release/reuse: 303–309 have two
  mutations and four traces; failure retains ownership or the slot.
- k67's added bullet (body 27–32) and k57's (86–91) are concrete and match
  313–319 and 861–870; k62 and k63 are untouched and live. The k55 and k65
  briefs, glossary and parent-spec pointer agree with the spec; the three
  new glossary terms say what the spec says.
- The retained report: 34 `run` names in the test module equal the 34 in
  the JSON, the 12 verifier mutations equal the 12 recorded, every failure
  list contains its target, the three subject digests match the current
  files, and the verifier partitions every test into passed or failed per
  mutation, excludes parse/type errors and re-digests after the run.

### Boundary

Nothing here is a keyboard-delivery claim, a shipping protocol, an
implementation plan or a custom-editor waiver. k67 keeps storage
initialization and repair; k62 and k63 keep their evidence questions; k57
keeps the runtime checks. Findings 1–3 warrant integration before k67
consumes the contract.
