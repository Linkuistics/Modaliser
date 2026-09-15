# custom-native-permission-helper-guards-k210

**Reviews:** custom-native-permission-helper-guards-k208

## Goal
Review the extracted native mutation-guard instrument before the complete
row harness consumes its claims.

## Context
Read the producer commit and tools/NATIVE-GUARDS.md. Revalidate the retained
native-guards-k208 root with check-native-guards.mjs --verify. The source helper
remains frozen under k207. No guest, AX operation or production app may run.

## Done when
Inspect whether the extracted Swift expressions are the actual helper guards,
the observation substitutions preserve the tested semantics, and the shared
positive/rejecting fixtures and ten weakened variants discriminate the claimed
properties. Check complete supplied-parent-chain vs complete-chain construction,
Remove association/selection, Add reappearance and picker selection boundaries.
Inspect inventories, receipt replay, expected failure reasons, source/fixture
mutation sensitivity and whether any claim exceeds the executable evidence.

The original native discovery/permissions/cadence and full k192 composition
remain with k209; distinguish a defect in this bounded control artifact from
work it explicitly does not establish. Report actionable findings without fixes.

## Findings

Reviewed producer commit 20e5926 by handle against the current tree (no
intervening commit; the working copy was empty). Anchors are repo paths under
`docs/research/custom-permission-row-evidence/tools/`, abbreviated to the file,
at the lines in that commit; `SettingsAX.swift` is the frozen k207 helper and
`settings-helper.mjs` the k207 controller. As this leaf's Context directed,
`check-native-guards.mjs --verify native-guards-k208` was run once from the
repository root: it compiles nothing and writes nothing, re-hashes the input
inventory and replays the twelve retained executables, and it passed
(`revalidated: true`, 44 cases, 10 mutations). No other command, build,
control or guest was run and no producer artifact was changed. Graph lookup
holds no symbols for this evidence scope; every file below was read directly.

### Confirmed (no finding)

- The extracted text is the actual helper: `guards.swift:14-92` is
  `SettingsAX.swift:148-226` byte for byte, and the press and select
  preconditions are `:231-232` and `:240-242`. `--verify` regenerates the
  scaffold from the current helper and compares (`check-native-guards.mjs:130`),
  and the k207 file digests are checked first (`:114`), so a helper edit fails
  both ways.
- The observation substitutions leave the guard text untouched: `records`,
  `handles`, `operation` and `bundleIdentity()` are re-declared at the boundary
  (`check-native-guards.mjs:44-49`) with the same names and types the region
  reads (`SettingsAX.swift:85-86,144,32`). The real `bundleIdentity()` returns
  four strings (`:56-58`), matching the fixture identity.
- All 44 expected reasons are exact and every reachable refusal in the region
  has at least one rejecting case; the baseline replay matches
  (`guards-run.json`). Each of the ten mutants edits a real predicate of the
  extracted text (diffs are one line each); all twelve builds exited 0, two
  with unused-variable warnings only. The generated executable imports only
  Foundation.
- The guard semantics compose with the one retained real pane
  (`custom-permission-entry-history-evidence/procedure/actions.jsonl:384`): the
  Add/Remove buttons' immediate `AXGroup` contains `AXScrollArea > AXOutline >
  AXRow > AXCell > AXCheckBox`, so the `hasPrefix(group + ".")` and
  `hasPrefix(row.key + ".")` predicates (`SettingsAX.swift:194,204`) reach the
  real row and checkbox although the fixture nests them one level deep. The
  controller supplies the complete ancestor chain, immediate parent first
  (`settings-helper.mjs:55`), so in composition the Swift loop walks every
  ancestor.
- `nativeAdmission`/`nativeQualification` are false and no slot is reserved in
  `result.json` and both revalidation receipts; nothing under `Sources/`
  changed; the output inventory is complete and exclusive (`wx`, `mkdirSync`).
  The task log's agreement with a separate `/tmp` preliminary run is not
  retained evidence; the retained replay is, and it passes.

### 1. Revalidation silently depends on 2,313 files outside version control (medium, valid)

`result.inputs` has 2,820 entries: 2,308 under the gitignored
`.build/checkouts`, `.build/workspace-state.json`, and three candidate binaries
under `/tmp` (`/tmp/modaliser-k169-candidate/Modaliser`,
`…-k178-candidate/…`, `…-k201-candidate-9wkVU9/…`), inherited wholesale from
`instrument-result.json.files` and `.binary` (`check-native-guards.mjs:19-21`).
`--verify` asserts `deepEqual(result.inputs, inventory())` (`:120`), so a fresh
checkout, a `.build` wipe or `swift package update`, or the periodic `/tmp`
cleanup fails the retained root with `NATIVE_GUARD_CHECK_FAILED` whose
`error` is Node's diff of two 2,820-key objects, not a path. NATIVE-GUARDS.md
names the compiler/SDK inventory as a k209 limit and says hashes assume an
authentic root, but its "Substitute that directory … to revalidate it" recipe
states no precondition. k203 already carries this fragility; k208 duplicates it
rather than binding k203 by its result digest or by re-running
`verify-instrument.mjs` at verify time as it does at build time (`:152`).
Expected: state the precondition (intact `.build/checkouts` and the three `/tmp`
binaries on the original host), or bind the causal handoff through its own
verifier, and on mismatch report the set difference of paths before the
deepEqual. Note for the integrator: `NATIVE-GUARDS.md` and
`check-native-guards.mjs` are themselves inputs (`:14`), so any edit to either
invalidates `native-guards-k208/` and requires a fresh root, with the document
edited to name that root before the run.

### 2. "Shared fixtures" are shared between baseline and mutants only, never with the controller layer (medium, valid)

k206 finding 7 asked for the native guards to run on the same fixtures the
controller runs and on the line-384 tree; k207 deferred exactly that, and the
k208 Done-when inherited the word "shared". The delivered corpus
(`native-guard-fixtures.mjs`) is a hand-built flat record set with dotted keys
and a hand-written `target.parents`; nothing derives a request from the
controller's own `walk` output (`settings-helper.mjs:55`, which is what k209
will actually send), and the retained real tree is not fed through the guards.
So the layer agreement the guards depend on (key format, `parents` order,
field names such as `label`/`url`/`selectable`) is asserted by construction on
both sides and tested by neither. The controller fixture (`helper-controls.mjs:5-9`)
and the native fixture also disagree in shape (named keys with nested children
vs dotted flat keys), so a divergence would not be caught by either corpus.
Expected: generate at least one baseline request by running the controller's
walk over its own fixture tree (and, where the fields exist, over a mapped
line-384 tree for an Add-absence positive) and assert the same reasons through
the extracted guards; or state in NATIVE-GUARDS.md that cross-layer shape
agreement is untested and belongs to k209's composed controls.

### 3. The supplied-chain boundary is prose, not a pinned fixture (low, valid)

`SettingsAX.swift:171-184` verifies each supplied parent but never requires the
walk to reach a root, and `records[ancestor]?["role"] as? String ==
parent["role"]` (`:179`) is true when both sides are absent. NATIVE-GUARDS.md
states the first property in its limits; no fixture demonstrates either as an
*accepted* case. `Remove no group` (`native-guard-fixtures.mjs:68`) reaches
the chain guard with `[]` but is refused later for another reason, and
`missing parents` (`:64`) tests absence of the key, not a short chain. A
truncated chain (`parents: [{key:'0.0.0', role:'AXGroup'}]` for Remove, or
`[]` for Add) and an ancestor whose `role` is deleted on both sides would pass
today, and if the helper ever tightened either, only the prose would be stale.
Expected: pin both acceptances as positive cases so k209 knows the exact
boundary it must supply for and a change is detected; add the absent-role
equality to the limits paragraph and point to `settings-helper.mjs:55` as
where full-chain construction lives and to k207's `wrong parent` and
`observed parent binding is honored` controls as its coverage.

### 4. Mutant granularity is block-level for Add and Open and absent for four guards (low, valid)

`add-reappearance` and `picker` replace the whole `if` with `if false`
(`check-native-guards.mjs:81-82`), so the Open block's five conjuncts and
`Open outside picker` are proved present as a block, not individually
discriminated; there is no mutant for the duplicate-checkbox guard (`:168-170`),
the press-only `disabled target` (`:159`), the `parent["key"] == ancestor`
clause, or the chain-length guard (`:174-175`). Baseline rejections cover each
of those, and the document's wording ("sensitivity to those guard removals")
is accurate, but "ten weakened variants" should not be cited downstream as
per-predicate coverage. Expected: one sentence in NATIVE-GUARDS.md naming
which predicates have no mutant, or conjunct-level mutants for the Open block.

### 5. `Remove multiple selected rows` uses a shape Settings cannot produce (low, valid)

The case nests a second selected row *inside* the first
(`native-guard-fixtures.mjs:70-73`), which makes the weakened
`remove-selection` mutant's arbitrary `selected.first` pick deterministic
(both candidates carry the URL and a descendant checkbox). The real duplicate,
two sibling rows under the group, is absent from the baseline. The baseline
refuses it at `selected.count == 1` regardless of iteration order, so a sibling
case is safe to add. Expected: add the sibling-row rejecting case; keep the
nested one for the mutant and say why it is shaped that way.

### 6. "Closes the prerequisite" overstates against the frozen HELPER.md bullet (low, valid)

NATIVE-GUARDS.md opens with "This closes the extracted-guard control
prerequisite identified in k206/k207", while HELPER.md's first k206 bullet
("Extract the pure native stale-target, **complete parent-chain**, … guards and
execute shared positive and rejecting fixtures") still reads as open and cannot
be edited without re-rooting k207 (it is a `helper-result.json` input). k208
establishes supplied-chain checking and per-variant fixtures, and itself
retains complete-chain construction and cross-layer sharing with k209
(findings 2 and 3). Expected: say the HELPER.md bullet stays textually as
written because it is a frozen input, and name precisely which part of it
this root closes and which part k209 still owns.

## Decisions (running log)

- Findings 1–3 are actionable without a guest and before k209 consumes this
  root as its native-guard evidence: an undocumented revalidation precondition,
  an untested cross-layer shape agreement, and an unpinned chain boundary each
  change what k209 may rely on. They earn an integration leaf. The first
  sibling entry after this review in its parent directory is the live
  custom-native-permission-row-instrument-k209 leaf, so the integration is
  cut with `leaf-insert` on that entry, kind
  `integrate-review-impl`, carrying this review's handle and not its findings.
- Nothing here is a defect in what k208 explicitly did not establish: native
  exposure, atomicity, lifecycle, cadence, permissions and admission remain
  with k209 and its ancestors. No native admission, qualification or k205/k192
  closure follows from this review, and no ADR is warranted.
