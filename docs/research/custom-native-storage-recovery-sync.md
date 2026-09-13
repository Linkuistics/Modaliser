# Native storage recovery synchronization

The [storage candidate](../specs/vscode-native-editor-storage.md#recovery-synchronization)
uses a host-owned forwarding VFS to enforce file and directory synchronization
before accepting recovered state or allowing later commits. The native controls
establish the pragma gap, the added call ordering and refusal after injected
failures. They do not establish physical persistence across power loss or adopt
the candidate runtime.

## Library and source basis

The [source record](custom-native-storage-recovery-sync-evidence/source_record.json)
pins the measured Apple library separately from inspected upstream files. The
probe links with `-lsqlite3`, and `dladdr` identifies
`/usr/lib/libsqlite3.dylib`: SQLite 3.51.0, source ID
`2025-06-12 13:14:41 f0ca7bba1c5e232e5d279fad6338121ab55af0c8c68c84cdfb18ba5114dcaapl`,
unix VFS, `DEFAULT_SYNCHRONOUS=2`. That is Apple's modified source identity;
upstream's version-3.51.0 files are explanatory source, not those compiled bytes.
The [Python reader](custom-native-storage-encoding.md#recovered-state-reader)
instead runs SQLite 3.53.4. Neither library substitutes for the other's evidence.

Upstream's [pragma definitions](https://raw.githubusercontent.com/sqlite/sqlite/version-3.51.0/tool/mkpragmatab.tcl)
give synchronous/journal_mode the NeedSchema flag, while fullfsync is a flag
pragma. Its [dispatcher](https://raw.githubusercontent.com/sqlite/sqlite/version-3.51.0/src/pragma.c)
loads schema first and refuses synchronous assignment inside a transaction.
The [pager](https://raw.githubusercontent.com/sqlite/sqlite/version-3.51.0/src/pager.c)
syncs a hot journal with NORMAL before playback, selects main sync flags from
fullfsync, and passes extraSync to journal deletion. The native controls below
measure the resulting calls in Apple's library; they do not infer its behavior
solely from those upstream branches.

Upstream's [unix implementation](https://raw.githubusercontent.com/sqlite/sqlite/version-3.51.0/src/os_unix.c)
can fall back from failed F_FULLFSYNC to fsync, ignores some journal-directory
sync failures, and requests ordinary directory synchronization for EXTRA unlink.
The native forwarding observer does not intercept those internal syscalls.
Thus a successful base xSync, or a FULL flag, is not evidence that Apple's
internal stronger flush succeeded. The candidate performs an additional direct
F_FULLFSYNC and checks that exact result, independently of any base fallback.

SQLite supports [VFS shims](https://www.sqlite.org/vfs.html#vfs_shims), explicitly
selected per connection, and documents its
[file synchronization methods](https://www.sqlite.org/c3ref/io_methods.html).
Apple's [fcntl contract](https://developer.apple.com/library/archive/documentation/System/Conceptual/ManPages_iPhoneOS/man2/fcntl.2.html)
describes F_FULLFSYNC as filesystem synchronization followed by a device-flush
request. Its archived filesystem list predates APFS; the current experiment's
successful APFS calls are runtime observations, not an update to that document.
Apple also describes the
[limits of forced persistence](https://developer.apple.com/documentation/xcode/reducing-disk-writes)
on iOS. No API return here is promoted to a measured power-loss guarantee on
macOS, and no direct error is downgraded to a weaker flush.

## Instrument

The [C probe](custom-native-storage-recovery-sync-evidence/probe.c) wraps the
native unix VFS and forwards xOpen, xSync, xWrite, xClose and xDelete. It records
sync flags, deletion's syncDir flag and their returned results, and adds direct
file/directory F_FULLFSYNC calls in its `strict` profile. Other methods retain
the underlying VFS behavior. `stock-off` and `stock-on` only observe native calls,
with fullfsync respectively off/on; `plain` uses the unwrapped native VFS.
Recovery is independently triggered by a header read, synchronous assignment or
journal_mode assignment. The latter two run outside BEGIN. The test also attempts
synchronous assignment inside a transaction and checks its refusal.

Every fixture lives in a new owned temporary directory. A child initializes a
4096-byte-page DELETE database with a revision and 20,000-byte payload, then a
separate child begins an uncommitted update, sets cache_size=1, changes page-one
metadata and forces spill with sqlite3_db_cacheflush. That writer exits only
itself. Tests require changed main bytes and a journal with valid magic and a
positive, non-sentinel record count. Original/crashed/journal hashes and lengths
are recorded. Recovery must restore the complete original main bytes, not just
one selected value. The minimal schema is deliberately different from the
production candidate's fixed image: these are pager/synchronization controls.

The strict experiment retains one extra descriptor for each opened main/journal,
and one directory descriptor. It closes a file observer descriptor only after
forwarding that file's SQLite close, and owns only one connection per process.
It does not prove production descriptor identity, lock-path exclusion, callback
fencing or safe multiconnection cleanup. The deployment must bind those handles
to SQLite's actual inodes and preserve the reader's same-inode close restriction.
No host database, editor, GUI or reboot is a fixture.

## Observations and controls

The [frozen report](custom-native-storage-recovery-sync-evidence/verification.json)
contains each named case, native event sequence, fixture hashes, compiler and
runtime identity, subject digests before/after, and each mutation's exact case,
assertion and failure location.

| Control | Observation |
|---|---|
| Three recovery triggers, fullfsync off/on | All recover the original image. Journal xSync requests NORMAL (2) in every case; main xSync requests NORMAL off and FULL (3) on. Every recovery unlink has syncDir=0. Synchronous assignment reports EXTRA afterward, proving that the final setting is not the earlier recovery setting. Inside-transaction assignment returns SQLITE_ERROR. |
| Strict recovery order | Direct journal and journal-directory flushes precede observed main writes; direct main synchronization and a second pre-delete main flush precede unlink; direct directory synchronization follows unlink. Every direct call returns success on the recorded local APFS filesystem. Truncation is not observed by this instrument; the pre-playback placement is also supported by the inspected pager source. |
| Unwrapped native recovery | The plain VFS produces no observer events and still restores the original bytes. The shim is not what supplies SQLite's rollback algorithm. |
| Failed strict calls | At journal, journal-directory, main, pre-delete, delete-directory, entry-main and entry-directory, both a simulated pre-call EIO and failure reported after a real successful call refuse acceptance and prevent a later application commit. Each fresh explicit retry restores/retains the original image. |
| Process interruption | Owned processes exit after each of those seven call sites and immediately after unlink. None publishes an accepted result. New processes re-enter with the strict profile and recover the original image. These are process exits between callbacks, not power cuts or kills inside a device flush. |
| Cold entry | With no journal callbacks, direct entry-main and entry-directory synchronization still run. Pre-call and lost-result entry failures publish no snapshot and succeed only on a fresh attempt. |
| Refused format | A recovered wrong application ID refuses application work after synchronizing playback. Injected unlink-directory failures remain I/O/recovery pending, not a successful format-only refusal. A later strict attempt completes synchronization but continues refusing that format. This is one post-playback refusal boundary, not complete format validation. |
| Subsequent commit | A separate revision-changing transaction begins after the entry-directory barrier. Its EXTRA unlink requests syncDir=1, and the strict policy remains active. Reopening observes the later revision. This is neither an implemented seal nor a composed obligation transition. |
| Resurrected old journal | After strict recovery and a successful later commit, deliberately replacing the absent journal with saved old bytes makes SQLite replay the old revision over the newer one. This is a controlled stale-file attack, not an observed power-loss event or something the flush policy can defeat after arbitrary outside replacement. It establishes why durable unlink and path exclusion matter. |

The failure seam has three meanings: `before-…` substitutes EIO without calling
F_FULLFSYNC; `after-…` makes the real successful call but returns an error to
simulate an untrusted/lost result; `stop-…` exits the owned process after the
real call. Event rows distinguish the actual call result from the final SQLite
refusal and retained failure latch. No experiment makes the kernel produce a
real disk failure, and forwarded base xSync/xDelete error paths are not separately
fault-injected. SQLite cleanup may perform further I/O after failure; the failed
attempt cannot start a later application transaction or publish acceptance.

Six isolated mutation controls remove the journal-directory barrier, unlink-
directory barrier, cold-entry barrier, error enforcement for snapshot publication,
error enforcement for later commits, and the stale-journal injection respectively.
Each must fail at its own named assertion. The two error controls cover different
consequences of the same failure latch. They do not prove every ordering edge:
for example, the redundant pre-delete main flush is conservative and has no
independent crash discriminator here. The verifier rejects wrong assertion lines
and unrelated messages, including on multiline assertions via their parsed start.

## Reproduce and retained boundary

Use the repository's Python 3.14 with pytest, the macOS C toolchain, Ruff and uv:

```sh
python3 docs/research/custom-native-storage-recovery-sync-evidence/verify_sync.py
ruff check --select E,F,I,UP,B --ignore E501 docs/research/custom-native-storage-recovery-sync-evidence
ruff format --check --line-length 100 docs/research/custom-native-storage-recovery-sync-evidence
python3 -c 'import subprocess,sys; subprocess.run(["uvx", "pyright", "--pythonpath", sys.executable, "--project", "docs/research/custom-native-storage-recovery-sync-evidence/pyrightconfig.json"], check=True)'
```

The verifier builds each C subject with warnings as errors, runs the exact named
case set and every isolated mutation, and freezes all five files it reads. It
pins the native identity from source_record.json, but does not download source
or rebuild Apple's library. The source record is independently hash-checked when
researched. SQLite journal seeds vary between fixture creations, so fixture hashes
identify each run; identical cross-run hashes are not claimed.

The chosen boundary, failure/retry rules and alternatives live in the current
storage spec. A successful recovery entry barrier is distinct from validation,
an application COMMIT, a resolution seal, historical freshness and native-effect
retirement. An already weakened storage history cannot be certified by flushing
its current image. The previous ownership models keep their conditional durable-
publication premise; they cannot answer an OS-flush question, and no new ownership
state machine is implied by these call-order controls.

Allocation must consume this profile and price journal admission/playback,
schema/pager workspace, extra descriptors/flushes and all original/current-seal
image pairs. Publication retains exact-inode/directory binding, runtime and
callback exclusion and atomic enrollment. Boot/repair retains unavailable flush
capability, refused-header salvage with adequate journal data, unknown history,
cross-boot release and interrupted justified epoch transitions. A failed barrier
grants no silent reset or permanent-refusal waiver. Native, command and actual
companion acceptance remain independent. The producer's required separate review
and any integration precede allocation; no storage ADR or deployment is adopted.
