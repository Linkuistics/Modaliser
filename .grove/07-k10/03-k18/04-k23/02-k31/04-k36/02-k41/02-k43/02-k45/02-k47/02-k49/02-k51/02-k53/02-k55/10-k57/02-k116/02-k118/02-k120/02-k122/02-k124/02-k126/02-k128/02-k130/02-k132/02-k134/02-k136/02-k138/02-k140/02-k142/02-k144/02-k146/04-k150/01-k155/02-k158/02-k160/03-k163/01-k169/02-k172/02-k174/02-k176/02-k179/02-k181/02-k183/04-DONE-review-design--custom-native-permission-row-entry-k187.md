# custom-native-permission-row-entry-k187

**Reviews:** custom-native-permission-row-entry-k186

## Goal

Independently challenge the bounded Accessibility row-replacement protocol
before its execution is planned. Determine whether the specified instruments,
admission rules and observations can discriminate the two operations and
establish the original native acceptance conditions without a false positive.

## Context

- docs/specs/native-permission-row-entry.md is the complete artifact to review;
  the producer's committed task records the approved design scope.
- docs/specs/vscode-native-editor-transaction.md remains the accepted native
  observation/recovery contract and links the new protocol.
- docs/research/custom-native-permission-entry-history.md and
  docs/research/custom-native-permission-entry-control.md establish the exhausted
  predecessor budgets, inconclusive history result and immutable evidence.
- docs/research/custom-native-permission-verdict-instrument.md and its retained
  evidence contain the repaired raw-read, worker, source and strict-oracle seams.
- custom-native-permission-row-execution-k188 is queued after this review to
  plan materialization and finite execution of the resulting protocol.

## Done when

1. Review the committed protocol against the producer's complete Done when and
   every inherited native condition. Anchor findings to exact source/spec
   evidence and distinguish contradictions, missing evidence and accepted
   experimental limits. Re-derive the assessment from the current artifact.
2. Challenge the prospective background Settings operations, prompt handling,
   continuous focus/process evidence, row-state observation coverage and
   feasibility go/no-go rule. A failed or short absence window must not become
   a completed negative; a restored row alone must not establish native access.
3. Check that phase-specific readiness and directed digest dependencies admit a
   real preflight and forbid premature measurement, self-reference, late freezes
   and unmatched setup. Follow partial attempts through the global guest caps,
   deadlines, real-return ownership and separate cleanup.
4. Inspect whether the proposed bounded denial-delivery witness can join the
   qualifying native observation to revocation of then-live authority without
   changing native decisions, lock ordering or the original strict witness.
   Distinguish prior false-trust/departure cancellation, diagnostic reproduction
   and actual repaired AXRole qualification. Check all acceptance-map rows and
   retained downstream owners, including input and painted-image evidence.
5. Publish actionable findings or a bounded clear assessment under the review
   discipline. If integration is needed, insert it before k188 so planning
   consumes the reconciled artifact. No native guest or measured arm runs here.

## Notes

Background row replacement remains unproved. This review may reject a proposed
instrument or identify a design gap; it must not silently relax the experiment
or native criterion. Preserve predecessor evidence and every original owner.
The allowance is one feasibility guest, two primary guests and at most one
conditional repaired guest across all future execution leaves, with no retries.

## Findings

Reviewed artifact: docs/specs/native-permission-row-entry.md as committed by
custom-native-permission-row-entry-k186 (jj change opwqwtpk, commit 5e131b8),
unchanged in the working tree at review time. Line anchors are into that file
unless another path is named. Inspection only: no guest, build, test or edit of
production, evidence or oracle files. Ordered by severity.

### F1 (high, design gap) — a second-window reproduction cannot qualify coupled revocation, and the protocol gives that case no rule

- Where: spec:36 hedges that "re-addition may be the relevant event";
  spec:243-251 forbids releasing the held closure/return during either window
  and grants later authority only through a fresh listing after restoration;
  spec:338-343 selects the conditional arm on which arm reproduced, not on
  which window; spec:353-356 requires the repaired arm to "revoke authority";
  spec:419-450 and the acceptance-map row at spec:494 require the qualifying
  denial to be the observed cause of revoking then-live authority, and reject
  earlier false-trust or departure cancellation as a substitute.
- Why it fails: in the row arm's first window the row is absent. Unless trust
  reads stale-true, the repaired worker's false-before read skips AX and still
  delivers loss (custom-permission-verdict-evidence/PermissionAccessWorker.swift:54-62);
  the recipient revokes ready/bindingWanted/pendingPeer and latches
  permissionDenied (custom-permission-verdict-evidence/FocusExperiment.swift:294-315).
  A later true/apiDisabled read in the second window then reaches
  permissionLost with no live authority, `changed == false`, no transition
  and no journal row. By the spec's own rule (445-448) that is a native
  reproduction that "cannot qualify coupled revocation". The sequence forbids
  creating fresh authority inside window 2, and acquisition itself needs AX
  reads the target state refuses. So a second-window-only reproduction sends
  the last guest slot into an arm whose acceptance-map row 5 is unreachable
  by construction, and the spec neither says so nor routes it to a decision.
- The primary expectation is grounded: k171's contradictory diagnostic came
  about 164 s after the Settings *off* action with Settings still off
  (docs/research/custom-native-permission-entry-sequence.md:43-44;
  docs/research/custom-native-permission-observations.md:69-76). The hedge is
  exactly the case that needs a rule.
- Recommendation, either: (a) add an outcome row "row reproduces in the second
  window only" whose consequence is a human decision *before* the conditional
  slot is spent, stating that coupled revocation is unqualifiable under this
  sequence; or (b) specify a second-window conditional variant that requests a
  fresh explicit listing inside window 2 so live pending authority exists for
  the qualifying worker observation to revoke (prepare transfers pending
  intent to bindingWanted under admission arbitration,
  FocusExperiment.swift:200-237), with the checker rejecting the competing
  loss from the source's own read (`source-read-apiDisabled`,
  custom-permission-verdict-evidence/BindingObservation.swift:44) as a
  different cause.

### F2 (medium, design choice not stated as one) — the conditional gate is over-coupled to comparison completeness and to final-case reproduction

- Where: spec:331-335 (only the final case counts; prelude observations are
  reported separately), spec:338-341 ("Only after both primary arms finish
  valid, matched setup/entry/windows and their evidence checks pass"),
  spec:351 (any partial or incomplete evidence keeps the gate closed).
- The inherited condition is narrower: k185 Done when 4 opens the conditional
  arm "only if a frozen rejected arm actually observes true/true/apiDisabled";
  k186 Done when 4 let this design define "optional repaired-entry
  conditions", so the extra coupling is k186's choice.
- Cost: (i) a valid reproducing row arm plus a checkbox arm that lost one
  sampling tick beyond five seconds closes the gate and forces a human round
  trip, although the reproducing stimulus and recipe are frozen and
  replayable; (ii) a true/apiDisabled observation during a prelude checkbox
  cycle (spec:230-242), replayable from the same frozen recipe, opens nothing.
- Recommendation: open the gate on any complete, frozen, stimulus-bound
  reproduction in a valid arm, prelude or final, replaying that arm's recipe
  through the reproducing stimulus; report the checkbox-versus-row comparison
  separately as complete or inconclusive. If the coupling is deliberate, say
  so and why.

### F3 (medium, missing go condition) — preflight does not validate sampling coverage under the measured arm's serialized command load

- Where: spec:138-153 (go conditions name only "raw witness export ... without
  gaps"); spec:280-283 (witness export due every second, Settings-state
  observation due every second, diagnostic every five seconds, all serialized
  on one command channel with no concurrent writers); spec:298 (a gap over
  five seconds makes a window incomplete); spec:317-318 (a partial dwell
  consumes the arm, no retry).
- Evidence: the Settings tree walk is cheap. Retained helper runs walk 154
  nodes of the Accessibility window in 1–23 ms
  (docs/research/custom-permission-acceptance-evidence/final-cohort.json and
  siblings, `nodes`, `started`, `ended`). The channel is not: k184 measured
  1.0–2.5 s per completed sample for diagnostic + keyboard + snapshot at a
  five-second cadence (docs/research/custom-native-permission-entry-control.md:73-77).
  A one-hertz witness export can saturate the channel; the spec forbids
  overlap and catch-up bursts (304-311), so late ticks become gaps, and one
  gap consumes one of two primary slots.
- Recommendation: add a go condition that during both 15-second feasibility
  windows every stream sustains its declared cadence with recorded
  per-command cost and a maximum completed-observation gap under five
  seconds; or derive the primary cadence from the measured preflight cost
  instead of fixing one hertz.

### F4 (low–medium, missing evidence citation) — the nearest retained evidence for Remove/Add is not cited, and the exposed controls are partly already known

- Where: spec:75-78 ("This supports the checkbox mechanism only"),
  spec:103-105 (control roles, identifiers and parent relationships "unknown
  until observed").
- Evidence: the k171 and k185 setups performed actual removal and re-addition
  of the Accessibility row (docs/research/custom-native-permission-observations.md:165-166;
  docs/research/custom-permission-entry-history-evidence/comparison.json,
  procedure step 21) with foreground coordinate clicks
  (custom-permission-entry-history-evidence/procedure/ui.mjs:5-10, TestAnyware
  `input mouse-down`/`mouse-up`). The procedure arm retains five TestAnyware
  AX snapshots of the Accessibility window
  (`agent snapshot --window Accessibility --depth 12`, procedure/actions.jsonl
  line 384 among others) in which the pane exposes two `button` elements
  labelled "Add" and "Remove" with `AXPress` and no identifier.
- Recommendation: cite these as the nearest evidence, stating what they
  establish (the Remove/Add/picker flow completes on Tahoe with Settings
  foreground; Add and Remove are pressable buttons without identifiers, so
  binding is by label and parent relationship) and what they do not
  (background execution, unchanged Code focus, the picker's AX exposure, the
  removal confirmation sheet).

### F5 (low, unreconciled bound) — the launch cap is not derived from the retained recipe

- Where: spec:189-192 ("at most three Modaliser process starts per guest,
  counting automatic starts").
- Evidence: the retained recipe's final setup alone implies two starts after
  the first launch (Screen Recording Quit & Reopen, explicit stop/relaunch;
  comparison.json step 21), the initial killall/launch attempt adds one
  (step 17), and k185 could not count automatic onboarding launches
  (docs/research/custom-native-permission-entry-history.md:112-117).
- Recommendation: derive the cap from the recipe the execution plan
  materializes, or state its rationale, so a first preflight fails on the row
  operation if it fails and not on a cap the retained recipe already meets.

### F6 (low–medium, terminology) — the protocol's load-bearing vocabulary is absent from CONTEXT.md

- Where: CONTEXT.md carries only "Native editor handoff" and "Marker" for this
  domain. The spec depends throughout on native source, readiness
  publication, held read/return/publication gates, occupied worker, loss
  revision, canonical tap-ordered cleanup, origin, protected interval,
  absence/off/on observation window, witness ring and denial-delivery record.
- SPEC-FORMAT requires CONTEXT.md's vocabulary; CONTEXT-FORMAT records a term
  when it resolves. These terms have hardened across k155–k186.
- Recommendation: add glossary entries at integration, including the
  distinctions the spec already polices as *Avoid* forms (absence window is
  not a denied window; queued reservation is not native entry; a final
  Settings value is not recovered access).

### F7 (low, ambiguity) — "match" and "prompt difference" pull in two directions

- Where: spec:46 (elapsed times and prompt differences are "retained
  treatment details") versus spec:115-116 (any other prompt ends the attempt)
  and spec:193-194 (unmatched branches make the comparison inconclusive).
- Recommendation: state that matching is each arm against its own operation's
  preflight branch (checkbox arm to the preflight checkbox cycle, row arm to
  the preflight row cycle); list the declared treatment prompts (removal
  confirmation, file picker, one postponed restart advisory); and say that
  cross-arm prompt differences inherent to the two operations are not
  mismatches.

### F8 (low, spec-set hygiene) — plan the artifact's disposition after execution

- SPEC-FORMAT's membership test puts slot budgets, phase receipts and setup
  caps (spec:269-283, 220-223) in briefs; placement in docs/specs was mandated
  by k186 Done when 1, so this is not a defect of the design. The acceptance
  map (spec:483-513) also duplicates the transaction spec's acceptance section
  (docs/specs/vscode-native-editor-transaction.md:746-774), as k186 Done when 6
  required; two statements can drift.
- Recommendation for k188: plan where results land (docs/research) and what
  the spec reduces to afterwards (the durable observation/acceptance contract,
  citing rather than restating the transaction spec), so docs/specs stays
  current-state.

### What holds (bounded clear assessment)

- Hypothesis, control, four outcome classes and the inconclusive/infeasible
  class are stated (spec:5-9, 345-351); row replacement is framed as a
  discriminator, not an OS mechanism.
- Absence is kept distinct from denial (spec:36-40); only a completed full
  window supports a bounded negative (317-318); a restored row is reported
  separately from actual access (322, 500-501).
- Startup admission is directed and non-circular: two typed receipts
  (206-213), driver dependency on the right one (215-218), no manifest or
  receipt contains its own digest and preflight output is hashed as an input
  to measured admission (388-395), a freeze finishing after driver start is
  forbidden (203-204, 222-223), unmatched setup is preserved (192-194).
- No deadline releases an entered call or frees an occupied worker (309-311,
  324-326).
- The proposed denial-delivery record fits the retained seams: the worker
  releases its lock before delivering loss while keeping the slot
  (PermissionAccessWorker.swift:60-70), the route drops its lock before
  dispatch (PermissionLossRoute.swift:26-35), the recipient arbitrates under a
  recursive admission lock and its state lock (FocusExperiment.swift:134,
  239-243, 294-315). Carrying the cause between calls adds no lock, and the
  `changed == false` path is the rejecting case the spec asks for. The
  permissionWitness schema and strict oracle are left unchanged (437-439).
  Diagnostic AXFocusedWindow and repaired AXRole stay distinct (331-336,
  353-359, 411-417).
- All eight inherited acceptance rows are present with a future-evidence
  column (488-498); k177, k170, k156, k151 and k25 ownership is retained
  (506-513).
- All ten relative links resolve (checked with a deliberately wrong path as
  the failing control). The reference hashes match the retained receipts
  (docs/research/custom-native-permission-entry-history.md:36-37).
- ADR set: no decision in the protocol meets the hard-to-reverse, surprising,
  real-trade-off test; the two cited ADRs remain current; the set is minimal.
- Seams: four instruments (row-helper extension, guest-local lifecycle
  monitor, denial-delivery stream, offline checker), each at an existing or
  deliberately independent boundary; the count is justified by the go rule
  and by the earlier reviewer's coupled-revocation finding.

## Decisions (running log)

- Bootstrapped from the mandate: the handle resolved to this live leaf. Read
  the glossary, the two ADRs the spec cites, the full 42-brief chain, the
  producer's committed task and diff, the linked transaction spec, the three
  research reports named in Context, and the retained source and evidence the
  spec leans on. The review spends no in-session reviewer.
- Verification method: link resolution with a failing control; direct reads
  of the retained worker, route and arbitration source; the retained helper
  and its recorded runs; the k185 setup journal and pane snapshots; the k171
  timing report. No guest, build or test ran. Findings above are re-derived
  from the current artifact, not from the producer's own log.
- Findings are actionable (F1–F3 change what the execution plan would
  materialize), so an integrate-review-design leaf was cut with
  `grove-llm leaf-insert` at the first live sibling after this review
  (custom-native-permission-row-execution-k188), as
  custom-native-permission-row-entry-k189; k188 moved from position 05 to 06.
  Its body carries this review's handle, not the finding list.
- The native criterion, the guest allowance and the human's scope choice are
  untouched; nothing here relaxes the experiment.
