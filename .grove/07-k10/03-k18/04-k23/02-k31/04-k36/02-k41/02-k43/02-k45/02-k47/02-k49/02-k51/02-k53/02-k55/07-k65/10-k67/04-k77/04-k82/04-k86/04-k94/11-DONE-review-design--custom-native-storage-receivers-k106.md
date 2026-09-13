# custom-native-storage-receivers-k106

**Reviews:** custom-native-storage-receivers-k98

## Goal
Adversarially review the completed application/cache/receipt semantics candidate
against custom-native-storage-semantics-k94's original charter before reader
validation or allocation consumes it.

## Context
Read the producer's commit by its stable handle, its diff against current source,
and the k94 brief's completion audit. Contributing producers are
custom-native-storage-application-k96 and custom-native-storage-cache-k97, with
their reviews/integrations k99/k100 and k101/k102. The resulting cache policy is
custom-native-storage-cache-policy-k103, reviewed and reconciled by k104/k105.

The current artifacts are the storage/transaction/window-parts specs, glossary,
encoding research, its typed codec and bounded companion/cache fixtures, and
the admission model with their frozen reports. The receiver now owns two
descriptor cells and one history cell independently of host Record phase.
The new first-old-receipt rule extends ticket-ordered history beyond command
drain; the added Quint trace injects a domain-valid receipt for a locally retired
host opening and must not be read as authorizing that host to emit it.

Graph discovery and coverage refused the active incompatible generation for k98.
Re-establish availability if possible, otherwise use bounded source evidence;
no project/generation or coverage was established by that producer.

## Done when
- Re-derive whether the typed Receipt/ReceiptTuple domain, complete equality,
  explicit host projection and companion admission table remain distinct and
  consistent. Check valid-outcome conflicts and positive semantic duplicates,
  first unattached recovery, foreign/absent tuples, both descriptors, history,
  command-draining receipt retention and successor isolation.
- Contest the history/discharge argument: older first receipts and late command
  completion must preserve newer unacknowledged history without losing any
  legitimate original obligation. Evaluate snapshot validation, refusal atomicity,
  ticket ordering and the fixture's joined-stream/host-serialization assumptions.
  Distinguish real receiver evidence from hypothetical or malformed host traces.
- Audit all k94 conditions across the contributing application/cache/receiver
  slices, including codec representability, truthful historical outcomes and
  the retained native/runtime prerequisites. Do not infer native completion,
  a live capture, runtime exclusion or complete wire/worker composition from
  valid values or the finite models.
- Check frozen executable/contract digests, named case/control preservation and
  assertion attribution. In particular, the retention mutation now starts from
  a fixed valid receiver state because mutating its setup masked the intended
  capacity check. Review this isolation and its separate transition witness.
- Produce findings without fixes. Any integration warranted by the review must
  run before custom-native-storage-read-validation-k95 or
  custom-native-storage-allocation-k91 consumes these artifacts; create its
  same-stem leaf in this node with this review handle as its pointer.

## Notes
No production adoption, implementation planning, host GUI, enrollment, epoch
repair or native certificate. k95/k91/k87/k83/k62/k63/k55/k57 retain their stated
boundaries. This is the required review of the completed semantics, not a review
of a process brief or a second implementation experiment.

## Findings

Read against commit f9d5afb (custom-native-storage-receivers-k98), which the
working tree still equals on an empty jj change. Line anchors are into that
commit's files. Findings only; no artifact was changed. Ordered by severity.

1. **Model — the Python receiver has no supersession: a descriptor the host
   names in `retains` stays attachable and commandable after a newer same-peer
   begin, and the two instruments diverge on the dialog lifecycle without
   saying which binds.** `Companion.begin`
   (`docs/research/custom-native-storage-encoding-evidence/receiver_model.py:57-92`)
   keeps a named cell unchanged and never marks it cancelled; `attach`
   (`:94-107`) refuses only a cancelled or receipted cell, a pending command
   or a second attached cell; `start_command` (`:109-118`) refuses only while
   a command is pending. So after `begin(k1)`, `begin(k2, (k1,))`, the calls
   `attach(k1)` and `start_command(k1)` succeed by inspection, and after
   `command_settled(k1)` with no receipt a second `start_command(k1)` succeeds
   again. The spec says "A selection of the same peer may cancel its active
   invocation" (`docs/research/rejected-native-editor-transaction.md:132-133`),
   "Enqueueing the latest same-peer request cancels the active request
   locally" and "A late attachment cannot revive a replaced or disconnected
   waiter" (`:171-176`), and gates `attached` on "still current and
   uncancelled" (`:549`). The Quint model encodes exactly that: `begun` marks
   every existing cell `peerStopped`
   (`docs/specs/models/editorAdmissionRecovery.qnt:81-86`), `deliverAttach`
   requires `not(peerStopped)` (`:114-118`), `command` requires
   `not(navigated)` (`:119-125`), and `waiterCancelsBufferedOldAttachmentTest`
   (`editorAdmissionRecovery_test.qnt:105-106`) pins it. No Python case
   attaches an older key after a newer begin, and `check_owners`
   (`test_receiver.py:29-36`) does not state the invariant. In the other
   direction the Python `attach` refuses whenever any command is pending,
   while the spec lets an admitted waiter attach and bars only navigation
   "until attachment and active worker drain have both occurred" (`:169-171`)
   and Quint permits `deliverAttach` during another job's command. The README's
   "the two instruments cross-check the history rule at different
   representations" (`docs/specs/models/README.md:393`) is true of the history
   rule and of nothing else the fixture models; nothing records these
   divergences or which instrument is normative where they differ. "Successor
   isolation" is therefore one-directional: the fixture shows a stale receipt
   cannot touch a successor, not that a successor's begin supersedes its
   predecessor.

2. **Spec — the normative receiver table records every first receipt
   unconditionally and acknowledges every identical duplicate, while the
   retention section and both models make recording conditional on ticket
   order.** The unattached-retired row says "record that immutable receipt and
   answer `fully-retired`" (`transaction.md:554`), the retired-tuple row says
   "Acknowledge retained history only" (`:557`), and the assigned-tuple row
   says "Accept a first terminal value" (`:553`); none mentions ordering. The
   section beneath retains the receipt "under the history ordering below" and
   says "every finalization … may populate history only when no newer ticket
   occupies it" (`:654-667`); `Companion._remember`
   (`receiver_model.py:132-134`) and the Quint `received`
   (`editorAdmissionRecovery.qnt:236-247`) do that, and a duplicate of an
   accepted-but-unrecorded older receipt is then refused as `descriptor
   absent` (`test_receiver.py:194`). k98's charter and the storage spec make
   the table "solely" the admissibility statement
   (`docs/research/rejected-native-editor-storage.md:404-405`), so a reader
   implementing from the table records the older receipt and answers its
   duplicate — the same roll-up-versus-section class as k104 finding 1. The
   k94 brief's audit row "The transaction table alone states admissibility"
   (`BRIEF.md:115`) inherits the gap.

3. **Design — the phase-versus-outcome check is keyed on retirement rather
   than on attachment, so a live never-attached descriptor accepts and records
   `focus-observed`, under a premise the fixture states and the table does
   not.** `receive` refuses `focus-observed` and `native-error` only when
   `cell.retired` (`receiver_model.py:176-182`); a descriptor that has been
   begun but neither attached nor retired takes the earlier branch, and any
   outcome lands in history (`test_receiver.py:73-84`, parametrized over all
   six outcomes, asserting `fully-retired` and `history == value` at
   `:81-82`). The spec's rationale, "an unattached activation cannot have
   issued native work" (`transaction.md:561`), holds for both never-attached
   states, since `retire_unattached` requires `not attached`
   (`receiver_model.py:120-130`) and attachment is irreversible. The Quint
   `accepts` (`editorAdmissionRecovery.qnt:230-235`) has the same shape, so
   the two models agree with each other and disagree with the rationale. The
   research states "truthful host outcomes assumed" for live tuples
   (`docs/research/custom-native-storage-encoding.md:258`); the table row
   (`transaction.md:553`) does not. Either key the refusal on attachment, or
   state the truthful-outcome premise in the row. Consequence for admission is
   nil (the descriptor is consumed either way); the cost is a companion history
   that can carry a positive focus result for an activation that never
   navigated.

4. **Evidence — the capacity control exercises a state the spec's own
   ordering cannot reach, the reachable refusal shape has no named case in
   either instrument, and the fixed-state witness is asserted nowhere.**
   `test_retained_descriptors_exhaust_capacity_without_evicting_history` and
   its isolated control (`test_receiver.py:208-238`) put two unattached-retired
   descriptors, both named in `retains`, beside a history entry and then begin
   a fourth same-peer opening. A named descriptor is a Full, armed or receipt
   host record (`transaction.md:673-677`); at most one live Active and one live
   Waiter exist (`docs/research/rejected-native-editor-storage.md:374`); and a
   further same-peer selection "retires its unstarted dialog before accepting
   a replacement" (`transaction.md:173-174`, `:682-686`), so the replaced
   waiter is locally retired and unnamed before the replacement opens. Two
   named unattached-retired cells plus a third begin is therefore a host
   violating its own admission rules — a legitimate robustness case, but the
   research row presents it as the bounded-retention property ("Two retained
   descriptors refuse another begin", `custom-native-storage-encoding.md:262`)
   under a "truthful complete retained snapshot" premise (`:280`,
   `receiver_model.py:5`). The refusal shape the rules do reach — a
   command-draining cell the host has already deleted (unnamed, non-evictable
   per `transaction.md:693`) beside the named active, then a third begin,
   which Quint's `canBegin` refuses (`editorAdmissionRecovery.qnt:73-78`) — has
   no named case in `test_receiver.py` and no named run in
   `editorAdmissionRecovery_test.qnt`. Separately, the comment "Same state as
   the trace above" (`test_receiver.py:224`) is the whole witness that the
   fixed pre-state equals the state the transition trace reaches; the two
   tests share no assertion, so the equivalence is by inspection. One
   `state(peer)` comparison at the end of the transition trace would make it
   checked.

5. **Evidence — the Python first-old-receipt path has no control of its own.**
   `late-drain-overwrites-history` (`verify_format.py`, `RECEIVER_MUTATIONS`)
   mutates `_remember` and is recorded against
   `test_late_old_drain_keeps_newer_receipt_history` only, because mutants run
   their named case; `test_late_first_receipt_keeps_newer_receipt_history`
   (`test_receiver.py:197-205`) is killed by the same mutant but that is
   recorded nowhere and no control names it, whereas the Quint side has a
   dedicated `late-first-receipt-overwrites-history`. Both finalizations funnel
   through `_finish → _remember` (`receiver_model.py:132-138`), so the rule is
   structurally covered; the research's "history ordering" entry among the
   eleven controls (`custom-native-storage-encoding.md:379-381`) reads as if
   both paths were contested. Attribution, not a missing obligation.

Assessed and not findings: the working tree equals f9d5afb on an empty jj
change; every recorded digest matches the tree — the eight executable subjects
and six contracts in `verification.json` (before equal to after equal to
current) and the three admission subjects; all 353 cases passed and all 56
controls record expected failure, rejected wrong-line and wrong-message probes
and unchanged mutant subjects; the three quality commands exit 0; compared by
name against ee1c548's report, no case or control was removed, 60 cases and 11
controls were added, and the one retained control that moved source file
(`ignore-retained-outcome`, format_model.py to receiver_model.py) carries a
`current_obligation` note, as do the two retargeted cases; the admission report
adds exactly one trace and one mutation, each new mutation's failure set is its
target alone, `late-drain-overwrites-history` still fails only its own target,
and both simulations' nine witness counts equal the prior report item by item;
the verifier refuses a substitution whose occurrence count is not exactly the
expected one, so the eleven receiver anchors are unique. The typed domain
holds: `ReceiptTuple` and `Receipt` are frozen dataclasses with structural
equality over every field and bytes by value, `bool` is refused as a ticket,
version is pinned to 1, decode takes bytes only and validates twice, and the
host projection refuses any non-Receipt phase, so LocalRetired cannot produce a
wire value. Refusal atomicity holds in `begin` (staged cells, capacity checked
before assignment, history cleared after) and in `receive` (every refusal
precedes `_put`); snapshot validation refuses unknown, duplicate, foreign,
overlong, self-naming and stale-ticket snapshots before mutation; ticket
ordering is enforced at begin and at every finalization. The Quint trace
`lateFirstReceiptCannotEvictNewReceiptTest` was traced step by step and does
what the research says, including that its final input is injected and that
the pre-change transition violated `receiptDischargeable`. The
history/discharge argument holds under the admission model: at most one Active
is Full, a Waiter never creates a receipt, promotion and a new same-peer
request wait for an unresolved Receipt's acknowledgement and deletion, and a
locally retired record never projects — so no legitimate older receipt can
arrive after newer history and no newer history can form while an older
Receipt is unacknowledged; consuming an older descriptor without recording it
loses no legitimate obligation. The two history-ordering Python traces are
consistent with reachable host traces up to their final injected receipt. The
k94 audit table maps onto the five original conditions, every downstream
boundary (k95, k91, k87, k83, k62, k63, k55, k57) is restated in the spec
intros, no ADR is earned by a reversible unadopted interface (consistent with
k92 through k105), and no Scheme or Swift source is touched, so the
portability and decision-free contracts are unaffected.

Evidence limits the integrator should carry, not defects: both receiver
instruments take assigned tickets, truthful snapshots and joined stream closes
as inputs; command settlement is an injected event; no socket, timer,
backpressure or promise is modeled; the Python fixture has no host, so every
trace's reachability is the reader's to check (finding 4 is the one that fails
it); no native certificate, wire delivery or store/worker composition is
established, exactly as the research states.

## Decisions (running log)

- Bootstrapped from the mandate; the handle resolves to a live leaf and the
  working tree equals the producer's commit f9d5afb on an empty jj change.
  Read the producer's diff by handle, the k96/k99/k100, k97/k101/k102 and
  k103/k104/k105 chain it reconciles, the k94 brief chain and the glossary.
  Graph tooling was not attempted; bounded reads of the named sources
  instead. No in-session reviewer: a review spends none. Ran no test, build,
  lint or format command; recomputed the fourteen encoding and three admission
  digests against the tree, compared case, control, trace and mutation
  identities and simulation witnesses to ee1c548's reports by name rather than
  by total, and traced both receiver instruments by hand against the spec's
  receiver table, retention section and admission rules.
- Findings 1 and 2 are worth acting on (a model that permits what a normative
  sentence forbids, with unrecorded divergence between the two receiver
  instruments; and a normative roll-up that states a different recording rule
  from its section and both models), so an integration is cut with the
  producer's bare stem, carrying this review's handle and not the findings.
  This review is the last entry of k94, so no later sibling holds live work
  and plain `leaf-add` places it where `pick` reaches it next, still ahead of
  k95 and k91 in k86. k94 and every ancestor remain live; no node closes.
