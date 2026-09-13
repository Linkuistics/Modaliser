# custom-native-executor-lifecycle-k61

**Reviews:** custom-native-executor-lifecycle-k60

## Goal
Adversarially review the executor lifecycle design against k60's original
contract before further platform design or the actual-overlay experiment
consumes it.

## Context
Read the producer's committed diff, current native-transaction/window-parts
specs, glossary and both ownership abstractions with their verifier controls.
The source seams remain editorActivation.ts, server.ts, the Scheme VSCode
operation, UnixSocketLibrary.swift, AccessibilityLibrary.swift, ShellLibrary.swift
and SchemeEngine's callback fence. Resolve the producer commit by its handle.
k62 and k63 name bounded platform evidence questions; they supply no evidence
until performed.

## Done when
- Contest executor-loss recovery, identity reuse and exclusive lease ownership,
  the durable record's arm/issue/return/retirement order, corrupt or absent
  storage, alive-but-disconnected behavior, and effects outliving the caller.
  Determine whether the conditional recovery rules and evidence prerequisites
  meet the original contract without disguising an accepted permanent wedge.
- Contest global admission versus per-peer command draining, lost done and
  receipt-accepted replies, full recovery capacity, later explicit selection,
  peer replacement/window close, latest waiting selection and stale callbacks.
  Inspect the old-command confinement assumption independently of bookkeeping.
- Contest the Scheme/native division and the actual executability of its
  contracts: asynchronous framing, eval-lock reentry, cancellation reaching
  native work, issue fencing, final resolve/compare/set, truthful joining,
  exclusive runtime replacement and inert defaults. Check legacy compatibility.
- Treat accessibility preparation as a persistent write: inspect actor,
  application checks before marker exposure, journal ownership, cancellation,
  initiation budget and the possible preparation of an application whose later
  peer marker refuses. Check single-attempt and effect-completion claims.
- Challenge model scope, witnesses and falsification controls. Neither a
  nativeCompleted/certifyQuiescence event nor a positive abstract peer-generation
  replacement proves its platform implementation. Review the late-offer trace
  and both focused samplers without crediting the broad run's zero write counts.
- Produce findings only. Preserve requirements and use the review kind's
  integration handoff if warranted; place it before the next live sibling.
  No competing in-session reviewer, runtime bridge, host GUI or acceptance waiver.

## Notes
The producer's models concern ownership, not native focus or a complete dialog.
Review the complete artifact and original contract, not only these named doubts.
k57 retains automatic keyboard acceptance after design review and platform evidence.

## Decisions (running log)

- Reviewed producer commit `10129a7` against the working tree at that commit
  (the jj working copy is empty; no later change touches the artifact).
  Subjects: `docs/research/rejected-native-editor-transaction.md`,
  `docs/specs/models/*`, the producer's `vscode-window-parts.md` and
  `CONTEXT.md` edits, the k55 brief and k57 body edits, the cited research
  notes, the SDK `AXError.h`/`AXUIElement.h` text the spec cites, and the
  source seams: `vscode-extension/src/editorActivation.ts`, `server.ts`,
  `dispatch.ts`, `actions.ts`, `extension.ts`, `peerEnv.ts`,
  `Sources/Modaliser/UnixSocketLibrary.swift`, `AccessibilityLibrary.swift`,
  `ShellLibrary.swift`, `SchemeEngine.swift` and `apps/vscode.sld`. No test,
  build or verifier was run; the models and verifier were read. No in-session
  reviewer was spent.
- Findings warrant integration before k62 and k63 consume the contract: the
  two high findings are design defects independent of what either evidence
  task establishes. Cut `integrate-review-design` with `leaf-insert` at k62,
  the first live sibling entry after this leaf in k55's directory.

## Findings

Line numbers are `docs/research/rejected-native-editor-transaction.md` at `10129a7`
unless another file is named. Ordered most severe first.

### 1. High — no observation is ever specified as an established completion disposition, so the uncertain-effect branch is the ordinary outcome of every write, and it is a global, relaunch-surviving wedge with no exit

Release condition 2 requires that "every potentially outstanding native effect
has an established completion disposition" (100–104). The spec forbids clearing
`armed` on function return (167–168), and refuses function return, process
exit, a successful subsequent read and elapsed time as proof (205–208); an AX
error return is `call-returned` with quiescence unknown (426). Nowhere does it
say what observation *does* establish the disposition for a live executor on
either write. The model's `nativeCompleted` is annotated "a PROVEN completion,
not 'some AX result returned'... not supplied here"
(`editorExecutorLifecycle.qnt:120–122`) and `models/README.md:84–90` calls its
implementation a platform prerequisite. So the happy path has no specified way
to retire either.

The branch is reached on the live path without any crash:

- **An AX error return from preparation or focus.** The cited evidence records
  the preparation write returning `-25204` against a live Code process
  (`docs/research/custom-peer-native-window.md:111–113`); the SDK defines that
  code as messaging failure *or* the target being busy or unresponsive
  (`AXError.h:48–49`). Under 192 and 426 that is retained uncertainty.
- **A focus write that returns success but whose confirmation does not observe
  focus within the budget.** The cited controls record exactly that shape: the
  setter returns 0, the immediate read stays false, focus appears later
  (`docs/research/custom-image-native-target.md:51–56`). "A pending call or
  armed uncertainty cannot be detached by a timer" (457–458).
- **Cancellation winning the fence after arming.** The record is armed, nothing
  was issued, and no rule lets the live executor, which knows it never issued,
  clear the arming (167–168). The model reaches the same state in
  `observedCancellationPreventsWriteTest` and can leave it only through the
  external `certifyQuiescence`.

In each case the native slot is held (`ownsPossibleNative`), every other peer
is refused including legacy sends (73–75, 223–224), the reservation persists
across relaunch as `recovery-unavailable` (192), no record reset exists
(175–176), and graceful reload "awaits native retirement" (211–212), so quit
either hangs or leaves the armed record; the spec does not say which. No manual
recovery is specified anywhere.

The review-prerequisites section frames the open question as recovery "after an
AX messaging error or executor death" (14–15). That understates its scope to
the point of disguising an accepted permanent wedge: as written, a slow
confirmation on the success path wedges the feature for every window until an
evidence task lands, and a returned success has no defined disposition at all.
k57 is chartered to follow this reviewed contract and cannot build the write
path without inventing the rule. Against k60's first bullet, quiescence is
defined but never satisfiable by any specified observation, which is not an
"executable recovery rule".

Direction belongs to the integrator: state the result classes the live path
treats as an established disposition now (for focus, plausibly route-resolved
focus observed; for preparation, the spec must say), state explicitly that
anything else wedges globally across relaunch under the current rules, and
either name a bounded user-visible recovery with its stated risk or state that
k57 may not exercise the write path until k62 lands.

### 2. High — the recovery table drains only through "positive evidence that the old peer lifetime has ended", which the design never defines; under ordinary window reloads it fills to its cap and then refuses every new peer, durably

An entry is retained per peer whose `settled` or `done` was lost (286–290). It
leaves by `receipt-accepted`/`fully-retired` on a later explicit selection of
that same peer (292–299), or by positive old-peer-lifetime evidence (300–301).
A peer replaced by an extension-host restart or window close never selects
again under its old address (ADR-0027 non-reuse; the pointer names the new
peer), so its entry can leave only by the positive evidence. The spec says what
that evidence is not (socket failure, 301) and the model adds EOF, idle timeout
and ENOENT (`editorExecutorLifecycle.qnt:250–251`), but neither says what it
is; the model makes it the oracle action `replacePeer`. The companion announces
nothing on deactivation beyond unlinking its socket
(`vscode-extension/src/extension.ts:137–159`), which is the rejected class.

So each lost acknowledgement to a since-replaced peer is a permanent slot, and
window reload while a dialog is in flight is the routine trigger (the root
brief's "restarting VSCode at a convenient point"). At 16, "Full capacity
refuses a new peer locally" (288–289), durably, with no reset (175–176). k60's
second bullet asked for "bounded bookkeeping and how a later explicit
selection makes progress after a lost acknowledgement"; the bound is a cliff
with no defined drain for the one case that produces entries.

Direction: define the evidence (the design already receives a peer's
extension-host PID through the pointer file, `vscode-extension/src/pointer.ts`;
the sweep already classifies refused sockets; a generation announced in
`parts` is another option), or bound the table by age with a stated risk.

### 3. Medium — global admission is held from admission rather than from offer, and refuses other peers' legacy sends that the design's own premise makes safe; the k58 per-peer direction is neither adopted nor recorded as rejected

The slot is occupied from admission, before navigation, when no native work
can exist, until native retirement (72–80). While occupied, any selection of
another peer is refused, legacy included (73–75; 223–224 for an older peer).
That refusal protects nothing the design does not already protect: a legacy
`focus-editor` is honoured only by the focused window
(`vscode-extension/src/actions.ts:101–104`), and if another window is focused
the handoff's own companion has already cancelled from enqueue
(`editorActivation.ts:155–159`). The spec itself relies on commands being
addressed to their original window to admit another peer after a cancelled
pre-offer invocation retires (122–126); it applies that premise in one
direction only.

Cost: every editor selection in every other window is dropped for the length
of any image handoff, and permanently under finding 1. k58 finding 2 proposed
per-peer gating with the focused-window marker as the safety argument; k60
chose global refusal and the Alternatives section (513–530) does not say why.

Direction: hold the global slot from offer and never refuse legacy sends to
other peers, or record in Alternatives why admission-from-enqueue is required.

### 4. Medium — the same-peer waiter contradicts the "existing worker unchanged" and "only its active transaction" claims, and neither model covers it

The waiter has an accepted, unattached dialog, reserves replay capacity, is
retired by disconnect and may receive before-offer `done` (82–89). That is a
second live transaction and a second open stream at a companion the spec
bounds to "only its active transaction and most recent retired receipt"
(304–305). At the companion, enqueueing into the existing adapter aborts the
active request and navigates on drain (`editorActivation.ts:160–166`), so an
accepted-but-unattached waiter cannot enter that adapter without violating
"must not navigate before attachment" (230–231); it needs a pre-attachment
queue the spec does not name, and the active invocation's cancellation on
same-peer reselection must then arrive as Modaliser's `cancel` frame rather
than the adapter's local latest-waiting rule. "The companion keeps its
existing one-active/latest-waiting activation worker" (90) is therefore not
accurate for assisted dialogs.

The lifecycle model's `canAdmit` returns `Busy` for the same peer while it has
an active job (`editorExecutorLifecycle.qnt:44–46`), and
`laterExplicitSelectionReplaysReceiptTest` shows a same-peer selection refused
and progressing only through environment `receipt`, `drain`, `evictReceipt`
and a fresh `request`. The spec says it "may wait only in that peer's bounded
queue" (296–297). The model checks a different mechanism from the one the
spec describes for k60's lost-acknowledgement progress path, and the README
credits latest-waiting to the worker model, which has no admission or replay.
The waiter falls between the two abstractions and the Validation section
(475–479) does not list it as excluded.

### 5. Medium — corrupt or missing-when-expected records are permanent refusals with no defined reset, and "missing-when-expected" is undecidable from a single record

"Unreadable, missing-when-expected or inconsistent records refuse admission
rather than being reset. No automatic record deletion is recovery" (174–176).
The lease claim is mandatory before any editor send (59), so an unreadable
record disables legacy selection too. The spec lists "OS/host restart with a
corrupt or unavailable record" as an evidence requirement (213–216); evidence
cannot repair a file. What a user then does is a design decision the spec
must make: a documented manual reset with its risk, a checksummed two-slot
journal, or an explicitly accepted refusal.

The host stores "one active reservation" (158) and nothing else records that
one is expected, so a missing file is indistinguishable from a fresh install
unless a second artifact says otherwise; the refusal rule assumes a storage
layout the spec leaves to the host contract.

### 6. Medium — the three closed contracts split the two load-bearing orderings across contract boundaries, so they are either natively coupled and untestable through the inert seam, or Scheme-mediated and in breach of the no-reentry and no-yield rules

EOF cancellation must reach the focus context's cell "directly, without first
waiting for Scheme callback reentry" (412–414): EOF is observed by
`vscode-editor-dialog-native`, the cell belongs to `vscode-image-focus-native`
(390–394). Arming must precede issue with "no asynchronous work scheduled
between" (420–424): `arm` is under `vscode-editor-lifetime-native`, `issue`
under `vscode-image-focus-native`. If Scheme sequences them, the durable arm
write runs under the evaluation lock, against 418, and EOF-to-cancel takes a
reentry hop. If Swift couples them, the coupling sits outside every listed
contract and "Tests replace that same dependency with inert adapters" (386)
cannot exercise it. The monolithic-runner alternative (520–523) is rejected
for moving policy into Swift; these two orderings are not policy.

Direction: one invocation-scoped native object owning the cell, the journal
step and the stream's EOF hook, with Scheme holding one handle; or state that
these two orderings are verified only at the Swift seam.

### 7. Medium — the successor's "fresh checks" do not observe active group, so a late `focusNextGroup` from a replaced peer passes every stated check

The spec defers physical confinement to k63 and says a successor "must use its
own fresh focused-window/marker/route checks" (128–134). Inspected on their
own: the companion checks active public group at offer and at ready (341–343,
371); Modaliser's native compare matches orientation, child order and
dimensions, columns and the target strip's names and selection, then follows
the placeholder link (356–362, 372–375). None compares VSCode's active group.
In the same surviving window, an old peer's `focusNextGroup` dispatched before
an extension-host restart and landing after the successor's `ready` leaves the
image tab selected in its strip and the marker in the focused window, so the
compare passes and the setter fires: the image receives AX focus while the
workbench's active group is elsewhere. Space scrolls; every workbench
keybinding acts on the other group. Not a wrong setter target, but a
divergence the argument at 131–134 claims to cover and does not, and one k63's
body does not name.

### 8. Low — preparation's "when required" has no stated test, and the persistent write's cost is missing from the adoption boundary

"May attempt `AXManualAccessibility = true` once per invocation when required"
(327–328): the only stated memory is the in-process last-prepared entry (330),
lost on relaunch, and nothing says whether marker visibility is read before
the write. Without that, every invocation after a relaunch writes, and each
write is an armed effect under finding 1. The process-wide, never-reset effect
on the user's editor is stated as explicit (320–326) but the adoption list
(500–505) omits it; the parent spec's edit says it "is part of the candidate
adoption contract", so the candidate should say so where adoption is defined.

### 9. Low — model and verifier scope

- `certifyQuiescence` requires `not debt`, and only `lateEffect` or
  `nativeCompleted` clear debt (`editorExecutorLifecycle.qnt:157–164`). The
  model can therefore certify only after an effect has landed; it cannot
  express the barrier k62 is chartered to look for, a write proven unable to
  land without landing. If k62 yields one, a new transition is needed and
  `truthfulReceipts`/`ownsPossibleNative` re-checked; README's exclusions
  should say so.
- `noWriteAfterObservedCancel` is tautological here as in the worker model
  (`canIssue` → `liveNative` → `not cancelled`); `models/README.md:30–32`
  records that for the worker model and the lifecycle table row does not.
- `liveDisconnectedExecutorCannotBeReplacedTest` is vacuous: `restart`
  requires `not alive`, so it fails with or without `disconnect`, and no
  mutation targets that guard. The alive-but-disconnected claim has no
  falsification control.
- The lifecycle steady run reports 897 focus writes at seed `0x60`; the worker
  model's steady run reports 897 permits and 897 setters at seed `0x56`
  (`models/README.md:46–52, 121–130`). Different models, different seeds,
  identical count. The verifier prints its JSON report to stdout and nothing
  in the tree retains it, so a transcription error cannot be distinguished
  from coincidence. Retain the output beside the README as the research
  directories do.
- The Validation section credits the checks with contesting "receipt loss"
  (478–479); the lifecycle model has no loss event, only delivery or refusal.
  Loss is the absence of an action, which is fine as sampling but is not an
  event the text can name.

### 10. Low — the inert-default sentences contradict each other, and "host workspace metadata" collides with the glossary

"A host that has never installed it keeps the existing notification behavior"
and "changing the Scheme dependency to `#f` cannot bypass an occupied
coordinator" (64–68) cannot both hold for a `make-parameter` default: under
`#f` the legacy path is leaseless by the first sentence. The intent, join
before uninstall, needs a mechanism or a softer statement.

"Host workspace metadata" (310–311) means the host's running-application
record (`Sources/Modaliser/AppLibrary.swift:39` uses
`NSWorkspace.frontmostApplication`); `CONTEXT.md` reserves **Workspace** for
the VSCode folder path and is load-bearing against exactly this drift.

### 11. Low — ADR set at adoption

No ADR is earned yet and the spec says so; that is right for an unshipped
candidate. Three decisions here would pass the three-part test on adoption
and are not named as future ADR subjects: a durable cross-relaunch reservation
that can disable a feature; a persistent write into another application; a
Modaliser-wide admission gate on editor selection. The adoption list (500–505)
names the wire inventory, ADR-0026, capability handling and delivery; add
these so the set is reconciled at adoption rather than discovered afterwards.

### Contested and found sound

Native release independent of `done` and the per-peer drain separation
(96–121), matching `lostDoneDoesNotBlockOtherPeerTest` and
`localCommandDrainIsSeparateTest`; busy changes no state at the refused peer
(75–76; mutation `cancel-unrelated-on-busy`); the durable order
tuple-before-attached, arm-before-issue, terminal-before-release (156–177) with
the crash-in-gap case conservative; recovery echoing the old executor identity
(196–197; `foreignReceiptRefusedTest`); the late-offer trace and its restored
mutation (`retireNative` is enabled after `cancel`, the offer sets
`outstanding`, `canArm` refuses, the receipt settles); both focused samplers
are strict subsets of `step` and the broad run's zero writes are not credited;
the phase transition table, late-frame precedence, closed recovery replies,
companion-expiry cancel and executor-expiry retirement resolve k58 findings 4
and 5; late marker creation and full-name comparison remain recorded
trade-offs; preparation after offer with application checks before the write,
no reset, no extra Code permission is consistent with the k54 locus and k58
finding 3; the in-process worker claim separates itself honestly from k54's
child-helper controls (48–52); old-command bookkeeping
(`oldCommandCallbackKeepsNewPeerTest`).

### Boundary

The original requirements stand unchanged. Nothing here is a custom-editor
acceptance waiver or a keyboard-delivery claim. k62 and k63 remain the
platform-evidence owners; findings 1 and 2 are design defects independent of
what either establishes, and k57 still requires automatic delivery and the
refusal/settlement behaviour demonstrated together through the actual overlay.
