# custom-native-storage-commits-k78

**Reviews:** custom-native-storage-commits-k76

## Goal
Adversarially inspect the intact-store persistence candidate and its retained
evidence before custom-native-storage-repair-k77 consumes the mechanism.

## Context
Find the producer commit by its stable handle. Read the storage and transaction
specs, parent-spec changes, glossary, research note, experimental storage model,
test module, verifier/configuration and report under
docs/research/custom-native-storage-commit-evidence. Read the unchanged admission
model's scope; its report was reproduced byte-for-byte, not composed with SQLite.

## Done when
- Contest complete-image atomicity, expected epoch/revision/digest/key/phase
  updates, physical position reuse, bounded image/capacity and provisional claims.
  Try a stale callback with a terminal replacement, not only a phase mismatch.
- Contest Active/Waiter promotion, acknowledgement-before-deletion, failed waiter
  deletion before Active recovery, cancelled Bind completion and both serialized
  orderings of foreign admission versus same-peer replacement. Distinguish
  storage-side refusal from actual queue/send fencing and supplied witnesses.
- Inspect known no-commit, COMMIT error, lost result, joined reopen and same-image
  seal. Ask what a failed/ambiguous seal, failed rollback or stale complete image
  permits next, and whether k77's boundary is sufficient rather than a hidden
  permanent-refusal policy. Native effect/executor exclusion stays k62.
- Check DELETE/EXTRA/fullfsync against cited primary contracts, and ensure the
  process-kill experiment is not presented as power-loss or native-adapter proof.
  Inspect format/identity validation and physical journal bounds left to k77.
- Read all 42 named test cases and the 13 mutation targets/messages, including
  the setup-sensitive omitted-COMMIT control and combined foreign-admission
  guards, and committed Reserve whose result was lost (one capacity position,
  not two). Check subject digests, version attribution and README limitations.
  Reject failure-at-setup or an unrelated exception as a claimed discriminator.
- Verify that k67 retains every original requirement, that k77 carries actual
  initialization/all-marker-loss and actionable repair, and that k62/k63/k57
  remain separate prerequisites. Produce findings only; if needed, insert
  integration before k77. Do not add an in-session reviewer or implementation.

## Notes
This conditional design is not a shipping protocol, actual native lease,
quiescence witness, GUI acceptance, implementation plan or custom-editor waiver.

## Decisions (running log)

- Reviewed producer change `ca8a23b1` (jj `nqypxtvv`) against the current
  tree; the working copy `yvwyoqqp` was empty and no later change exists, so
  line numbers below are both the producer's and the current artifact's.
  Subjects: the storage spec, the transaction spec, the window-parts spec,
  `CONTEXT.md`, the models README, the research note, the storage model, its
  test module, verifier, Pyright configuration and retained report, the k67
  brief and its pre-decomposition leaf, the k76 and k77 bodies, the k55/k65
  briefs and the retired k73–k75 chain. No test, build, verifier or model was
  run. The four subject SHA-256 digests were recomputed and match the report's
  before and after maps; the 42 named cases were counted from the module's
  parametrisations and the 13 mutation entries each name a test in the
  module. The three SQLite pages the spec and note cite were fetched and the
  quoted EXTRA/FULL, fullfsync, transaction-error and autocommit statements
  compared verbatim. A grove-handle grep on the five new durable files is
  clean against a dirty control of 15 hits on the k67 brief. Graph discovery
  was not used. No in-session reviewer was spent.
- The rename diff shows the k67 leaf became the node brief with only the
  header suffix and an appended Decomposition section; all nine original
  completion bullets are intact. k77's body carries initialization versus
  all-marker loss, the recovery actor and exclusion, user-visible repair, the
  ambiguous seal, failed rollback, schema/identity encodings, journal bounds
  and path replacement. k62, k63 and k57 remain live siblings under k55 and
  are cited as separate prerequisites by every changed document.
- Finding 1 is a charter-sufficiency gap in what k77 was handed rather than a
  rule error; findings 2–3 are divergences between the executable model and
  the spec's failure table; 4–5 narrow what the verifier and note claim; 6–8
  are single-sentence corrections. Together they warrant integration before
  k77 consumes the mechanism. Cut `integrate-review-design` with `leaf-insert`
  at `custom-native-storage-repair-k77`, the first live sibling entry after
  this leaf in k67's directory.

## Findings

Line numbers are `docs/research/rejected-native-editor-storage.md` at `ca8a23b1`
unless another file is named. Evidence files are under
`docs/research/custom-native-storage-commit-evidence/` at the same change;
"transaction spec" is `docs/research/rejected-native-editor-transaction.md`.
Ordered most severe first.

### 1. Medium-Low — every reboot is a refusal, and k77 files the routine boot rollover under repair

172–178: "Ordinary open refuses an earlier-boot image, including an empty
one." The model enforces it at `storage_model.py` 207–208, and no transition
can change `boot` (`commit` 226–231 requires equal epoch and boot). The only
ways forward are at 180–184: prove the power-loss barriers, or supply "a
verified quiescence-based epoch transition". Both are filed as adoption work
(184–187). k77's body names "previous-boot records" only inside its
user-visible retry/repair bullet, and "cross-power-loss release inference" as
a separate bullet. Nothing names the ordinary case: Modaliser relaunched after
a normal reboot with an image holding no Armed and no Receipt. Under the
candidate that image is refused on every reboot until the transition exists,
and the same-boot peer witness cannot help — transaction spec 735 defers any
different-boot binding to "storage/restart recovery" — so an image holding one
unacknowledged Receipt from the previous boot refuses every later selection
until repair. The candidate says it "does not accept permanent
editor-selection refusal" (186–187) and the transaction spec agrees (779–786),
but the routine path that would honour that is neither designed nor charged
as routine. That is the hidden permanent-refusal policy this review was asked
to look for: an absence in k77's charter, not a rule in the spec. Direction:
in the storage spec, name boot rollover as a required automatic transition
distinct from repair — if host-owned enrollment binds epoch and revision
independently of the file, as 49–51 requires, then an earlier-boot image that
matches them and holds only empty, LocalRetired or Partial positions can
advance its boot without user steps, retaining any Partial for later
disposition — and say what a previous-boot Receipt needs. In k77's body, make
that its own bullet, routine case first, and require the cost to be stated if
it cannot be automatic.

### 2. Low — a refused owned write stays owned, so the spec's first disposition is realized as its fourth

137, row 1: validation refused before mutation means no commit and release of
only the provisional claim. In the model, `finish()` (`storage_model.py`
378–392) clears `pending` only on return. `Store.commit()` raises `Refused`
at 226–231 before any connection, `encode(new)` at 232 raises `InvalidStore`
on an oversized image, and the rowcount `Refused` at 258–259 is not caught by
`except sqlite3.Error` at 265; each leaves `pending` set. `claim()` 312–332
sets `pending` without calling `validate()`, unlike `start()` 375, so an
oversized ballast is the reachable case. The only exit is `resolve()`
394–410: a read, a seal commit with a new revision, and `stop(p.key)` — row
4's disposition, with a commit row 1 says is not made and a sticky
cancellation of an opening that had no storage error. No trace drives
`finish()` into a refusal; `test_storage.py` 159–168 calls `store.commit`
directly. Direction: release `pending` and the provisional claim on a refusal
raised before `BEGIN`, validate in `claim()`, and add the trace; or state in
the note that row 1 is exercised only for refusals raised before a pending
write exists and that an owned refusal takes the ambiguous route.

### 3. Low — an ambiguous result always cancels the opening, and the spec does not say so

`resolve()` 399 calls `stop(p.key)` before classifying, so an opening whose
Reserve or Bind committed with a lost result is permanently fenced
(`test_storage.py` 292 asserts `not attachable`); the note at 76 says
"Cancellation then prevents attachment". Rows 3–4 at 139–140 say
"cancellation still fences later issue" and "stop further issue ... resolve
before any subsequent transition", which reads as a pause until
classification, not a sticky cancel. The cost is real: `commit()` 268–269
re-raises every error after the COMMIT attempt and 276 closes the connection,
rolling back an active transaction, so a `SQLITE_BUSY` at COMMIT — which the
cited transaction page says leaves the transaction active and retryable —
becomes ambiguous and then a cancelled selection. With `timeout=0` and one
process it should be unreachable; nothing says so. Direction: state in the
failure table that any ambiguous outcome makes cancellation sticky for that
opening even when classification finds "committed", as a chosen cost; and
either permit a bounded COMMIT retry on BUSY before ambiguity or say why it
cannot occur.

### 4. Low — the verifier's discriminators are coarser than the decision log claims

k76's log says the omitted-COMMIT control was retargeted to committed Reserve
"and require its revision assertion to fail". `verify_storage.py` 152–158
accepts the message `"assert"`, and 175 tests substring containment on the
junit `message` attribute alone (53–54); a mutant failing
`child.returncode == -signal.SIGKILL` (`test_storage.py` 222) or the
boundary echo (223) would be credited the same way. The retained observation
is the intended `assert 0 == (0 + 1)`, so this run's evidence stands; the
guard does not. Eight of the thirteen controls accept `DID NOT RAISE`, and
their targets contain several `pytest.raises(Refused)`: five in 64–91, two in
117–132, two in 135–156, four in 335–351. The report cannot say which raise a
mutant escaped. Tracing each: `foreign-provisional-behind-waiter` escapes the
first raise at 70–71, `promote-before-receipt-deletion` the second at 72–73,
`delete-without-acknowledgement` the fourth at 75–76,
`reuse-slot-without-original-key` the second at 154–155,
`active-recovery-before-waiter-deletion` the first at 125–126,
`retire-uncertified-armed-active` the second at 129–130,
`cross-boot-release-inference` the third at 343–344, and
`live-no-send-creates-receipt` the only one at 301–302 — all the intended
guard, none machine-checked. Separately, 198 rewrites the retained report in
place and 176 stores an `observed` string carrying an object address (the
report's `0x1074286e0`), so a rerun cannot reproduce it byte for byte.
Direction: match `== (0 + 1)`; record the failing line from the junit failure
body for raise controls, or give each control a single-raise target; strip
addresses before writing the report.

### 5. Low — provisional foreign-admission refusal is established as pending-write exclusion, not as an admission hold

Note 77: "A foreign claim records no simulated identify contact." In
`test_storage.py` 34–39 the foreign claim is refused by `idle()`
(`storage_model.py` 298–301), the same guard `snapshot-overtakes-pending-bind`
mutates; the admission guard at 316 cannot meet a foreign claimant while a
claim is provisional, because a pending operation refuses every operation.
That is what 128–131 prescribe, so the model is faithful, but the sentence
reads as an admission-hold check. A runtime that lets the coordinator
evaluate a foreign selection while a reserve's identity contact is awaited —
main-queue reentry, transaction spec 915–918 — is the case the trace does not
reach, and k57's body does not name it. Direction: say in the note that the
provisional refusal is the serial-context rule, and add the reentry case to
k57.

### 6. Low — page size is assumed, not verified

77–78 set "1024 4-KiB pages" and 70–71 promise the settings are verified on
each connection. `configure()` (`storage_model.py` 146–148) verifies journal
mode, synchronous and fullfsync; `page_size` is neither set in
`create_fixture` (151–171) nor checked in `read()`, and the 4 MiB guard at
183 assumes it. A store with a 1 KiB page size would have a 1 MiB file
ceiling below the image bound and fail legitimate commits with
`SQLITE_FULL`. Direction: add `page_size` to the verified settings, or to
k77's schema validation, and say which.

### 7. Low — the journal-mode alternative is excluded without a stated reason

76 excludes WAL in one word. The cited pragma page rates WAL with
synchronous=FULL as ACID and says EXTRA "is no different from FULL in WAL
mode", so the durability argument does not choose DELETE. The alternatives at
204–210 compare whole image, rows and files, not journal modes. Reasons exist
— one main file plus a hot journal is the whole store, no `-wal`/`-shm`
sidecars for k77's repair to reason about, WAL is persistent in the header —
but a reader cannot tell which held. Direction: one sentence in the
alternatives.

### 8. Low — two ownership sentences disagree about who refuses admission

55–58: the native serial context "serializes claims before identity contact,
including legacy admission checks". Transaction spec 72–76: the Scheme
coordinator "owns admission and dialog policy"; 908–911 give Swift "durable
record mechanics". Both hold only if the native reserve is the enforcement
point and the coordinator's admission is policy over its outcome; neither
text says so, and k57 will implement whichever it reads first. Direction:
say "enforces" in the storage spec and "decides" in the transaction spec, in
both places.

### Contested and found sound

- Atomicity across process death: all 24 kill cases (eight transitions at
  BEGIN, UPDATE and COMMIT) reopen to the exact prior image or the expected
  new revision and phase; the promote case also asserts no Waiter remains.
  The hot journal is never removed; `read()` opens `mode=rw` without CREATE,
  and `test_storage.py` 337–339 proves a missing file is not created.
- Known no-commit is credited only after a joined rollback and an exact old
  image (`commit` 265–274); READONLY and FULL assert the actual SQLite codes
  and unchanged capacity. Errors after the COMMIT attempt are never credited.
- The lost-result double count is corrected: `held()` 303–310 unions
  committed positions and the pending claim by key, and the
  `count-committed-reserve-twice` mutation reproduces `2 == 1`.
- Stale callback with a terminal replacement: `index()` 55–59 checks identity
  before phase, so a late old-key deletion is refused while position zero
  holds a different Receipt (`test_storage.py` 154–156), and an older
  revision cannot overwrite a successor through the conditional UPDATE at
  246–247; both have discriminating mutations.
- Admission invariants: `validate()` 97–101 enforces one live Active, one
  live Waiter and equal peers; the promotion guard at 343–346 matches
  transaction spec 374–378; both serialized orderings of foreign versus
  replacement claim are exercised after old-waiter retirement and
  reclamation; lost ACK, failed deletion and failed promotion each keep the
  Waiter role and its hold; Waiter-first recovery, retained uncertified Armed
  Active, Full Active to Receipt and Partial to LocalRetired follow the
  transaction spec's tables.
- Snapshot fence: a pending write blocks construction, an unstopped Partial
  refuses, LocalRetired is excluded and Full/Armed/Receipt included; the note
  at 87–89 correctly disclaims begin-issue ordering.
- SQLite citations: the EXTRA/FULL, fullfsync, transaction-error and
  autocommit statements in the spec, note and k76 log match the cited pages
  verbatim, including that FULL is atomic but not necessarily durable across
  power loss in rollback mode.
- The process-kill scope is stated in all five durable documents; none
  presents it as power-loss, device-barrier or native-adapter proof, and the
  note names the Python-linked SQLite build as distinct from Modaliser's.
- Report integrity: the four recomputed digests match both maps; 42 tests
  and 13 mutations match the module; Python, pytest, SQLite and platform
  attributions agree between note and report; limitations are enumerated.
- No ADR is added, which is right under the three-part test for an unadopted
  candidate; the spec's closing paragraph and transaction spec 1110–1120
  defer the durable-format decision to adoption, matching k71–k75.
- Seam placement: the storage module sits inside the existing
  `vscode-editor-lifetime-native` facet (transaction spec 885); no new native
  seam or Scheme-visible file operation is introduced.

### Boundary

Nothing here is a keyboard-delivery claim, a shipping protocol, an
implementation plan, a repair design or a custom-editor waiver. k77 keeps
initialization, all-marker loss, damaged-store repair and the seal, rollback,
schema, journal and path bounds; k62 and k63 keep native quiescence and
command confinement; k57 keeps the runtime, stream and actual-companion
checks. Finding 1 and the corrections in 2–5 warrant integration before k77
consumes the mechanism.
