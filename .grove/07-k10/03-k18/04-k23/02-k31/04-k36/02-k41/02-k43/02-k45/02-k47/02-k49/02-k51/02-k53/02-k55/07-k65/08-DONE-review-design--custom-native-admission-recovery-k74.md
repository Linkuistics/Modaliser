# custom-native-admission-recovery-k74

**Reviews:** custom-native-admission-recovery-k73

## Goal
Adversarially inspect the durable admission and bounded receipt-discharge
candidate before custom-native-storage-recovery-k67 consumes it.

## Context
Read the producer's committed diff, candidate transaction spec, parent spec,
glossary and models README. Inspect editorAdmissionRecovery.qnt, its test module,
verifier and retained report, plus the changed live no-send rule in the opening
slice. No in-session reviewer was spent. This is a conditional protocol design,
not a shipping bridge or native-effect proof.

## Done when
- Contest the receiver's two descriptor cells and one retired receipt: first
  executor-lost after unattached EOF, lost ACK, conflicting/foreign/unknown
  receipts, permitted eviction, another same-peer opening and an old command
  draining after a newer receipt. Verify exact tuple/ticket correlation and
  that old callbacks cannot overwrite newer history or cancel a successor.
- Contest retained-tuple snapshots under delayed, dropped, reordered and
  peer-first-closed streams. Check the host's Bind-or-retire fence, peer-issued
  ticket ordering, duplicate/invalid lists, cell/stream bounds and whether a
  legitimate unresolved Full Active receipt can ever lose its receiver.
- Contest durable Active/Waiter roles, atomic promotion, crash/expiry around
  reserve, Bind, promotion, send, retirement and deletion. Include an armed
  Active plus Full Waiter, late journal completion and acknowledgement whose
  durable deletion failed. Verify local waiter retirement never releases the
  Active slot and live no-send retirement stays mandatory.
- Check the alternatives and their costs: separate attach commitment, delayed
  tuple binding, durable admission and receipt retention. Reject any inference
  that process exit, a model event or storage callback supplies disk durability,
  native quiescence or physical command drain.
- Read predicates and mutation anchors, not only trace names. Check complete
  test partitions, subject hashes, sampled witness gaps and that the composed
  slice's restrictions/external assumptions are represented honestly. The old
  worker/lifecycle models are not imported; do not infer full composition.
- Verify concrete storage transitions reach k67 and runtime stream/queue checks
  reach k57. Preserve k62/k63 and actual-companion binding/reload requirements.
  Produce findings only; if needed, insert integration before k67.

## Notes
No in-session reviewer, GUI work, implementation planning, installation or
custom-editor waiver. The fresh-context review owns the remaining design doubt.

## Decisions (running log)

- Reviewed producer change `c6aacca8` (jj `smqynyyu`) against the current
  tree; the working copy was empty and no later change exists, so line numbers
  below are both the producer's and the current artifact's. Subjects: the
  candidate spec, the parent spec, `CONTEXT.md`, the admission model, its test
  module, verifier and retained report, the changed opening model/test/verifier
  and its report, the models README, the k55/k65 briefs, the live k67/k57/k62/k63
  bodies and the retired k70–k72 chain. No test, build, verifier or model was
  run; the six subject SHA-256 digests were recomputed and match the two
  retained reports, with a seventh file as a differing control. The 45 `run`
  names in the test module equal the 45 in the report; each of the 22 recorded
  mutation partitions sums to 45 and contains its named target. Graph discovery
  was not used. No in-session reviewer was spent.
- The candidate spec carries no grove task handles; the k-handle grep on it and
  the new model files is clean against a dirty control on the k65 brief. The
  hits in the parent spec and glossary are lines outside this producer's diff.
- Finding 1 is a specification gap the storage design would otherwise have to
  guess at, and findings 2–5 correct what the README and alternatives claim
  about the evidence; together they warrant integration before k67 consumes
  the admission vocabulary. Cut `integrate-review-design` with `leaf-insert`
  at `custom-native-storage-recovery-k67`, the first live sibling entry after
  this leaf in k65's directory.

## Findings

Line numbers are `docs/research/rejected-native-editor-transaction.md` at
`c6aacca8` unless another file is named; model files are under
`docs/specs/models/` at the same change. Ordered most severe first.

### 1. Medium-Low — who may claim the vacant Active position while a same-peer Waiter awaits promotion is unspecified, and the single-peer model cannot decide it

346–347 bound the positions: one global Active, one *same-peer* Waiter,
"including provisional claims and pending promotion". 352–353 have promotion
move a Full Waiter "into the vacant Active position", and 355–357 make that
wait for the prior same-peer receipt's acknowledgement and durable deletion.
Between the old Active's terminal commit and that promotion the Active
position is therefore vacant for a real interval — the receipt round-trip, or
indefinitely while its acknowledgement is lost. 103–105 say only that an
*occupied* slot returns `busy` to another peer; 145–159 release native
admission the moment the receipt is durably retained, and 165 says "other
peers may be admitted" while the original peer's replay entry is retained.
Nothing says whether a foreign peer's reserve-with-role Active may claim the
vacancy while this peer's Full Waiter exists.

Both readings are consequential. If a foreign claim is allowed, the Waiter
stops being same-peer (the definition at 112–121 and the glossary's), its peer's
next selection is refused `busy` and so cannot replace it (105–107), and when
the foreign Active retires the *older* waiter promotes and navigates over the
user's refused newer intent — a latest-waiting inversion. If a foreign claim is
refused, the vacancy is a hold on the global slot that 346–347 should state and
the busy rule at 103–105 should name. The model settles neither:
`editorAdmissionRecovery.qnt` 42–46 refuses every `request` while
`x.waiter != 0`, but the model has one peer, so every request is same-peer and
the guard never meets a foreign claimant; the two-peer lifecycle model has no
waiter (README 401–405). k67's new bullet — "expected-key promotion
transferring the vacant Active position" — needs to know whether "vacant"
excludes a foreign provisional claim, because that is the storage invariant it
must enforce. Direction: state which reading binds, at 346–347 and 103–105,
and add the case to k67's promotion transition and k57's admission checks.

### 2. Low — the model's host-side fence is stronger than the spec's, and none of the three guards that carry it is isolated by a trace or mutation

586–591 fence a later same-peer *begin* on the older opening having completed
Full binding, or having permanently disabled attachment and joined its writes.
The model instead refuses the same-peer *request* itself unless the active is
already `Full`/`Armed` and no write is pending anywhere (`canRequest` 42–46,
`sendableBegin` 66–67), and `requested` 52–53 stops the active on the spot, so
a Partial active can never Bind after a waiter opens. That is safe, but it is
not the spec's rule: the spec lets an opening proceed and only the begin wait,
and it lets a cancelled opening's Bind commit during the join (295). README
369–370 describe `request` as "a successful identity opening and ticket
allocation" without saying the model forbids one while the active is Partial.

Because the three guards mask one another, no control isolates any of them:
removing `disk == Full or disk == Armed` from `canRequest` changes no test (the
stopped active can no longer Bind); removing `idle` from `sendableBegin`
changes none (`canRequest` already required it and `open` commits first);
removing `x.waiter == 0` changes none (capacity and the two streams already
refuse in `thirdStreamRefusesWithoutChangingOwnersTest`, `_test.qnt` 94–95).
The README row for snapshots (328) cites `omit-retained-tuples`, which mutates
the snapshot's *content*, not its *timing*. Direction: say in the README that
the fence is modelled as refuse-at-request, stronger than 586–591, and either
add a trace where a Bind completes during a cancelled opening's join before the
waiter's begin is sent, or list the begin-time fence as a k57 seam check only.

### 3. Low — recovery requires the waiter's *deletion*, not its retirement, before the Active's receipt, and the reason is not given

366–369 order recovery waiter-first; `recoveryWaitersCleared`
(`editorAdmissionRecovery.qnt` 181–185) tests `held and role == Waiter`, so a
waiter that is already `LocalRetired` but not yet deleted still blocks
`retireReceipt` on the Active — `recoveryWaiterMustBeReclaimedFirstTest`
(`_test.qnt` 60–61) passes only because `deleted(2)` is missing. The spec's
"retire/reclaim" (365) reads as either. No safety property depends on the
order: a successor cannot promote the old waiter regardless (`sending` needs
the current owner, 59–61; README 374–375), and the receiver's cells and
history do not consult it. What the order buys is a failure dependency: a
rejected waiter `Delete` (224–227) leaves the armed or unarmed Active's
`executor-lost` receipt unissuable until a later selection retries, and 321–322
already say a failed reclamation refuses that selection. The
`recover-active-before-waiter-reclamation` mutation shows the guard exists, not
that it is needed. Direction: either require only waiter *retirement* before
the Active receipt and say why deletion may follow, or state the reason
deletion must precede it.

### 4. Low — two costs of the chosen alternative are missing from its entry, and the rejected attach-commitment's "smaller window" is left unnamed

1098–1103 list the chosen design's cost as a promotion write, two inert cells
and ticket/retains correlation. Two costs are absent. First, every Full Active
that crashes between Bind and attachment send now takes the receipt path (298,
392), which discharges only if the *original* peer still exists to hold the
unattached-retired descriptor (568–570): a same-process peer renewal (749–751)
or extension-host replacement makes that no-effect opening reclaimable only by
process-death evidence or the user-controlled restart. That is exactly the
window the rejected attach-commitment (1104–1109) would have moved to local
retirement; the rejection calls it "smaller" without saying what it contains.
Second, the receiver keeps an inert unattached-retired descriptor in one of two
cells until the *next same-peer begin* omits it (622–623); with no later
selection it is held indefinitely, and it is not the "history" the sentence at
565–566 says a retained descriptor is not. Neither changes the choice; both
belong in the entry and in the adoption checklist item at 1073–1075.

### 5. Low — evidence statements that are narrower or looser than the README says

- `received` (`editorAdmissionRecovery.qnt` 233–243) sets `reply` on the shared
  record at acceptance, so a lost acknowledgement is the host declining to
  `acknowledge` (246–249), not a distinct event, and the host's receipt has no
  payload of its own — `receiptDischargeable` (286–290) therefore hardcodes
  `historyOutcome == 1`, matching `progressStep` 308. README 314–316 list
  "acknowledgement" among separate transitions without this qualification.
- `bind` (97–101) requires the peer's cell to be `Unattached`, so a Bind after
  a peer-first close is disabled; the Bind-then-EOF ordering is reached only
  through the crash trace (`recovered`, `_test.qnt` 13). README 340–341 credit
  "peer-first close" without saying begin into a peer-closed stream
  (`canBegin` 77, `streams.contains(k)`) has no named trace either.
- `rejectWrite` (224–227) excludes `Reserve`, so a reserve cannot fail and the
  provisional-only disposition (292, 323) is unexpressible; the opening README
  says so for its slice (291–292), the admission README does not.
- The cell-exhaustion refusal in `canBegin` (78) has no trace or mutation; in
  the model it is reachable only after the peer has already closed the active,
  because a live attached active and a draining descriptor each hold a stream
  and the two-stream bound refuses first. `deliverAttach`'s `not peerStopped`
  (116), `command`'s worker-serialization guard (122) and the `k > lastBegin`
  path's `streams` conjunct are likewise unmutated; README 341–342 acknowledge
  only the peer-first and buffered-attachment guards.
- `accepts` (229–232) takes any payload as a first receipt for an
  unattached-retired descriptor, whereas 484 and 568–571 accept only
  `executor-lost` or a no-effect outcome; a first `focus-observed` receipt for
  a never-attached tuple is accepted by the model and unaddressed by the spec.
- The `attach-before-promotion-commit` mutation (`verify-editor-admission.mjs`
  110–115) removes three guards at once; the README table (326) presents it as
  the control for "promotion commits before attachment" without noting that
  the `idle` conjunct alone cannot be isolated.

### 6. Low — a receiver row names an input that cannot arrive, and a glossary entry carries a rule

484 accepts the "first matching `settled` or recovery receipt" for a retained
unattached-retired descriptor. 561–563 close that descriptor's stream on the
EOF or cancel that retired it, so a dialog-stream `settled` cannot reach it;
only the single-line recovery frame (511–516) can. Say so, or the row implies a
live-stream case k57 might try to exercise. Separately, the new glossary entry
for **Retained-tuple snapshot** (`CONTEXT.md` 881–885) ends with a design rule
("local no-attachment retirements require no receiver acknowledgement"); the
format keeps definitions to what a term is.

### Contested and found sound

- The receiver never loses a legitimate unresolved Full Active receipt within
  the model: every path that could evict a descriptor (a later same-peer begin,
  577–601) is preceded by that record being Full/Armed/Receipt in the snapshot,
  because a same-peer request needs the active Full/Armed and no held receipt
  (`canRequest`), the snapshot is frozen with no pending write, and Receipt
  records stay held until acknowledged *and* deleted. `potentialReceiptRetained`
  and `receiptDischargeable` state this and hold in 2,000 sampled traces.
- The `history: k` assignment in `received` (239) applies no ticket order, but
  a first receipt for a cell descriptor can only occur when no newer receipt
  exists (the older one blocks admission and promotion until deleted), so the
  ticket rule at 574–575 is needed only for drains, where `finished` (128)
  applies it; `lateOldDrainCannotEvictNewReceiptTest` and its mutation
  discriminate that.
- Two Full records of one peer now recover in a fixed order with the Active
  slot preserved: `waiterNeverReleasesArmedOwnerTest`,
  `fullWaiterNeverCreatesReceiptTest`, `armedOwnerNeedsCompletionTest` and the
  `waiter-retirement-releases-active`, `forget-waiter-no-attachment-evidence`
  and `retire-uncertified-effect` mutations each fail exactly where named.
- Promotion: commit-before-attach, failed and interrupted promotion, and
  no-overtake of an unreclaimed receipt each have a trace and a mutation; the
  changed opening guard (`editorOpeningRetirement.qnt` 113) and its
  `live-no-send-receipt` control close the live Full no-send disposition k71
  found open, and `fullActiveLiveMustRetireLocallyTest` repeats it here.
- The delayed-older-begin refusal, evicted/foreign/unknown/conflicting receipts,
  lost acknowledgement blocking admission, failed deletion keeping the slot,
  and retirement/deletion committing before release each assert what their
  names say, and their mutations are unique-anchored and typecheck-gated.
- The retained report's witness counts match the README's prose exactly,
  including the zero promotion/deletion/arming counts in the broad set and the
  single armed trace in the progress set; the README says the armed-Active plus
  Full-Waiter recovery rests on the deterministic trace alone.
- k67's added bullets name reserve-with-role, role-preserving Bind, expected-key
  promotion, waiter-before-Active with an uncertified armed Active preserved,
  snapshot serialisation, acknowledgement-then-deletion-then-admission and the
  power-loss ordering for Partial and Waiter; k57's name snapshot freezing,
  reordered begins, ticket rejection, the receiver cases, the four bounds,
  invalid lists and ticket exhaustion. k62 and k63 are untouched; k55 and k65
  keep the actual-companion binding/reload condition with k57.
- No ADR is added; the adoption checklist gains the new decision, matching the
  k71/k72 pattern for this unadopted candidate.

### Boundary

Nothing here is a keyboard-delivery claim, a shipping protocol, an
implementation plan or a custom-editor waiver. k67 keeps storage
initialisation, durable ordering and repair; k62 and k63 keep their evidence
questions; k57 keeps the runtime and actual-companion checks. Finding 1 and
the evidence corrections in 2–5 warrant integration before k67 consumes the
contract.
