# custom-native-storage-resolution-k81

**Reviews:** custom-native-storage-resolution-k80


## Goal
Adversarially inspect live same-boot uncertain-operation and seal resolution
before enrollment/epoch recovery consumes the changed storage candidate.



## Context
Find the producer commit by its stable handle. Read the storage spec's failure
table and resolution section, the SQLite experimental model, named traces,
verifier/report and research note. Check transaction/window-parts/glossary and
models-README reconciliation against the unchanged admission abstraction.

## Done when
- Contest the immutable original outcome versus the current seal's before/after
  pair, including repeated committed-but-unreported seals, known rolled-back
  seals, obsolete/future revisions and same-revision changed payloads. Ask
  whether every permitted comparison is justified by the retained evidence.
- Inspect the attempted-original guard, sticky cancellation, whole-image commit
  boundary, failure during close, and capacity union for uncertain Reserve and
  deletion. An actual committed deletion has a free on-disk slot but still owes
  pending ownership; no callback or later claim may reuse it early.
- Contest revision exhaustion, live retry cost, runtime death and stale-result
  handoff. The volatile seal descriptor cannot be treated as a cross-boot or
  damaged-store recovery journal. Ensure the remaining consumer charters keep
  real callback exclusion, allocation bounds and actionable epoch repair.
- Inspect all new traces and ten new assertion-specific mutations, existing
  mutation preservation, source digests and report reproducibility. Separate
  SQL-authorizer rejection and completed-call result-loss injection from device
  failure, real asynchronous callbacks and process death during a seal.
- Check that every original k77 obligation survives in its brief and live
  enrollment/epoch children, with routine boot rollover before damaged repair.
  Produce findings only; if integration is needed, place it before the first
  live sibling consumer. No in-session reviewer, implementation or host GUI.

## Notes
The producer supplies 69 storage/verifier cases and 23 mutation controls, with
the unchanged admission report reproduced independently. These are evidence to
inspect, not proof of runtime exclusion, native quiescence, power-loss ordering
or automatic editor focus. No storage ADR or shipping behavior is adopted.

## Decisions (running log)

- Reviewed producer change `ab194944` (jj `tsmkkwsn`) against the current
  tree; the working copy `xxntnkvq` is empty and no later change exists, so
  every line number below is both the producer's and the current artifact's.
  Subjects: the storage spec, the transaction spec, the window-parts spec,
  `CONTEXT.md`, the models README, the research note, the storage model, its
  test module, verifier, Pyright configuration and retained report, the k77
  brief and its rename diff, the k67 brief, the k80, k82, k83 and k57 bodies,
  and the retired k76/k78/k79 chain. No test, build, verifier, formatter or
  model was run. The four subject SHA-256 digests were recomputed with
  `shasum` and match the report's before and after maps; the 69 named cases
  (64 storage traces, five verifier checks) were counted from the module's
  parametrisations and equal the report's entries, all `passed`; the 23
  mutation entries each name a case in the module, 23 `# control:` markers
  exist, and the ten new entries are the first ten of the verifier's list. A
  stale one-seal wording sweep over `docs/`, `CONTEXT.md` and `.grove/` is
  clean against a dirty control that finds the removed sentences at storage
  spec lines 166–167 of the pre-k80 revision `oxotrnkr`. Graph discovery was
  not used. No in-session reviewer was spent.
- The rename diff shows the k77 leaf became the node brief with only the
  header suffix, an appended running log and an appended Decomposition; all
  seven original completion bullets are byte-identical. Each maps to a live
  child: routine rollover first, old Full/Armed/Receipt discharge,
  cross-power-loss inference, user steps, interrupted repair and obsolete
  repair callbacks to k83; initialization versus all-marker loss,
  registration, exclusion and path replacement, schema/identity encodings,
  explicit 4096-byte pages with the 1-KiB control, peak journal/allocation
  bounds and initial publication to k82; the seal/rollback boundary to k80.
  k82 keeps correlation for obsolete storage and seal notifications and the
  allocation bounds; k83 keeps revision exhaustion and actionable epoch repair.
- Finding 1 is a contract gap in what the resolution rule leaves behind for
  two of the eight transitions; findings 2–4 are unclear contracts whose
  omission a consumer would fill differently. None is a rule error in the
  seal machine. Together they warrant integration before k82 consumes the
  candidate. Cut `integrate-review-design` with `leaf-insert` at
  `custom-native-storage-enrollment-k82`, the first live sibling entry after
  this leaf in k77's directory.

## Findings

Line numbers are `docs/research/rejected-native-editor-storage.md` at `ab194944`
unless another file is named. Evidence files are under
`docs/research/custom-native-storage-commit-evidence/` at the same change;
"transaction spec" is `docs/research/rejected-native-editor-transaction.md`.
Ordered most severe first.

### 1. Medium-Low — an uncertain Arm is routed to sticky cancellation, and its committed case leaves an Armed Active that nothing in the candidate can discharge

164–166 make cancellation sticky for every transition whose writer raised,
and 202–203 extend the worked example only to promotion and deletion. Arm
and Complete are not addressed. Trace the Arm case: `start("arm")`
(`storage_model.py` 362–365) proposes Armed; `finish()` raises; 416–417 stop
the key. If the commit in fact succeeded, the record is an Armed Active
whose write the owner never issued, because the send fence never opened.
The owner cannot retire it locally — 368–374 accept only Partial or Full —
and 366–367 clear Armed only with the abstract certificate. No trace reaches
this state: `uncertain_bind` (`test_storage.py` 473–482) and the uncertain
parametrisations at 294–295, 485, 551, 571–572, 601, 687 and 711 cover
Reserve, Bind, promotion and deletion only. The transaction spec already
names the missing piece: 268–277 require "the live executor's synchronized
proof that issue never committed" as a disposition still to be established
in the quiescence work, and 21–27 state the cost while it is absent — "an
uncertified armed write blocks all participating editor sends, including
legacy sends, across relaunch." The candidate therefore manufactures that
global block from a storage result rather than a native call, and neither
164–222 nor the consumer bodies say so: k83's user-step bullet lists failed
deletion, exhaustion, missing state and corruption but not an Armed record
produced by a lost arm result, and k62 owns native quiescence rather than
storage-caused armed debt. Direction: state the Arm and Complete outcomes in
the resolution section; either let the "Complete armed write" row (104)
accept the live joined never-issued witness as the certificate, reconciled
with transaction spec 268–277, or say that a committed-but-unreported Arm
blocks every send until that disposition exists and charge the user-visible
cost to k83. Add `arm` and `complete` to the uncertain-result
parametrisation.

### 2. Low — "join" is undefined for the deployed API, failure during close is unexercised, and the reason the seal is required for a no-commit classification is unstated

149, 178 and 190–191 rest on a joined writer. The model's join is
`db.close()` at `storage_model.py` 284, which Python performs
unconditionally; `sqlite3_close()` returns `SQLITE_BUSY` with unfinalized
statements and leaves the connection and its transaction open, and
`sqlite3_close_v2()` defers both until the last statement is finalized. No
trace closes a connection that fails to close or leaves a predecessor
connection alive across an attempt. The design is in fact robust to that
case, but by construction rather than by statement: a lingering predecessor
holding `RESERVED` makes the seal's `BEGIN IMMEDIATE` fail before any COMMIT
attempt, which `commit()` 273–282 certifies as a no-commit seal and
`resolve()` 442–444 records as `after=None`; one holding `EXCLUSIVE` makes
`read()` fail with `BUSY` and takes the repair row at 187. That is the
same-process unjoined-writer detector, and it is why the seal cannot be
skipped for a no-commit classification even though row 2 (147) skips it for
a certified failure. Nothing at 170–196 says so. Direction: define join for
the deployed API — every statement finalized and close returned success,
else the outcome stays uncertain and the connection is a live predecessor;
state that the seal's immediate lock is the detector and must not be
optimized away; note that a close failure after a successful COMMIT loses a
committed result and takes the sticky route, which is the conservative
outcome. A predecessor-alive trace belongs with k82's exclusion controls if
the integration does not add it.

### 3. Low — the first resolution attempt has no stated trigger, and a selection during pending recovery has no stated outcome

164–166 report the exception after making cancellation sticky; 178 then
says "each explicit recovery attempt" performs one seal, and 205–208 say a
failed attempt "does not schedule a background retry" and that "the next
explicit recovery attempt" runs once storage is writable. Every trace
performs the first attempt immediately after the raise (`test_storage.py`
308–315, 480–494), in the same serial owner, with no user action between.
The spec does not say whether that first classify-and-seal is the owner's
own act before reporting — in which case "explicit" at 178 differs from 206
— or whether even a healthy store waits for a user action, costing every
uncertain result a refused selection plus a round trip. Nor do 208–210 say
what a later explicit selection does while recovery is pending: whether it
is the attempt, and on success is admitted, or is refused and a further
selection is needed. Direction: state that the owner attempts resolution
once, synchronously, immediately after joining and before reporting; that
only subsequent attempts are explicit; and which of the two selection
behaviours holds. k83 may own the user-facing words, but the trigger is the
live resolver's.

### 4. Low — revision exhaustion freezes the whole store and forbids any seal, not just "the record"

195–196 say exhaustion "retains the record for a justified epoch
transition," and 210–212 route it to the repair procedure. In the model,
exhaustion raises at `storage_model.py` 241 before BEGIN; `finish()` marks
the operation attempted and cancelled, and `resolve()` builds a seal that
needs the same exhausted revision and raises again (`test_storage.py`
535–548 asserts the pending owner survives). While that owner is pending,
`idle()` 314–317 refuses every claim, transition, snapshot-for-begin and
recovery on every key, and `attachable()` 455 refuses every attachment. So
one exhausted transition — a deletion included — stops every peer, and no
same-boot seal can ever publish anything again: the k83 transition must
reset the revision with the epoch rather than seal. Practically
unreachable, but k83's body names exhaustion among its user-visible steps
and needs that shape. Direction: one sentence at 195–196 saying the store is
globally paused and the repair publication cannot be a seal.

### Contested and found sound

- Original outcome versus current seal pair: `resolve()` 426–441 classifies
  from the immutable `Pending` only while no seal descriptor exists, and
  thereafter compares only against the current seal's pair;
  `seal-overwrites-original-outcome` and `forget-current-seal` reproduce the
  two ways this could go wrong. A seal's before and after differ only by
  revision, and no transition is content-preserving, so a seal image can
  never be mistaken for the original's expected after image. Alternating
  lost-before and lost-after-COMMIT seals (`test_storage.py` 485–505)
  preserve outcome, owner and fence.
- Permitted comparisons: an ambiguous seal keeps both images; a certified
  no-commit seal keeps only its before (442–444, 624–634); an obsolete
  original, a future revision and a same-revision changed payload are
  refused (601–621). One conservative excess: a seal that raises `Refused`
  at `storage_model.py` 266–267 or before BEGIN is known not to have
  committed but keeps its after image; under the no-outside-writer premise
  that image cannot appear, and if it does the next attempt refuses it.
  Coverage note, not a defect: the changed-payload control installs at the
  before revision; the same equality at 428 refuses one at the after
  revision.
- Attempted-original guard and sticky cancellation: `attempted` is set
  before the writer is called (408) and reset only by `claim`/`start`, which
  `idle()` blocks while pending; `replay-uncertain-original` and
  `uncertainty-does-not-cancel` discriminate. A certified pre-COMMIT failure
  is not cancelled, matching row 2.
- Failed rollback: the authorizer denies ROLLBACK after a real READONLY, the
  error escapes the handler at 279, and `failed-rollback-is-no-commit` shows
  the swallowed alternative crediting no-commit through a second
  connection's read behind a still-held RESERVED lock. A failed COMMIT
  escapes at 276–277. Neither is credited by the later close-time rollback
  (595).
- Capacity union: `held()` 319–324 counts the pending key once whether
  present or absent; a committed-but-unreported deletion holds its position
  through seals (711–730), `uncertain-delete-releases-capacity` reproduces
  `0 == 1`, and `idle()` — not `held()` — is what prevents early reuse by a
  claim; the spec says so at 141–142.
- Revision check before mutation: 241 validates the incremented revision on
  a copy before any connection; `revision-overflow-commits` shows the
  published-unreadable-image alternative.
- Runtime death and the volatile descriptor: 218–222 send a successor to the
  durable image under the transaction spec's tables; a sticky-cancelled Full
  Active becomes an `executor-lost` receipt by transaction spec 431, a
  Partial or Waiter retires locally, an Armed record waits for quiescence.
  Conservative and consistent; the note's 172–174 disclaimer matches.
- Evidence separation: note 136–143 separates authorizer prepare rejection
  and post-call result-loss injection from device faults and from Scheme
  notification loss where the native owner still holds the result; 167–172
  name process death during a seal and real asynchronous callbacks as
  unexercised. Spec 287–293 says the same.
- Report integrity: digests, case and mutation counts match; observations
  are address-normalized; the byte-for-byte second run is recorded in k80's
  log and not re-run here.
- Reconciliation: the glossary's "Resolution seal" entry, the transaction
  spec's four lines at 36–39, the window-parts lines at 327–328 and the
  models README paragraph at 417–425 each state what changed without
  composing the seal states into the admission abstraction; no ADR is added,
  which is right for an unadopted candidate.

### Boundary

Nothing here is a keyboard-delivery claim, a shipping protocol, a runtime
lease, an epoch transition, an implementation plan or a custom-editor
waiver. k82 keeps enrollment, format, exclusion and callback correlation;
k83 keeps routine rollover, cross-boot discharge, user steps and epoch
repair; k62 and k63 keep native quiescence and command confinement; k55 and
k57 keep the actual companion binding and keyboard acceptance. Findings 1–4
warrant integration before k82 consumes the candidate.
