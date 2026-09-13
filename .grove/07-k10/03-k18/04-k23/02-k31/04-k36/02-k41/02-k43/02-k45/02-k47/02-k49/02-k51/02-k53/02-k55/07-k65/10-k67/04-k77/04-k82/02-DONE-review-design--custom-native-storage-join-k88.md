# custom-native-storage-join-k88

**Reviews:** custom-native-storage-join-k85

## Goal
Adversarially inspect the native connection-join contract and its evidence before
the remaining enrollment design consumes them.

## Context
Find the producer commit by its stable handle. Read the storage candidate's
join/seal contract, native join research/probe/tests/verifier/report, affected
summary artifacts, and k82's original enrollment obligations and decomposition.
The native controls characterize a premise; they are not a deployed runtime.

## Done when
- Contest native resource destruction versus return-code success and worker
  exclusion, including close failure after COMMIT. Does the chosen ordinary-close
  teardown preserve outcomes and account for every owned resource without
  interpreting cleanup error or delayed notification as rollback or join?
- Inspect the forwarding xClose observer, its lifetime, absence of use after
  deferred/destructive close, and plain comparison runs. Ask whether the measured
  resource states and main-file event support each claimed connection-lifetime
  fact; keep untested resource states and destructor errors explicit.
- Inspect RESERVED/EXCLUSIVE controls, read/BEGIN boundaries, post-join success,
  lock-free zombie and future live old-worker write. Check actual process
  liveness/cleanup, data assertions and the default-sync probe qualification.
  A successful characterization is not registration, callback fencing or a lease.
- Contest the exact testcase inventory, four assertion-specific mutation
  controls, source identities, normalized report and unchanged storage rerun.
  Look for a control that fails during setup or for a different reason than
  claimed, vacuous reporting, or measurement subjects moving during a run.
- Check k82 retains every original enrollment condition across k86/k87, including
  complete format and peak bounds, all-marker loss, path/descriptor replacement,
  actual callback correlation and atomic publication. k87 must cut the required
  whole-enrollment review before k83; k83 retains rollover before full repair.
  Preserve k62/k63 and k55/k57's independent native/runtime requirements.
- Produce findings only. If integration is needed, insert it before the first
  live sibling consumer. No in-session reviewer, production change or GUI.

## Notes
The source/model/native/platform distinctions are part of the contract to
contest. No storage architecture is adopted and no implementation plan is earned.

## Decisions (running log)

- Reviewed producer change `32419a33` (jj `nvlvkvlm`) against the current
  tree; the working copy `xwkkzlxk` is empty and no later change exists, so
  every line number below is both the producer's and the current artifact's.
  Subjects: the storage spec's join/seal contract, the transaction spec, the
  window-parts spec, `CONTEXT.md`, the models README, the storage-commits
  research note, the join research note, `probe.c`, `test_join.py`,
  `verify_join.py`, `pyrightconfig.json` and `verification.json`, the k82
  rename diff and its new brief, the k85 body, the k86, k87, k83, k62, k63
  and k57 bodies, and the retired k84 integration. No test, build, verifier,
  formatter, model or probe was run. The four subject SHA-256 digests were
  recomputed with `shasum` and match the report's before and after maps; the
  30 named cases were counted from the module's parametrisations (12+4+8+4+
  1+1) and equal the report's entries, all `passed`; each of the four
  mutations was traced by hand to its named line and reason. The join note's
  six relative links and one anchor resolve. SQLite's close contract page and
  the upstream `main.c`, `os.c` and `os_unix.c` were read from the public
  mirror to check what an ordinary close can report; Apple's `3.51.0` build
  (source ID suffix `dcaapl`, matching the SDK header) was not inspected, so
  those source facts are stated as upstream facts. Graph discovery was not
  used. No in-session reviewer was spent.
- The rename diff shows the k82 leaf became the node brief with only the
  header suffix, an appended running log and an appended Decomposition; all
  five original completion bullets are byte-identical. Each maps to a live
  child: schema/identity/receipt encodings, explicit 4096-byte pages with the
  1-KiB control and peak journal/allocation bounds to k86; positive first
  enrollment versus missing versus all-marker loss, registration and
  recovery authority, exclusion across replaced lock/store paths and
  surviving descriptors, obsolete storage/seal callback correlation, atomic
  publication with interrupted enrollment and corrupt metadata, and the
  whole-enrollment review with bare stem `custom-native-storage-enrollment`
  before k83, to k87. k83 is untouched and keeps rollover before repair;
  k62, k63, k55 and k57 are not in the commit's file set. k88 at position 02
  precedes k86 and k87.
- Findings 1, 2 and 3 are unclear contracts in the join paragraph that k87's
  exclusion design and k83's recovery steps would fill differently; finding 4
  is the glossary term that paragraph introduces without defining. Findings
  5–8 are reporting and instrument gaps. None is an error in a recorded
  observation. Together they warrant integration before k86 and k87 read the
  join contract. Cut `integrate-review-design` with `leaf-insert` at
  `custom-native-storage-format-k86`, the first live sibling entry after
  this leaf in k82's directory.

## Findings

Line numbers are `docs/research/rejected-native-editor-storage.md` at `32419a33`
unless another file is named. "Note" is
`docs/research/custom-native-storage-join.md`; evidence files are under
`docs/research/custom-native-storage-join-evidence/` at the same change.
Ordered most severe first.

### 1. Medium-Low — the only close failure an ordinary close can report is one the candidate's premises exclude, and the destructor-error class the note leaves "untested" cannot be reported through this API at all

187–196 choose explicit cleanup then `sqlite3_close`, and 193–195 route "a
close failure after COMMIT" to sticky cancellation when it prevents joined
publication. 300–302 state the candidate's premise: the sole serial
connection has no competing reader/writer and no unfinished statements at
COMMIT. Read together with SQLite's own `sqlite3Close` (upstream `main.c`):
after a NULL check and a misuse check, the function returns `SQLITE_BUSY`
only when `connectionIsBusy` finds a prepared statement (`db->pVdbe`, which
includes BLOB handles) or a backup on a Btree, and otherwise marks the
connection a zombie and returns `SQLITE_OK` unconditionally. There is no
post-destruction error path. Beneath it, `sqlite3OsClose` (upstream `os.c`)
is `void` and discards the VFS `xClose` result, and the `unix` VFS's
`robust_close` (upstream `os_unix.c`) logs a failed `close(2)` and
`closeUnixFile` returns `SQLITE_OK` regardless. So on the measured VFS an
ordinary close has exactly one reportable failure — a pre-destruction BUSY
refusal for retained resources, which 300–302 say cannot happen — and a
failed main-file `close(2)` after a successful COMMIT, the case that can
happen, returns `SQLITE_OK` and reaches nothing but the SQLite log. The
instrument records this without saying so: `main_close_rc` (`probe.c` 26)
is asserted `0` at `test_join.py` 139 and 161, but the VFS never sets it
non-zero, so "destruction-observed" is evidence that `xClose` ran, not that
it succeeded. The note's boundary at 127 lists "destructor error" and "No
xClose I/O failure is injected" as untested, which reads as though the
probe could test it; 182–184 ("Track resource lifetimes separately from
operation outcomes; cleanup must account for every owned handle") reads as
though the close result carries that accounting. Consequence for consumers:
k87's registration/exclusion design and k83's user-visible steps would
build on a "close failure" disposition that the API cannot deliver.
Direction: say in the resolution section that on the deployed VFS an
ordinary close reports only the BUSY refusal, that a main-file destructor
failure is logged by SQLite and not returned, and either accept it as
unobservable in the join contract or name the signal the runtime will
consume (`SQLITE_CONFIG_LOG` is the documented one) and its disposition.
Reword 193–195 so the BUSY route is explicitly a defence against a premise
violation, not the expected close failure. Note in the note (127) that the
observer's forwarded result is not a discriminator on `unix`.

### 2. Medium-Low — the ordinary-close preference records a rejected alternative for a reason the instrument's own data does not support, and the one property that favours the alternative was deliberately not measured

178–180 require the owner to "first permanently fence new initiation";
187–192 and note 11–13 then prefer ordinary close "to avoid another
deferred-lifetime obligation". The data show the two closes equivalent in
the candidate's premised case and different in the failure case, in the
direction opposite to the rationale. Resource-free close destroys the main
file immediately under both kinds (`test_join.py` 148–164; report
`main_closes` 1 for all four cases), so no deferred lifetime arises where
the premise holds. With a retained resource, ordinary close returns BUSY and
leaves the handle fully live: `test_join.py` 204–227 has the BUSY-closed
predecessor write 3/2 after a successful seal (`old_worker_write` rc 0 in
the report), and that connection still needs a later `sqlite3_close`
(`probe.c` 173, `final_close_rc` 0) — the same lifetime obligation the
rationale attributes only to close-v2. Close-v2 in the same case marks the
handle an "unusable zombie" per the close contract, which is an API-enforced
initiation fence on that handle; the probe refuses to attempt SQL through a
zombie (`probe.c` 167; note 65 "No subsequent SQL is attempted through the
zombie"), so the distinction was excluded from measurement rather than
found absent. Both kinds hold the zombie's or live connection's locks and
resources until its last handle is released (finding 3). Direction: state
the trade-off both ways — ordinary: OK means destroyed, BUSY means a
fully-live predecessor that must be closed again; v2: OK means destroyed or
an SQL-refusing zombie that still holds locks until its last resource is
released — and re-justify the choice on that basis, or adopt cleanup, then
close-v2, then destruction by resource accounting. If the zombie's refusal
is to be relied on, add one control that attempts SQL on a zombie and
records `SQLITE_MISUSE`. Under the premise at 300–302 this is a defensive
choice either way; the defect is the recorded reason.

### 3. Low — the strongest observation in the retained data, a successfully-returned close-v2 whose zombie still holds the writer lock and blocks the seal, is stated nowhere

`test_join.py` 167–200 parametrise the lock cases over both close kinds;
the report's `test_live_predecessor_blocks_seal[reserved-0-v2-*]` and
`[exclusive-5-v2-*]` entries show `close_rc` 0 with `begin_rc` 5 (and
`predecessor_read` rc 5 for EXCLUSIVE). That is: a predecessor whose close
returned success holds RESERVED or EXCLUSIVE indefinitely, until code the
successor does not control releases its last resource. 189–191 state only
the weak direction ("a lock-free deferred connection can even coexist with
a successful seal"); note rows at 65 and 68–69 say close-v2 returns OK "with
the same resources" and that a "RESERVED predecessor" refuses the seal,
without joining the two facts; 243–247 and the glossary's added sentence
(`CONTEXT.md` 842–843) say a seal proves no destruction, not that a
successful close proves no lock release. k87's exclusion design is the
consumer: a registration that treated a predecessor's successful close as
evidence it no longer blocks writers would be wrong on this build.
Direction: one row in the note's table and one sentence at 189–191.

### 4. Low — "join" is the term this producer, k82, k87 and the spec's bold definition all hinge on, and the glossary does not define it

178 bolds **Join** and gives it a two-part meaning for SQLite connections;
k82's brief says "k84 defines join as actual connection/resource
destruction and exclusion of future worker/callback writes"; k87's Context
says "A successful seal or close cannot implement executor exclusion". The
transaction spec uses the word for streams (325), retained descriptors
(618), native operations (909, 944) and storage writers (407). `CONTEXT.md`
has no entry: the only nearby use is "after joining owned storage and
stream work" inside Local no-attachment retirement (846). The producer
edited the glossary (842–843) and left the term undefined, so the next
session resolves it again from whichever spec it reads first. Direction: a
glossary entry — **Join** (native editor transaction): the owner's
establishment that a preceding worker has finished and that no later
statement or callback can act through it; for a SQLite connection, both
resource destruction and exclusion of future work through the predecessor.
Distinct from close-return success, seal success and process exit. Avoid:
closed, finished, drained.

### 5. Low — "known COMMIT, join incomplete" is routed to the uncertain-outcome route, whose comparison table can re-derive an outcome the owner already holds, and the spec does not say which wins

148 (row 3) says a native owner that knows COMMIT succeeded holds a result
that "is not ambiguity"; 184–185 say to preserve any known COMMIT result
through teardown; 193–195 nonetheless send a close failure after COMMIT down
"the uncertain, sticky-cancellation route". That route's first attempt
(206–208) joins the predecessor — the step that just failed — and its "No
seal attempted yet" row (219) derives `no-commit` or `committed` from image
comparison. Two things are unstated: whether the saved native result is
authoritative over the comparison, and what a disagreement means. The
retained data answer the second: an unjoined predecessor can write after the
seal (finding 2), so a comparison that finds neither expected image is
evidence of an unjoined writer, which 222 already routes to repair. The
conservative outcome is the same either way; the gap is that k83's user
steps and k57's scheduling would read this case as row 4 (outcome unknown)
when it is a join-pending case with a known outcome. Direction: split
"outcome uncertain" from "outcome known, publication blocked by an
incomplete join"; state that the saved result is authoritative and the
comparison is a consistency check whose failure is unjoined-writer evidence.

### 6. Low — four of the eight labelled assertions have no mutation witness, including the two headline claims, and one labelled assertion can pass vacuously with its real guard on the next line

`test_join.py` labels eight assertions (132, 133, 138, 143, 160, 186, 191,
223); `verify_join.py` 114–147 mutates four (132, 138, 186, 143). The two
claims the spec cites at 243–247 — RESERVED refuses the immediate seal
(191, `reserved-seal`) and a successful seal does not exclude a later
old-worker write (223, `old-worker-can-write`) — have never been seen to
fail. 223 asserts the write's return code and counter; a `write` command
that ran no SQL would satisfy it, and only the unlabelled 3/2 read at 224
catches that. The data assertions at 188, 197, 200 and 224 make a vacuous
pass unlikely, which is why this is Low. Direction: two more mutations —
COMMIT in the `reserved` phase (191 then sees `begin_rc` 0) and dropping the
UPDATE in `write` (224 then fails) — and move the label to 224.

### 7. Low — `release()` keeps only the last handle's result and is exercised with one resource per run, so "account for every owned handle" has no instrument shape behind it

`probe.c` 134–142 overwrite `rc` with each subsequent close and exit on a
failed destination close; `retain` (113–132) creates one resource per
`hold`, so `cleanup_rc` is always a single result. 182–184 require cleanup
to "account for every owned handle rather than return after the first
error", and 200–201 say the hook is not the production destructor. The
note's boundary (125–127) covers untested resource states but not
accumulation. A production cleanup of this shape would report only the last
handle's failure. Direction: state the production rule (attempt every
handle, retain every non-OK, any non-OK means not joined) at 182–184, or add
one two-resource case whose first release fails.

### 8. Low — the two instruments measured different SQLite builds and neither note says so

`docs/research/custom-native-storage-commits.md` 42 records Python's linked
SQLite 3.53.4; note 55–57 records `/usr/lib/libsqlite3.dylib` 3.51.0, which
matches the SDK header. The unchanged-storage rerun (note 112–117) is
presented beside the native controls as a separate control; it controls the
Python model on a build Modaliser will not link, while the native controls
are the ones on the build it will. One sentence in each note. The rerun
itself is attested in the k85 log and by unchanged evidence digests, not by
a retained artifact; that is the same shape k81 accepted for k80 and is
acceptable, but say "attested" rather than "reproduces".

### Contested and found sound

- Inventory and report: 30 cases from the parametrisations equal the
  report's entries, all `passed`; `verify_join.py` 102 requires the exact
  expected set and 85 rejects any `error` or `skipped` element, so a control
  failing in setup cannot be credited. `-p no:cacheprovider`,
  `PYTEST_DISABLE_PLUGIN_AUTOLOAD` and `PYTHONDONTWRITEBYTECODE` (64–79)
  keep the baseline run from writing into the measured directory; digests
  are taken before and after (113, 172–173) and per mutant (164–170). The
  retained observations contain no temporary path, PID or elapsed time.
- Mutations: each `old` string is unique in `probe.c` (156) and each marker
  unique in the module (157–158). Traced: ordinary-for-v2 fails at 132 with
  `5 == 0` before 133 runs; the disabled counter passes 133 (`0 == 0`) and
  fails 138; EXCLUSIVE→IMMEDIATE makes the read succeed at 186; ROLLBACK
  keeps 132–140 passing (a retained statement still yields BUSY, cleanup
  and final close succeed) and fails 143 on 0/0. The wrong-line and
  wrong-message checks (168–169) show the matcher can return false.
- Lock attribution: RESERVED is established by a succeeding read plus a
  refused `BEGIN IMMEDIATE`, EXCLUSIVE by a refused read; after join both
  read 0/0 and seal to 1/0 (197–200), so a blanket BUSY cannot pass. The
  setup-PRAGMA rejection (note 42–48) is coherent: a schema-reading PRAGMA
  needs SHARED, which EXCLUSIVE refuses; the revised probes reach the
  measured operation directly (`probe.c` 82, 91) with the durability
  qualification stated at 91, note 47–48 and spec 370–373.
- Liveness and cleanup: `process.poll() is None` before and after each
  foreign probe (183, 193, 220, 242); `joined()` requires exit 0 and empty
  stderr (110–112); the context manager kills only its own child (104).
- Data: committed 1/1 survives BUSY and deferred close (143, 164);
  uncommitted work rolls back to 0/0 at destruction under both kinds; the
  old worker's 3/2 is read from a separate process (224); `write` is refused
  after a deferred or successful close (`probe.c` 167).
- Observer: replaces only the main file's `xClose` (`probe.c` 31–40),
  restores the original table before forwarding (25–26), never gates
  teardown; the plain variants match the observed ones for every lock and
  old-worker case in the report, which is the control 246 and note 77–79
  claim.
- k82 retention, child mapping, k83/k62/k63/k57 boundaries and review
  sequencing: as recorded in the running log.
- ADRs: none added; 397–399 defer a storage ADR to adoption, and the
  ordinary-close choice is reversible inside an unadopted candidate, so it
  fails the three-part test — right not to write one. Seams: the native C
  API seam is separate from the Python model and the Quint abstraction, and
  200–203 name the adapter seam as future work; that is the right count.
- Reconciliation: the glossary sentence (842–843), transaction spec 36–42,
  window-parts 334–337, models README 417–422 and storage-commits note
  173–180 and 198–200 state the same boundary without composing worker
  exclusion into any model.

### Boundary

Nothing here is a keyboard-delivery claim, a runtime lease, a callback
fence, registration, an epoch transition, an implementation plan or a
custom-editor waiver. k86 keeps format and peak bounds; k87 keeps
enrollment, exclusion, callback correlation and publication; k83 keeps
rollover, discharge, user steps and epoch repair; k62 and k63 keep native
quiescence and command confinement; k55 and k57 keep the actual companion
binding and keyboard acceptance. Findings 1–8 warrant integration before
k86 and k87 read the join contract.
