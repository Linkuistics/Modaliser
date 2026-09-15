# custom-native-permission-row-execution-k198

**Reviews:** custom-native-permission-row-execution-k188


## Goal
Challenge the committed row-experiment execution tree before instruments or
guests are built. Verify complete reviewed-protocol coverage, independently
useful increments, enforceable admission and a globally finite budget.


## Context
- Read the k188 commit, the k183 Row execution charter, k190/k194 briefs and
  leaves k191/k192/k193/k195/k196/k197. The reconciled contract is
  docs/specs/native-permission-row-entry.md; k189 owns the review dispositions.
- The exact lifecycle/bootstrap source and retained history setup distinguish
  the proposed capped recipe from previously uncontrolled automatic launches.
- This review is ahead of the k190 sibling node, so any integration belongs
  immediately before that node. It reviews planning, not native results.

## Done when
1. Re-derive whether startup branches fit three Modaliser starts and one Code
   start without assuming away onboarding, helper readiness or automatic starts.
   Distinguish a source-grounded recipe from demonstrated native feasibility.
2. Try to bypass reservation, typed readiness, immutable freezes, preflight
   cadence, matched primary setup or the first-window conditional gate. Check
   failure/refusal routes preserve the final report without allocating extra
   guests, silently discarding evidence or relaxing native acceptance.
3. Verify that the causal witness and its checker land together with exact-method
   controls, unchanged authority/lock ordering/strict oracle and a pre-allocation
   stop. Check the full acceptance-map ownership, cleanup/actual-return boundary,
   final protocol retirement and k177/k170/outer handoffs.
4. Publish anchored actionable findings or a bounded clear assessment. No source
   edits, build, guest or in-session reviewer. Cut an integrate-review-planning
   step only for actionable findings, at the next live sibling entry.

## Notes
Do not reopen the human's native criterion or approved row-operation scope.
The global allowance remains one feasibility, two primary and at most one
conditional slot. No runtime leaf exists yet for the conditional branch.

## Findings

Reviewed artifact: the planned subtree committed by
custom-native-permission-row-execution-k188 (jj commit 87d3af9): the k183
brief's Row execution charter, node briefs k190/k194 and leaves k191, k192,
k193, k195, k196, k197. That commit touches only .grove/ (11 files, no source,
spec, evidence or oracle change). Line anchors are into those task files, into
docs/specs/native-permission-row-entry.md (spec) and into Sources/Modaliser
unless another path is named. Inspection only: no guest, build, test, edit of
production/evidence/oracle files, or in-session reviewer. Ordered by severity.

### F1 (medium, missing admission rule) — a re-run of an interrupted runtime leaf can reserve the same slot twice

- Where: k183 brief:209-215 (reservation is an immutable receipt created when
  guest preparation starts; an interrupted preparation spends the slot; "no
  retry follows under a new name or child key"); k193:13-16 (create the sole
  feasibility reservation before preparation); k196:14-20 (same prerequisites
  as k195, then reserve the one row slot); k195:13-15 (the only leaf that
  names "no prior checkbox reservation" as a prerequisite).
- Why it fails: grove's loop is stateless and restart ≡ continuation
  (grove `references/driver.md`): a session that dies after writing the
  reservation receipt but before retire-and-commit leaves its leaf **live**,
  and the driver re-selects the *same* leaf under the *same* key. That path
  is neither "a new name" nor "a child key", so the charter's no-retry rule
  does not reach it, and k193 and k196 give the re-run session no instruction
  to look for its own slot's existing receipt before reserving again. The
  charter's "the recorder checks all fixed slot receipts across phases" is an
  offline check after the fact; nothing stops the second guest. The
  interrupted guest is also orphaned: the receipt is created "before further
  setup", so it may predate the clone and carry no guest identity, and k193:36
  / k195 item 4 / k196 item 4 say "stop this guest" only for the guest the
  session itself prepared.
- Recommendation: state one re-entry rule in the charter and copy it into
  k193 and k196 (k195 already has half of it): on entry, an existing
  reservation receipt for this leaf's slot is a closed gate — write the
  immutable admission-refused result citing that receipt, stop any guest the
  receipt or the TestAnyware inventory attributes to it, allocate nothing, and
  retire; and require the reservation receipt to be amended-by-successor (a
  second immutable file, never a rewrite) with the guest identity the moment
  the clone returns it. This keeps the four-guest bound true under crashes,
  which is the property the charter claims.

### F2 (medium, undeclared startup branch) — the onboarding relaunch the recipe depends on is a best-effort `open -a` after a 0.3 s sleep, and a missed relaunch is not in the branch table

- Where: k183 brief:242-247 (step 3: "await that process's exit and automatic
  relaunch"), :262-267 (the four-row branch table), :272-274 ("a missing
  completion ... or need for a repair restart fails that slot"); k192:38-42
  (item 5 materializes that table and simulates launch accounting).
- Source: `PermissionOnboardingWindow.refreshStatuses`
  (Sources/Modaliser/PermissionOnboardingWindow.swift:159-172) calls
  `onAllGranted` 0.6 s after the last grant; that is
  `LifecycleLibrary.performRelaunch`
  (Sources/Modaliser/LifecycleLibrary.swift:202-222), which spawns
  `/bin/sh -c "sleep 0.3 && open -a <bundle>"` and then calls
  `NSApp.terminate`. `open -a` without `-n` reuses a running instance; if
  the terminating process is still registered with LaunchServices 0.3 s
  later, the command reopens a dying process and no new start occurs. The
  four rows of the table are otherwise correctly derived: the pollable gate
  runs before Screen Recording (LifecycleLibrary.swift:160-190), Screen
  Recording is fire-and-forget through `CGRequestScreenCaptureAccess`
  (RequiredPermission.swift:54-62) with the OS Quit & Reopen unwound by
  `applicationShouldTerminate` (ModaliserAppDelegate.swift:95-100), and the
  bootstrap files (LifecycleLibrary, PermissionOnboardingWindow,
  RequiredPermission, ModaliserAppDelegate, main.swift, Scheme/root.scm) hash
  identically in the current tree and in both retained candidate-build
  receipts (custom-permission-authority-evidence and
  custom-permission-verdict-evidence, `before` maps). This is a source-visible
  race, not an observed failure; the k185 report (custom-native-permission-entry-history.md:112-117)
  could not count automatic launches either way.
- Why it matters: the missed-relaunch outcome is a fifth branch the table does
  not carry. Under the charter's runtime rule it spends the *only* feasibility
  slot on a setup race unrelated to the row question, and "No leaf repairs
  setup by resetting a reservation" leaves no route back except a human scope
  decision. One explicit re-launch after a monitor-proved exit would still fit
  the cap in every row (Both: explicit → [no start] → explicit → Quit & Reopen
  = 3), but admitting it in one guest and not another is a common-setup
  difference (brief:275) that makes the comparison inconclusive, so the
  decision has to be made before allocation, not by the session that hits it.
- Recommendation: k192 item 5 must enumerate the missed-relaunch branch
  explicitly, with the monitor evidence that identifies it (old PID exited,
  no new Modaliser start within a declared wait) and a declared consequence
  chosen now: either an admitted explicit re-launch counted against the cap
  and permitted identically in every guest, or a slot failure. The same
  enumeration should name Code's own possible automatic restarts (the retained
  fixture settings.json pins `window.restoreWindows` and workspace trust but
  not `update.mode`).

### F3 (low–medium, unverified match for the conditional guest) — only one candidate's bootstrap is checked against the recipe

- Where: k192:38-40 ("Verify it against the copied candidate's
  lifecycle/bootstrap source", singular); k183 brief:229-230 (each primary
  and repaired setup must match the feasibility sequence and launch branch);
  brief:315-320 (the conditional body carries "the same frozen common
  setup"); k191:39-42 (the separate instrumented repaired build with
  replacement maps).
- Why it fails: feasibility and both primary arms run rejected bytes, so
  k192's check is of the rejected candidate. The conditional guest runs the
  k191-built instrumented repaired candidate, whose bootstrap is never
  compared with the recipe by any leaf before its slot is reserved. Today the
  two retained candidates' bootstrap files hash identically (see F2), so the
  check is cheap and its positive control is trivial, but k191 is the leaf
  that changes source files and k192's replacement-map check does not say
  the bootstrap set must be untouched.
- Recommendation: k192 item 5 verifies the branch table against *both*
  retained candidate receipts and requires k191's replacement map to leave
  the named bootstrap files unchanged; the conditional handoff bullets bind
  that check as a prerequisite of the repaired guest's reservation.

### F4 (low, accepted limit not stated where it binds) — feasibility cadence evidence does not cover the repaired candidate's second stream

- Where: spec:182-190 and :199-204 (the cadence go condition covers "that
  observed load only"); k191:23-27 (a separate 512-row diagnostic stream
  exported with each snapshot in the repaired candidate only); k183
  brief:315-320 (the conditional body carries "the same readiness
  dependencies").
- Why it matters: the rejected candidate exports one ring; the repaired arm
  exports two with every witness snapshot on the same serialized channel.
  The successful preflight the measurement receipt binds was measured under
  the lighter load. This is consistent with the spec's stated limit, but the
  charter's conditional bullets do not carry it, and a cadence failure there
  consumes the last slot.
- Recommendation: add one sentence to the conditional handoff bullets: the
  preflight cadence evidence covers the rejected load only; the repaired
  arm's own window coverage rules govern and a cadence failure there consumes
  the conditional slot without a second attempt.

### F5 (low, session fit) — k192 is several programs in one leaf, and a vertical boundary exists that respects the k190 rule

- Where: k192:13-63 (nine Done when items: a Swift Settings helper with
  row-selection/Remove/confirmation/Add/picker/enable semantics; an
  independent lifecycle monitor; driver, recorder, manifest/readiness
  writers; the setup-recipe verification with launch simulation; two
  readiness formats; the serialized schedule; a checker with roughly
  twenty-five rejecting controls; controls-result.json); k190 brief:23-24
  ("no schema-only or unconsumed helper leaf is cut").
- Why it matters: "one task is one session" is a planning axis, and a leaf
  that runs long decomposes at run time with less context than the planner
  had. The Settings row helper plus its own offline controls (bindings
  checked against the retained pane snapshot, actions.jsonl line 384) is a
  vertical slice: verifiable on its own, consumed by the harness, and neither
  schema-only nor unconsumed.
- Recommendation: either cut that helper leaf ahead of k192 under k190, or
  record in k192's body that the session is expected to decompose at that
  boundary if it proves too big, so the split is planned rather than
  improvised.

### What holds (bounded clear assessment)

- Coverage of the reconciled protocol is complete: every k189 disposition
  has an owner (F1/F2 gate rules in k196 items 6-7 and the charter's
  outcome table; F3 cadence in k193 item 4 and spec:182-190; F4/F7 prompt
  branches in k192 item 2 and k193 item 6; F5 launch cap in k192 item 5 and
  the branch table; F6 glossary already in CONTEXT.md; F8 retirement in k197
  item 4). The only inbound live-document link to the spec is
  docs/specs/vscode-native-editor-transaction.md:399; the history report
  names k186 by handle without a link.
- The allowance is globally finite: at most four guests (one feasibility,
  two primary, at most one conditional), each with a 20-minute setup, a
  600/900/900/1,200-second active bound and a separate 120-second cleanup,
  no retries, and every refusal route (k191 limit → k192 non-admission → k193
  no-allocation → k195/k196 refusal → k197) reaches the final report without
  a guest and without a measured-negative claim. Subject to F1 under crashes.
- Admission is typed and directed: preflight and measurement receipts are
  distinct formats (k192 item 6), a preflight receipt admits no primary arm
  (k194 brief), measurement admission binds the frozen successful preflight
  and matching setup/helper/semantic branch, freezes must complete before
  driver start, and no manifest is self-referential.
- The first-window conditional gate is applied exactly as the spec's outcome
  table states (k196 item 6 and item 7; prelude-only, second-window-only,
  incomplete partner and cadence/prompt mismatch keep the slot unreserved
  and route to a human decision through k197).
- The causal witness lands with its rejecting schedules and controls in one
  leaf (k191 items 4-5), the checker consumes it (k192 item 8), authority,
  lock ordering, the permissionWitness schema and the strict oracle are
  named unchanged (k191 items 2-3, 5), and the join limit stops native work
  before allocation (k191 stop consequence, k192 stop consequence).
- Every acceptance-map row is owned (k197 item 3; input and painted-image
  rows in the charter's conditional bullets), cleanup is sealed separately
  from measurement with actual-return ownership (k193 item 5, k195 item 4,
  k196 item 4, charter deadline rule), and k177/k170/k156/k151/k25 handoffs
  are carried by k197 item 5 with the ancestor-criteria check before any
  closure.
- No source path re-registers Accessibility after boot: `registerWithTCC`
  is called only from `ensurePermissionsFunction`
  (LifecycleLibrary.swift:165 and :186; grep with a mutated pattern as the
  failing control), and no LaunchAgent/SMAppService exists, so "automatic row
  reappearance" and crash auto-restart have no source origin in the candidate.
- Tree state is valid: `grove-llm pick` returns this leaf, the 43-entry brief
  chain resolves, and k198 sits at position 07 ahead of the first live
  execution node (custom-native-permission-row-instruments-k190), so integration belongs at that node.
- The runtime leaves k193/k195/k196/k197 carry the `design` kind while
  executing guests or publishing reports; this follows the k184/k185
  precedent and no installed kind fits better, so it is recorded here as a
  convention, not a finding.

## Decisions (running log)

- Bootstrapped from the mandate: the handle resolved to this live leaf. Read
  the glossary terms for this domain, the 43-entry brief chain, the k188
  commit and every task file it created, the k187 findings and k189
  dispositions, the reconciled spec, the transaction spec's link paragraph,
  the k185 history report's launch-count limitation and retained recipe, and
  the lifecycle/onboarding/permission source the charter's branch table
  cites. No in-session reviewer, guest, build or test.
- Verification method: direct source reads; SHA-256 comparison of the six
  bootstrap files against both retained candidate-build receipts (all
  identical); a call-site grep for TCC registration with a mutated-pattern
  failing control; jj diff of the k188 commit (only .grove/ changed);
  `grove-llm pick` and `brief-chain` as tree-validity diagnostics.
- F1–F5 are actionable (they change leaf bodies and the charter), so an
  integrate-review-planning leaf is cut with `grove-llm leaf-insert` at the
  first live sibling entry after this review, the k190 instruments node, as
  custom-native-permission-row-execution; its body carries this review's
  handle, not the finding list. The human's native criterion, the global
  allowance and the approved row-operation scope are untouched.
