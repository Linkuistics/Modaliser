# Native SQLite connection join

The [storage candidate](../specs/vscode-native-editor-storage.md#resolving-an-uncertain-operation-and-its-seals)
requires connection destruction and exclusion of future predecessor work before
publishing resolution. These native controls establish why those are separate
requirements. They do not enroll a store or implement an executor lease.

## Contract and instrument

SQLite's [close contract](https://www.sqlite.org/c3ref/close.html) distinguishes
BUSY, successful destruction and successful deferred close. The candidate keeps
explicit resource teardown followed by ordinary close: a close-v2 return would
otherwise add a lifetime that still needs accounting. A failed close cannot
undo an earlier COMMIT. Cancellation and retained ownership survive a failed
join; a native saved result survives delayed Scheme notification.

The [C probe](custom-native-storage-join-evidence/probe.c) opens a temporary
rollback-journal database with one revision/value row. Its predecessor attempts
ordinary or deferred close while holding an unstepped statement, read-only BLOB
handle or initialized, unstepped backup **source**. Each resource is tested
separately, before and after a completed COMMIT. Resource-free closes supply
positive destruction controls. The backup destination is an owned memory database.

The main-file observer obtains the file through
[SQLITE_FCNTL_FILE_POINTER](https://www.sqlite.org/c3ref/c_fcntl_begin_atomic_write.html).
It copies the file's method table, replaces only xClose, restores the original
table and forwards the original close and its result. It counts completed calls
on the main file, not journal closes or every SQLite allocation. No destruction
is inferred merely from a successful close-v2 call. Resource cleanup and the
native API result complete the interpretation of that observation; the counter
alone is not a runtime join certificate. It never controls teardown or SQL issue.

The [test driver](custom-native-storage-join-evidence/test_join.py) starts an
owned predecessor, waits for its flushed close-result observation, and launches
separate native processes to read or seal. An immediate seal increments the
revision while preserving the value. The predecessor stays alive until an
explicit pipe command releases its resource. Its final observation precedes a
checked normal exit. Five-second I/O bounds fail the experiment; they never
stand in for a successful join. On test failure, cleanup kills only that owned
child. No process on the user's desktop is addressed.

The predecessor uses synchronous EXTRA and fullfsync on a DELETE fixture.
The read/seal probes use the connection's default synchronization and no
schema-reading setup PRAGMA before the measured operation. This is deliberate:
the first EXCLUSIVE run failed on the setup PRAGMA with BUSY before reaching
the read. That run was rejected as evidence for the intended SQL boundary.
The revised instrument measures read and BEGIN IMMEDIATE directly. It makes
no new flush, durability, full-format or power-loss claim.

## Results

The retained [report](custom-native-storage-join-evidence/verification.json)
contains 30 named passing cases, their native observations and four
assertion-specific mutation controls. It records source digests before/after,
Python 3.14.7, macOS 26.6.2 on arm64, Apple clang 21.0.0, the native library
path `/usr/lib/libsqlite3.dylib`, its reported SQLite 3.51.0 source ID and the
`unix` VFS. The source ID and OS identify the measured runtime; they are not a
digest of Apple's dyld shared cache or proof of future Modaliser linkage.
A second run reproduces every named observation and mutation, and the complete
report byte for byte, with all four measured subject digests unchanged.

| Observation | Consequence for the candidate |
|---|---|
| Ordinary close returns BUSY with each retained resource; main xClose has not run. | Failed close leaves a predecessor to join, even after COMMIT. |
| Close-v2 returns OK with the same resources; main xClose runs only after cleanup. | Return-code success alone cannot discharge resource lifetime. No subsequent SQL is attempted through the zombie. |
| Resource-free ordinary/v2 close runs main xClose immediately. | The observer can see actual closure; it does not always report zero. |
| Uncommitted revision/value 1 reopens as 0/0 after teardown; committed 1/1 remains 1/1 despite failed/deferred close. | Teardown rolls back the pending transaction, while committed data remains committed. |
| RESERVED predecessor allows the old 0/0 read but refuses the immediate seal with BUSY. | Readable old data cannot substitute for the mandatory writer check. |
| EXCLUSIVE predecessor refuses both read and immediate seal with BUSY. | Resolution cannot consume an image while this predecessor holds the lock. |
| After teardown, both lock cases read 0/0 and seal to revision 1 with value 0. | A blanket BUSY result cannot pass these controls. |
| A committed lock-free live connection permits sealing to 2/1, then itself writes 3/2. This also works after its ordinary close returned BUSY. | Successful sealing does not exclude future old-worker writes. |
| A committed lock-free zombie permits sealing before main-file destruction; cleanup later closes it. | A seal cannot prove even SQLite resource destruction. |

These lock observations agree with SQLite's
[rollback-locking contract](https://www.sqlite.org/lockingv3.html). RESERVED can
coexist with readers but excludes another writer; EXCLUSIVE excludes readers
as well. Both lock cases and the future old-worker write are repeated without
the main-file observer, with the same expected SQL results. The fixture thus
contests the observer's effect on the specific locking claims it supports.

## Reproduction and controls

From the repository root, with macOS's C toolchain, native SQLite development
headers, Python 3.14 and pytest (9.0.3 in this run):

```sh
python3 docs/research/custom-native-storage-join-evidence/verify_join.py
```

The [verifier](custom-native-storage-join-evidence/verify_join.py) compiles the
probe with warnings as errors in a private temporary directory. It requires
the exact intended testcase set, normal collection and no skips/setup errors.
Each mutation compiles a private source copy and must fail its named assertion,
with both the expected failure text and source location. An unrelated failure
or wrong line is rejected. Measured C/Python/configuration files are hashed
before and after each run, including every mutated copy. There are no elapsed
times, temporary paths or process IDs in the retained observations.

| Mutation | Required failure |
|---|---|
| Substitute ordinary close for close-v2. | Native return code is BUSY instead of the expected deferred OK. |
| Disable the main-close counter. | Last-resource cleanup fails the observed-destruction assertion. |
| Weaken the EXCLUSIVE predecessor to RESERVED. | The read succeeds where EXCLUSIVE must refuse it. |
| Roll back the committed fixture. | Reopening reports 0/0 instead of the committed 1/1. |

These mutate the characterization instrument, not production code. They show
that its claimed distinctions can fail for their named reasons. The unmodified
instrument supplies the observations about real SQLite. The database's revision
and value stand for the before/after distinction; it is not the complete framed
transaction encoding or the storage model's whole obligation image.

The existing [storage verifier](custom-native-storage-commits.md) is a separate
control, run unchanged in a private copy. Its transition rules, retained results
and abstract worker-exclusion premise are not merged into this native probe.
That rerun passes its 73 cases and 24 mutation controls and reproduces the
retained report byte for byte. Its model, tests, verifier, configuration and
report digests remain unchanged.

## Remaining boundary

No Modaliser runtime or Scheme notification queue participates. The live
old-worker write is an explicit controlled pipe command, not a stale callback
test. Enrollment still owes registration-based exclusion, lock/store replacement
with surviving descriptors, and exact runtime/key/operation/seal correlation.
The candidate's resource teardown must also be tested at its actual native
adapter; these resource representatives do not cover every statement/BLOB/backup
state, destructor error, or SQLite build. No xClose I/O failure is injected.

Successful native connection destruction plus process exit in a fixture does
not establish completion of an issued AX effect or physical workbench command.
No peer socket, accessibility call, GUI, host install, reboot or power-loss
experiment runs here. Complete format/peak bounds, initial publication,
all-marker loss, routine boot rollover and actionable damaged-store repair
remain explicit design work. Ordinary open still cannot create empty state.

Graph startup refused an incompatible active generation; no graph project,
generation or coverage was available. Source fallback was bounded to the cited
storage/model artifacts and contract summaries. No repository-wide absence or
structural claim follows. The existing ADR set remains current: this clarifies
an unadopted candidate rather than making a hard-to-reverse architecture choice.
