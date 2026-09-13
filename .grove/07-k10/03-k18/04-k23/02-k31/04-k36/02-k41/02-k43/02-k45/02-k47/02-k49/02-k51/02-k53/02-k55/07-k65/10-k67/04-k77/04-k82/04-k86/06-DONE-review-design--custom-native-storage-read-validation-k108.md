# custom-native-storage-read-validation-k108

**Reviews:** custom-native-storage-read-validation-k95

## Goal
Contest the recovered-state fixed-format reader and its evidence before
custom-native-storage-allocation-k91 consumes the design.

## Context
Read the producer's commit by its stable handle and compare with current source.
The artifacts are the storage spec's decode/refusal contract, the encoding
research note's recovered-state reader section, and format_model.py,
test_read_validation.py, reader_source.json, verify_format.py and verification.json
under docs/research/custom-native-storage-encoding-evidence. The existing intact
1-KiB and codec/cache/receiver controls remain relevant. k83 and k91 carry the
explicit repair/resource handoffs; publication exclusion remains k87's.

## Done when
- Independently verify the source/runtime claim: the pinned header-value read
  recovers before page-size/envelope validation and schema loading, while the
  ceiling pragma loads schema before its cap takes effect. Contest the real
  hot-journal construction, original/crashed/recovered image observations, the
  simulated torn current header and the discriminating early-validation mutant.
- Contest the single read snapshot across shape and BLOB retrieval, raw-header
  buffering and descriptor lifetime, and the cooperating-writer controls.
  Neither read locking nor descriptor retention may become runtime/path
  exclusion or native worker-join evidence.
- Check the strict preflight refusal/repair boundary and its exact availability
  cost, including interrupted playback. Distinguish measured interruptions
  before recovery/after completed playback from the unmeasured inside-playback
  fault cases. No refusal may authorize an epoch reset or waive usable recovery.
- Verify report subjects, retained earlier case/control identities, observed
  main/journal hashes, runtime pinning and each new mutation's exact failure
  attribution. Identify material evidence gaps without treating unmeasured
  power-loss, peak allocation or native-adapter properties as established.
- Record actionable findings against the producer artifact. If integration is
  warranted, insert the same-stem integrate-review-design immediately before
  the first following live sibling (currently k91), carrying this review's
  handle. No allocation consumer should precede that integration.

## Notes
Inspection-only review; no competing in-session reviewer or producer fixes.
k91 retains every peak journal/pager/schema/original-and-seal bound, k87 retains
publication/runtime/callback/path exclusion, k83 boot and damaged-store policy,
and k62/k63/k55/k57 native/command/actual-runtime acceptance. No parent closes on
reader evidence, and no host database or GUI is a test fixture.

## Findings

Read against commit 1e48362 (custom-native-storage-read-validation-k95); the
working copy is that commit's empty child, so every anchor is into the current
tree. Findings only; no artifact was changed. Material findings first.

The pinned source facts were verified independently: the official 3.53.4
amalgamation was fetched, its archive and `sqlite3.c` digests match
`reader_source.json`, and the cited ranges say what the record says (`page_size`
carries `Result0|SchemaReq|NoColumns1` and no `NeedSchema`; `max_page_count` and
`page_count` carry `NeedSchema`; `application_id`/`user_version` are
`HEADER_VALUE` compiling `OP_Transaction`(read) then `OP_ReadCookie`; `BEGIN
DEFERRED` emits only `OP_AutoCommit`; `sqlite3PagerSharedLock` plays back a hot
journal before page one is read; `OP_MaxPgcnt` returns the larger of the last
page and the request; `lockBtree` re-reads page one at the recovered width).
The running library's source ID equals the record. The frozen report's subject
and contract digests equal the committed files; the 358 prior cases and 62
prior controls are retained by name with identical case/line/assertion; the 15
new cases and 8 new controls attribute to lines 151, 190, 262 and 308 of
`test_read_validation.py`, which are the named assertions; the recorded
original and recovered main digests are equal and the crashed digest differs.

1. **Material — the deployment synchronization contract cannot be applied to
   the recovery write the reader triggers.** The spec requires DELETE-mode
   journaling, synchronous EXTRA and macOS fullfsync, "verifying the settings on
   each connection" (`docs/research/rejected-native-editor-storage.md:540-541`), and
   its decode order installs limits, begins a deferred transaction and triggers
   playback with the header read (`:432-447`). In the pinned source
   `synchronous` carries `PragFlg_NeedSchema` (the same flag the ceiling pragma
   carries, pragma table in `sqlite3.c`), so `PRAGMA synchronous=EXTRA`, and the
   verifying read `PRAGMA synchronous`, pass the schema gate
   (`sqlite3.c:145320-145322`), which opens the B-tree read transaction
   (`:148163-148173`) and performs any hot-journal playback *before* the pragma
   runs, at whatever safety level the connection already has; and
   `PragTyp_SYNCHRONOUS` refuses once `BEGIN` has cleared autocommit ("Safety
   level may not be changed inside a transaction"), so it cannot follow step 3
   either. `journal_mode` has the same flag; `fullfsync` is a flag pragma and
   can precede recovery. On a pragma-configured connection, page restoration,
   truncation, the main-file sync and the journal unlink therefore always run at
   the build's compiled default, never at EXTRA, and the journal-directory sync
   that EXTRA exists to add is structurally absent from every recovery. The note
   and k91's body present "connection-default sync" as an experimental
   limitation a deployment profile can lift
   (`docs/research/custom-native-storage-encoding.md:372-374`; k91 "any chosen
   deployment profile must establish its own configuration order"); the spec's
   own step ordering makes it structural. The design should state the exposure
   (what a journal resurrected after a completed playback can do to a later
   commit), choose a non-pragma route (a host-side directory sync after the
   read completes; a compile-time default is not available with Apple's
   library), or restate the "each connection" requirement as "each write
   transaction", and k83's handoff should say the reader's recovery cannot be
   EXTRA rather than that it is not yet measured.

2. **Material — the partial-page preflight guard is an unforced availability
   cost, and the four "recoverable" cases are not one class.** (a) Step 1
   refuses a byte extent not divisible by 4096 before SQLite opens the file
   (`storage.md:428-431`; `format_model.py:548` via `:561`), and the same guard
   runs again after playback (`:585`). Deferring the divisibility check to that
   second run loses nothing: on the first journal header the pager truncates
   the file to the recorded original size before restoring any page
   (`pager_playback`, `pager_truncate(pPager, mxPg)` at the first header,
   `sqlite3.c` from 62499), and with no journal the pager ignores a trailing
   partial page and writes nothing, so the post-recovery recheck refuses with
   files unchanged. The one way a hot journal and a torn final page coexist is a
   torn write during commit, which is the case a rollback journal exists for
   and the case k83 is now told to price as a user-visible repair
   (`storage.md:502-506`; k83 "Reviewed reader input"). The stated justification
   argues about damaged *headers* spending resources before the envelope is
   established (`custom-native-storage-encoding.md:355-359`) and gives no reason
   for the extent guard; the 4096-to-4-MiB bound is unaffected. (b) The magic,
   page-size and rollback-byte fixtures are restored by playback only because
   the crashed writer changed `user_version`, putting page one in the journal
   (`test_read_validation.py:25, 171-181`). A header damaged while page one is
   not journaled, or with no journal, is not playback-repairable. "Owned
   controls demonstrate all four being restored" (`storage.md:502-504`) and
   k83's "all four being repairable when that preflight is explicitly bypassed"
   promote a fixture-conditional property into k83's charter. (c) "an
   interrupted recovery that leaves the envelope inadmissible"
   (`storage.md:505-506`) has no mechanism in the measured process-crash model,
   because truncation precedes restoration; only an unmeasured torn write
   produces it. State the boundary per guard: which must precede SQLite and
   why, which damage is generically repairable, and which k83 cost is real.

3. **Two evidence claims rest on controls that cannot fail.** (a)
   `test_limits_precede_recovery_and_schema` asserts `not schema_before_recovery`
   from an authorizer `SQLITE_READ` on `sqlite_master` while the journal exists
   (`test_read_validation.py:299-300, 309`), and the note reads the case as
   placing "recovery before stored-schema inspection"
   (`custom-native-storage-encoding.md:351`). The pinned source bypasses the
   authorizer during schema initialisation (`sqlite3AuthReadCol`: `if(
   db->init.busy ) return SQLITE_OK;` at `sqlite3.c:126393`; `sqlite3AuthCheck`
   at `:126486`), so the implicit load a `NeedSchema` pragma performs never
   reaches the callback. The assertion can only see the reader's own explicit
   `sqlite_schema` SELECT, which every reader version issues after recovery; a
   reader that ran `max_page_count` before the header read would pass it, and no
   mutation targets it (the case's one control, `omit-reader-limits`, is
   attributed to line 308). The executed evidence for "no schema compiled
   before the recovered-format check" is the cached-observation control plus the
   source record; say so, or replace the assertion with an instrument that sees
   the init statement (a statement trace does). (b) The post-recovery envelope
   recheck (`format_model.py:585`; spec step 3 "revalidate the physical
   byte/header envelope") has no discriminating control: removing that call
   fails no case, because the torn-header fixture refuses at page size first and
   every other recovered fixture has an admissible envelope. Supply a fixture
   whose recovered envelope alone refuses, or state the recheck as defensive.

4. **The spec fixes an undocumented SQLite internal as the mechanism and names
   no deployed-library control.** Step 3 states as design that the header-value
   read "acquires the B-tree read transaction, performs any hot-journal
   playback, and returns page-one metadata without loading the stored schema",
   and that the raw descriptor stays open until SQLite closes
   (`storage.md:439-447`). Every one of those facts is true of 3.53.4 (verified
   above) and none is SQLite's documented contract: which statement first opens
   the read transaction, and whether a pragma loads the schema, are
   implementation details the deployed Apple build (a different version and
   build, `docs/research/custom-native-storage-join.md`) is not bound to. The
   reader's requirement is a property: playback complete, recovered page size
   and envelope validated, before any stored schema is compiled or a ceiling
   applied; the hot-journal, cached-observation and torn-header controls are the
   per-library instrument for it. State the property, cite the pinned mechanism
   as the currently verified instance, and make re-running those controls
   against the deployed library an acceptance condition in the spec rather than
   a line in k91's task body. The descriptor rule has the same shape: the
   requirement is that this process closes no descriptor for the store inode
   while SQLite holds its locks and that header rereads observe current bytes;
   "keep the raw descriptor open until SQLite closes" is one implementation.

5. **Terminology drift: "snapshot" and "preflight" each carry two meanings,
   and neither reader term is in the glossary.** "read snapshot" now names
   SQLite read-transaction isolation (`storage.md:458, 467, 489, 514`) beside
   the glossary's **Retained-tuple snapshot** (`CONTEXT.md:938`) and the "snapshot
   row" (`storage.md:45`); "preflight" names the reader's pre-open guard set
   (`storage.md:425-431, 493-506`) and, in the same spec, journal and memory
   "admission/preflight bounds" (`:553`), while k91's body says "Main-file
   preflight" in the reader sense. k83 and k91 consume both terms. The
   producer's decision that the reader earns no glossary term predates these
   collisions; define **Reader preflight** and **Read snapshot**, or rename one
   side, before three consumers diverge.

6. Minor, not independently actionable: the hot-journal record-count assertion
   `> 0` (`test_read_validation.py:64`) also accepts SQLite's 0xFFFFFFFF
   "unknown count" sentinel, so "positive record count" in the note is not what
   is asserted; `assert db.in_transaction` (`:112`) holds after any `BEGIN` and
   observes nothing about recovery.

Assessed and not findings: the four pinned source facts and the executed
recovery order (cached page size does not recover; both the header read and
the legacy ceiling do); the torn-header discriminator and its order mutation
(the swapped reader accepts the recovered 1-KiB database outright, so the
assertion's `error is not None` conjunct is what kills it); the read-snapshot
control and both of its mutations, including the POSIX close hazard the
descriptor mutation demonstrates; the interruption cases as scoped (the
progress handler runs before the first opcode, so "before-recovery" leaves the
hot pair untouched, and "after-playback" fires after `OP_Transaction`); the
intact 1-KiB control, whose mutation now disables the preflight header bytes
and the recovered page-size check, still the only route to acceptance; the
retained-case and control identities; the Ruff/format/Pyright records k92
asked for; the runtime pin (the verifier refuses a changed source ID); the
k91/k83/k87 boundary statements, none of which treats power loss, peak
allocation or the native adapter as established; and the ADR stance (no
storage ADR while unadopted), unchanged from k92's assessment.

## Decisions (running log)

- Bootstrapped from the mandate; graph tooling was unavailable, so the
  producer's commit was read by handle and compared with the working tree,
  which is its empty child. No in-session reviewer: a review spends none.
- The pinned source claim was verified against the official amalgamation
  rather than trusted: the archive was fetched to the scratchpad, both digests
  matched the record, and the cited ranges were read. Fetching and reading a
  reference source is inspection, not a test/build/lint run.
- Findings 1 through 4 are worth acting on, so an integration is cut with the
  bare stem, carrying this review's handle and not the findings. The first
  live sibling after this review in k86 is the allocation design k91, so the
  integration is inserted ahead of it.
