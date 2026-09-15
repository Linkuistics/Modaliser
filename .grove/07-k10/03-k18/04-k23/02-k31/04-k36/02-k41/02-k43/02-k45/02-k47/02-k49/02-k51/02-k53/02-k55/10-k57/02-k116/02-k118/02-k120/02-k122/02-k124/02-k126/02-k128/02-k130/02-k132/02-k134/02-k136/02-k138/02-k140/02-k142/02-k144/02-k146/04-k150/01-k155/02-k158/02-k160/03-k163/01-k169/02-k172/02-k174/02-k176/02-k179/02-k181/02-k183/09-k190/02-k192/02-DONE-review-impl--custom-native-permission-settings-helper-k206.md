# custom-native-permission-settings-helper-k206

**Reviews:** custom-native-permission-settings-helper-k204

## Goal
Adversarially inspect the executable Settings helper before the consumer builds
on its semantic actions and receipts. Allocate no guest.

## Context
Read the producer commit and docs/research/custom-permission-row-evidence/tools/
HELPER.md, helper-result.json and receipts-k204/. The k192 node preserves the
full contract, especially item 2 and the planned helper/consumer boundary.

## Done when
- Inspect controller/native transport composition, identity binding, selection
  and parent checks, prompt/picker branch handling, complete absence/new-row
  rediscovery, deadlines and one-mutation behavior. Challenge races between
  separate AX reads and actions and distinguish refusal from a wrong mutation.
- Check controls against actual transport behavior; the native transport is
  compiled, but its GUI branches have no native acceptance. The retained pane
  snapshot proves button exposure only; synthetic row/picker URLs, selections
  and prompt titles must not become assertions about real Settings.
- Inspect direct native prefix receipts on errors/unreturned calls, exclusive
  outputs, input hashing, build reproducibility and the conservative clock bridge.
  Verify that every claimed property has adequate evidence or an explicit limit.
- Produce findings, without edits. Any integration belongs before
  custom-native-permission-row-consumer-k205. Keep admission and native
  qualification false and preserve all original k192/ancestor obligations.

## Findings

Reviewed the producer commit 02f1336 by handle, read against the current tree
(no intervening commit). Anchors are repo paths under
`docs/research/custom-permission-row-evidence/tools/`, abbreviated to the
file, at the lines in that commit; `spec:` is
`docs/specs/native-permission-row-entry.md`. Inspection only: no control,
build or helper was run and no producer artifact was changed. Digests were
recomputed as evidence inspection, not as a re-run.

### Confirmed (no finding)

- Evidence integrity holds: all 18 digests in `helper-result.json`, the
  `inputs`/`receipts` maps in `receipts-k204/result.json`, and the retained
  arm64 `SettingsAX` binary match the current tree. `controls.json` lists the
  same 28 names as `result.json`. `nativeAdmission`/`nativeQualification` are
  false everywhere; no slot is reserved; nothing under `Sources/` changed.
- The line-384 control is consistent with the retained tree as re-read here:
  Add/Remove are `AXButton` with `AXPress`, immediate parents
  `[AXGroup, AXScrollArea]`, Remove disabled; the snapshot holds no row URL,
  no AXSelected field and no Modaliser row at all (no retained snapshot in
  `actions.jsonl` contains `Modaliser_Toggle` in a tree), so HELPER.md's
  stated limits on URL/selection/picker/focus exposure are accurate.
- The one-mutation rule is enforced per id and per run (`settings-helper.mjs:93`),
  AX handles die with each native request, installed identity is checked before
  and after every operation and again inside every native mutation, outputs are
  exclusive (`mkdirSync`, `wx` flags), and `spawnSync` without a timeout matches
  the stated doctrine that a deadline cannot complete an entered call.
- The clock bridge is conservative as claimed: the anchor is taken after reply
  transit (`helper.mjs:47`), so the controller clock lags native uptime and the
  absolute deadline is earlier in native time; `SettingsAX.swift:76` also
  refuses a deadline more than 15 s ahead of the native start.

### 1. Row selection requires AXEnabled, which the only retained row exposure reports false (high, valid)

`mutate()` refuses any target whose `enabled !== true`
(`settings-helper.mjs:94`), and the transport independently refuses
`"disabled target"` for every operation including `select`
(`SettingsAX.swift:154`; an absent AXEnabled also fails since `attr` drops
unsupported attributes). In the line-384 snapshot every one of the 37 `AXRow`
elements reports `enabled: false` (cells and the checkbox report true). The
fixture's rows are `enabled: true` (`helper-controls.mjs:4,6`), and the
retained-pane control inspects only buttons, so no control can see this. The
spec asks to "verify enabled state before pressing" (`spec:97`), i.e. for the
pressed control, and HELPER.md's exposure limits do not mention row AXEnabled.
Consequence: on the first guest the Remove cycle refuses at row selection,
before any mutation, for a controller-side precondition rather than an exposure
gap, and the feasibility slot is spent. Expected: the enabled precondition
applies to press targets; select requires only the settable/readback AXSelected
contract (or an explicitly bound row-enabled expectation from preflight); a
fixture control grounded in the retained row's `enabled: false`; HELPER.md
states the choice.

### 2. Every UI transition except checkbox value and row absence is read once, immediately after the action returns (high, valid)

Single immediate reads: confirmation and Later sheet appearance
(`prompt()`, `settings-helper.mjs:88`, via `sheet()` requiring exactly one
`AXSheet` now), picker appearance after Add (`:27-28`), selection readback
(`:108-110`), new-row rediscovery after Open (`:37-38`, one snapshot while
absence is polled for 15 s), and sheet dismissal before the absence poll
(`poll()` at `:120` rethrows anything but `row still present`, so a
still-dismissing sheet aborts as `unexpected prompt`). The charter and spec
allow "bounded read-only rediscovery" for every semantic step (`spec:331`), and
HELPER.md claims "read-only postcondition polling is bounded" as a general
property. The history helper's own comment records that Settings publishes
after a successful press returns (`history/PermissionStimulus.swift:97`); the
same holds for sheets and rows. The fixture applies every transition
synchronously inside `mutate` (`helper-controls.mjs:18-26`), so none of the 28
controls exercises a delayed transition. A delayed sheet or row therefore
refuses after Remove, Add or Open has already been pressed: a partial cycle
that consumes the arm and may not be retried. Expected: bounded read-only
polling around each expected transition, sized like the existing guards, and a
fixture that delays each transition by one read.

### 3. `add` with `later: true` is internally inconsistent and untested (high, valid)

`run('add')` calls `toggle(1, false)` (`settings-helper.mjs:39`), whose
postcondition loop uses `snapshot()` with sheets forbidden (`:132`, `:65`), so
an advisory that appears during the poll aborts with `unexpected prompt` after
the press; only afterwards is `prompt('Later')` invoked (`:41`), and it is
invoked even when the new row was already on and no toggle produced a sheet.
The remove path also presses Later after Remove (`:21`), a branch the spec
ties to the restart advisory following a checkbox press (`spec:130`). The
only Later control covers `off` (`helper-controls.mjs:74-81`). Expected: the
`later` binding names which mutation it follows per operation, and controls
cover add with and without an enabling press.

### 4. The preserved numeric guards no longer measure what they measured (medium, valid)

The history poll re-read one `AXValue` per iteration
(`history/PermissionStimulus.swift:90-100`). The new toggle poll (`:130-135`)
launches a process, re-walks every Settings window (up to 1,200 nodes, each
with nine attribute reads, an action list and a settability query) and writes
two stderr JSON lines per attribute (`SettingsAX.swift:19-27`) per iteration.
"Two seconds/100 reads" is now a handful of whole-tree snapshots, plausibly
fewer than the publication latency the old cap was sized for, and the add
cycle needs ten or more snapshots plus two executable hashes inside the 15 s
step. No timing evidence exists because no GUI branch ran. Expected: HELPER.md
states the cap is now counted in whole-tree snapshots; either a narrow `read`
operation re-reads only the target's value inside the poll, or snapshot
durations are journaled so k205's preflight can qualify the cap before the
feasibility slot.

### 5. Refusal versus entered mutation is not surfaced by the helper's own result (medium, valid)

`helper.mjs:42` throws the same message for a native exit 1 before
`native-enter` and after it; a native deadline refusal
(`SettingsAX.swift:76-78`, `:221`) also surfaces as `native operation failed`.
A non-zero `AXError` from `AXUIElementPerformAction` (`SettingsAX.swift:232`,
`settings-helper.mjs:99`) is treated as failure, but `cannotComplete`
(-25204) can return after the action was delivered, so error ≠ 0 does not
establish that no mutation occurred. HELPER.md says prefixes and return
records "must be distinguished" but the helper records no classification. The
k206 charter asks to distinguish refusal from a wrong mutation. Expected:
`helper.mjs` classifies each failed native call from its stderr prefix
(refused before enter / entered without return / returned with error) into the
journal and result, and HELPER.md states that an AX error on a returned action
is not proof the action was not applied.

### 6. Screen capture sits between mutations and its success is not evidence (medium, valid)

`io.capture` runs after Remove is pressed and before the confirmation press
(`prompt()`, `settings-helper.mjs:89`), so a capture failure aborts with the
sheet open. To my knowledge, on macOS 10.15 and later `screencapture` from a
process without Screen Recording still exits 0 and omits other apps' window
contents, so `status === 0` (`helper.mjs:53`) does not establish a usable
capture and nothing inspects the PNG. Expected: a capture failure after a
mutation does not end the sequence, or captures precede mutations only;
preflight verifies Screen Recording for the helper's responsible process;
k205 validates captures.

### 7. Native guard logic has no executable coverage and cannot get any as written (medium, valid)

The stale-target comparison (`SettingsAX.swift:146-153`), parent-chain walk
(`:166-179`), Remove selected-row check (`:182-202`), Add reappearance check
(`:203-209`) and Open picker check (`:210-220`) are pure functions over
`records` and `target`, but they live inside `run()` after live AX calls and
the only native branch exercised is `clock`. The JS side duplicates the
parent-relation contract with a different depth (`settings-helper.mjs:79`
checks two levels; Swift checks the whole chain). Expected: factor the guards
into a function over the JSON snapshot so `helper-controls.mjs` can run them
on the same fixtures and on the line-384 tree.

### 8. Rejecting controls use loose oracles and the mutant is not reproducible (medium, valid)

`/identity/`, `/row/`, `/parent/`, `/press/`, `/selection/`, `/prompt/`,
`/deadline/` and `/postcondition/` (`helper-controls.mjs:35-58`) each match
several distinct messages; `wrong path` and `wrong installed identity` share
`/identity/`, so the mutant receipt shows one failing while the other passes
for the same regex. k192 item 8 asks for exact reasons. `mutant-control.json`
records a digest and prose, not the diff; it is absent from `result.json`'s
receipts and from `--verify`. Expected: pin exact messages, retain the mutant
as a patch, include it in the receipt set.

### 9. Picker binding is stricter than the row binding and undocumented (low, valid)

`unique(flat([sheet]).filter(x => x.url === …))` (`settings-helper.mjs:29,31,34`)
counts every node in the sheet with that URL regardless of role; a row and a
child cell or text both exposing AXURL yields two and refuses, whereas the row
path filters by `rowRole`. `button()` requires `config.binding.parentRoles` to
equal the literal `["AXGroup","AXScrollArea"]` (`:79`), making the config
field decorative. Both refuse before a mutation. Expected: filter picker
candidates by selectable role; drop or honour the config field.

### 10. Checkbox value type is tightened relative to the history helper (low, valid)

`[0,1].includes(box.value)` (`settings-helper.mjs:71`) refuses a boolean
AXValue (a CFBoolean serialises as `true`/`false`), whereas the retained helper
used `NSNumber.intValue` (`history/PermissionStimulus.swift:57,92`) and the
retained snapshot shows only the agent's stringified `"1"`. A boolean refuses
before any mutation but spends the slot. Expected: normalise in the transport
or state the assumption.

### 11. Build and trust provenance are thinner than the receipts suggest (low, valid)

`build.json` pins neither `-target` nor `-sdk`; reproducibility of
`binarySHA256` across rebuilds is not demonstrated (one build), and `--verify`
checks the retained binary against its own recorded hash, not that a rebuild
reproduces it. The history helper recorded `AXIsProcessTrusted`; the new one
does not, so a -25211 at the first `AXWindows` read must be decoded from the
stderr prefix. HELPER.md's limits also omit the per-element strictness that
every element in every Settings window must answer
`AXUIElementCopyActionNames` with success and `AXUIElementIsAttributeSettable`
with success or unsupported (`SettingsAX.swift:106-116`); the agent snapshot
records no per-element error codes, so this cannot be grounded offline.
Expected: state these as limits; k205's freeze treats the binary, not the
source, as the frozen artifact unless reproducibility is shown.

## Decisions (running log)

- Findings 1, 2 and 3 concern preconditions and single-read transitions that
  would spend the feasibility slot on controller choices rather than exposure
  gaps, and 5 concerns the refusal/mutation distinction the charter names.
  They are actionable without a guest and before k205 builds on the helper;
  they earn an integration leaf. The first sibling entry after this review in
  its parent directory is the live `03-impl--…-k205`, so the integration is
  cut with `leaf-insert` on that entry, kind `integrate-review-impl`, carrying
  this review's handle and not its finding list.
- No native admission, qualification or k192/k190 closure follows from this
  review. k192 remains live through k205.
