# custom-native-transaction-contract-k58

**Reviews:** custom-native-transaction-contract-k56

## Goal
Adversarially review the native transaction design against its activation,
settlement and native-acceptance contract before the actual-overlay experiment.

## Context
Read the producer's committed diff and current
`docs/research/rejected-native-editor-transaction.md`, its parent window-parts spec,
and the executable ownership model's stated exclusions. The producer's first
reader exposed lifecycle gaps and prompted substantive attachment/admission
changes. No runtime bridge or automatic keyboard delivery is established.

## Done when
- Contest the complete candidate, especially initial-reply loss, attachment,
  coordinator admission across peer replacement, cancellation during local awaits,
  early/late terminal receipts and the distinction between receipt acceptance
  and actual retirement. Determine whether each claimed recovery is executable
  and whether any new owner can bypass unsettled native work.
- Check the scope of every claimed guarantee and executable result against the
  actual source seams. The ownership abstraction does not model the new dialog
  phases, cross-peer admission or native reality; do not credit those from its
  green tests. Challenge the verifier and controls where material.
- Produce findings only, preserving the original requirements and the boundary
  that adoption/planning needs automatic native proof. Follow the review kind's
  integration handoff only if findings warrant it.

## Notes
This is the tree-level review after the picked producer's sole in-session reader;
do not add another reviewer. The native VM experiment follows in k57. Neither
this review nor the ownership model supplies a custom-editor acceptance waiver.

## Decisions (running log)

- Reviewed producer commit `3f95194` against the working tree at that commit
  (no later change touches the artifact). Subjects:
  `docs/research/rejected-native-editor-transaction.md`, `docs/specs/models/*`, the
  two `vscode-window-parts.md` edits, and the source seams the design names
  (`vscode-extension/src/editorActivation.ts`, `server.ts`, `dispatch.ts`,
  `Sources/Modaliser/UnixSocketLibrary.swift`, `AccessibilityLibrary.swift`,
  `ShellLibrary.swift`, `apps/vscode.sld`). No test, build or verifier was run;
  the model and verifier were read. No in-session reviewer was spent.
- Findings warrant integration before the overlay experiment: the two high
  findings are lifecycle wedges k57 would build on. Cut
  `integrate-review-design` with `leaf-insert` at k57's slot, per the
  directory-local placement rule; k57 is the first live sibling after this leaf.

## Findings

Line numbers are `docs/research/rejected-native-editor-transaction.md` at `3f95194`
unless another file is named. Ordered most severe first.

### 1. High — a Modaliser relaunch or crash during an outstanding handoff strands the companion with no exit

After an offer may have escaped, the companion retains the worker and refuses
all editor navigation, legacy included, "until a matching terminal receipt
arrives" (224–228), and "There is no timeout-based force release" (238). A
receipt matches only if it carries the original executor-instance identity
(49–53). A restarted Modaliser has a new instance identity and "cannot invent
its predecessor's receipt" (237). So no receipt that can ever be emitted matches,
and the peer's only exit is an extension-host restart. The spec discusses the
coordinator's lost record (232–243) but never states this consequence for the
surviving peer. Relaunch is the documented config-reload path (ADR-0018,
`CLAUDE.md` "Relaunch"), so the trigger is routine.

The evidence the spec says is missing (239–240, "quiescence of the previous
native execution context") is exactly what executor death supplies: a dead
process initiates nothing further, and a setter already issued landing late is
already accepted at 216–222. The design treats connection loss as
indistinguishable from an alive-but-silent executor; it need not be. Resolution
belongs to the integrator, but the direction is a companion-side rule for
executor death (for example, the initial frame carries executor PID and start
time as correlation data, consistent with 52–53, and connection loss plus
observed exit settles the handoff as "executor lost"), or an explicit statement
that the wedge is accepted and how a user recovers.

### 2. High — the Modaliser-wide coordinator releases on a remote acknowledgement of a fact the companion already enforces, so one lost `done` disables editor selection for every peer

The coordinator is one across all peers, refuses legacy sends while occupied
(39–47), and is released by the companion's `done`, not by the receipt: "A
receipt does not release the coordinator while those local companion commands
remain unconfirmed" (121–123). Recovery replays the receipt at most three
times with 200 ms each and no delay between, then "makes no autonomous
retries"; a later selection replays only "for that peer" (127–134).

The hazard the gate names is "an old native effect could race a new traversal"
(227–228, 233–236). That native effect is Modaliser's own call, whose
settlement the executor observes locally. The companion's residual drain is
already serialized by its own activation operation (one active, latest
waiting; `editorActivation.ts:134–167`; spec 32–37), and a legacy notification
to that peer enters the same queue. Holding the global gate on `done` therefore
protects nothing the peer does not already protect, and costs:

- Lost `done` after a delivered `settled`: three immediate replays most likely
  read "receipt accepted, draining" and give up; every peer is refused until
  the user presses a row in that one window.
- Extension-host restart or window close after `settled` (ordinary per
  ADR-0027): replay can never succeed; every peer is refused until Modaliser
  relaunches.
- A press in another window enqueues a dialog that cannot attach (42–43) and,
  under the adapter's enqueue-aborts-active semantics
  (`editorActivation.ts:160`), silently cancels whatever that window was doing.

Direction: release the coordinator when the executor's own invocation is
retired, or at the latest on "receipt accepted"; keep a per-peer
unresolved-receipt record for the replay obligation; attempt replay before any
new assisted work regardless of peer. Per-peer gating is safe because the
pre-setter route reacquisition requires the marker in the currently focused
native window (154–156, 173–177), so a legacy send to another peer cannot
coexist with a native effect on this one.

### 3. Medium — the read-only inspection phase depends on Electron accessibility being enabled, which every cited control achieved by a write the phase table forbids

`attached` authorizes no native read or setter (95); `offer` authorizes
read-only work (96); the route is marker, grid, link (154–169); "Native
rendering remains a checked compatibility dependency" (159–160). Every native
observation in the evidence chain ran after an `AXManualAccessibility` write on
the Code process (`docs/research/custom-image-native-target.md:21–27`;
`docs/research/custom-peer-native-window.md:111–115`, where the cold tree has
12 nodes and no marker until activation). The spec assigns that write to no
phase and no actor, and does not account for its persistence (Chromium
accessibility stays on for the process) or cost. As written, the first assisted
activation on a fresh Code process finds no marker and refuses. Direction:
state who enables it and when (it is a write, so before `offer`'s budget
starts, plausibly at `attached`), whether it is ever disabled, and that it is
an effect on the user's editor the adoption decision must own.

### 4. Medium — the phase table has no transition relation, so "wrong-phase" and "duplicate action-bearing" are not checkable

Both sides reject wrong-phase frames and rejection cancels and drains (86–88),
but 92–101 lists phases without the legal sequences. Cases the text relies on
and never classifies: `settled` directly after `offer` (refusal, no `ready`);
`settled` after `attached` with no offer (117–120); `cancel` from the companion
before `attached` (a superseded or focus-lost request, 74–78) and the
executor's `attached` arriving after it; `permit` arriving after the executor
observed `cancel` (sticky per 216–219, so ignore rather than reject); and the
recovery request's reply values "receipt accepted" and "fully retired"
(123–125), which belong to another method and are not in the closed set. Two
implementations will disagree on which of these are violations, and a
disagreement is a spurious cancel. Direction: an explicit transition relation
per sender, an ignored-versus-rejected rule for late frames, and the recovery
reply values as part of the closed set.

### 5. Medium — settlement liveness when the permit never arrives is unstated, and the two equal budgets do not compose

"The companion refuses permits after its deadline; Modaliser refuses new native
calls after its own" (194–195). Neither emits a frame. An executor idle in
`ready` has no pending call and initiates no observation, so 200–201 does not
make it retire; the `expiry` outcome (100) implies it does, but no rule says
so. Separately, the companion's clock starts at offer construction and
Modaliser's at receipt (192–193), both 1,000 ms; any inspection that uses most
of Modaliser's budget arrives at a companion whose deadline has passed, so the
effective executor budget is strictly less than nominal and slow-but-in-budget
targets fail deterministically. Direction: companion deadline sends `cancel`;
executor expiry with nothing pending retires with `expiry` and sends `settled`;
state that the companion's budget must exceed the executor's plus two
transport hops plus its own layout re-read. k57 measures the numbers; the spec
should state the relation.

### 6. Medium — the Modaliser-side seams are not named, though the surface was to be chosen "at the existing inert seams"

The design names a "host-installed, asynchronous activation runner" (25–27),
"an asynchronous transport adapter" (89–90), Modaliser resolving the
application "itself" (154), and a pre-setter reacquisition with "no
intervening await" (216–219). What exists: `unix-socket-request` (synchronous,
200 ms) and `unix-socket-send` (`UnixSocketLibrary.swift:40–41`); five
accessibility procedures with no `AXLinkedUIElements` traversal, no web-area
setter and no app/window/marker resolver (`AccessibilityLibrary.swift:89–93`;
ADR-0026 "AccessibilityLibrary gains nothing"); and one asynchronous native
callback pattern, `run-shell-async-native` re-entering under
`withEvalLockNonBlocking` (`ShellLibrary.swift:184–185`). The design therefore
needs at least an asynchronous framed-dialog primitive with per-frame
callbacks, and a bounded route-resolve-compare-and-set primitive (the
no-intervening-await requirement forces the final reacquisition and setter
into one synchronous native call, which is a specific op rather than
native-element dispatch), plus a stated home for the coordinator and dialog
state. None is named, so seam height and count cannot be judged and k57 will
choose them ad hoc. Direction: name the new primitives and their contracts,
place dialog phases and coordinator in Scheme per the scheme-first doctrine,
and put the runner under the ADR-0023 `-native` inert-by-default rule.

### 7. Low — the marker is created at the latest possible moment, charging its render-to-AX latency to the native budget

The transient status item is created after navigation and validation
(138–147) and the budgets start at offer construction and receipt (190–193).
The marker carries no target information (146–148), so nothing prevents
creating it at `attached` and binding its identifier in the `offer`. The
research records long and late marker observation
(`docs/research/custom-peer-native-window.md:111–115`).

### 8. Low — the offer carries every group's ordered tab names but the check uses only the target strip's, under a 64 KiB frame cap

Offer content at 148–150 against the required agreement at 162–165 and the
cap at 86–87. A window with many groups and long labels exceeds the cap, the
frame is malformed, and rejection cancels the handoff deterministically for
that window. Per-group column, tab count and selected slot, with names for the
target strip only, would satisfy 162–165.

### 9. Low — ownership model and verifier scope; labels overstate, claims do not

No defect in what the model claims. (a) `revalidate` guards on
`nativeCancelled`, the executor's private bit
(`editorFocusOwnership.qnt:94`), so no trace has a permit reaching an executor
that already observed cancel, the frame case finding 4 needs classified.
(b) `noEffectAfterLocalCancel` is tautological: `effected` records
`x.nativeCancelled`, which `canEffect` requires false (114–120, 161); only the
`ignore-native-cancellation` mutation and its deterministic test give it force,
and `models/README.md:36–39` should say so. (c) `nativeChecks` is never
restored (105–107), so no sampled trace has a successful invocation after an
invalidation; `steadyStep` omits the action, which is why the setter is
reachable there. (d) No falsification control targets the one-offer-per-
activation rule (spec 103; `offer` line 84); `oneSetterPerRequest` would notice
under `steadyStep` only. (e) No expiry action exists, so `expiry` (100) and
finding 5's stall are outside the model, as the README states.

### 10. Low — the transaction vocabulary is not in the glossary

`CONTEXT.md` carries Peer, Token and the pointer file but none of outstanding
handoff, coordinator and admission, attachment, executor instance, marker,
offer, ready, permit, receipt and settlement, which the brief chain and k57
already use. Not required before adoption; the terms are hardening.

### 11. Low — companion server idle timeout

`server.ts:17` destroys a connection silent for 5 s and `server.ts:47–54`
discards everything after the first line. The spec acknowledges the new
adapter (89–90) but not the idle timeout, which would turn a slow navigation
into "Connection loss cancels" (224). Implementation note for k57.

### Contested and found sound

Initial `accepted` loss (116–117); receipt acceptance versus full retirement
on the dialog path (120–125); a stale receipt cannot release a newer activation
(131–134; model `matches`, 146–148); no navigation or offer before attachment
(74–78) and no native work before offer (95–96); cancellation during the
revalidation await (171–172; model 100–103); the permit/cancel race stated as
accepted (216–222); the frontmost-application plus focused-window marker rule
is safe for background windows and multiple Code processes; the alternatives
list (279–293). The k56 "Done when" is met: alternatives compared, candidate
recorded with correlation, revalidation, execution locus, budget and terminal
rule; the named interruption traces exist; model limits are stated; the parent
spec is reconciled; no implementation planning was created.

### Boundary

The original requirements stand unchanged. Nothing here is a custom-editor
acceptance waiver. Adoption and planning still require automatic keyboard
delivery and the supported refusal and settlement behaviour demonstrated
together through the actual overlay in k57; the ownership model supplies
neither.
