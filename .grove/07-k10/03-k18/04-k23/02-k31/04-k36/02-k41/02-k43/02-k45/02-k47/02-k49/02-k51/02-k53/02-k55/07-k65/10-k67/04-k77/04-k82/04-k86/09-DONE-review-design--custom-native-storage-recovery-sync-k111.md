# custom-native-storage-recovery-sync-k111

**Reviews:** custom-native-storage-recovery-sync-k110

## Goal
Contest the recovery synchronization candidate and its evidence before
custom-native-storage-allocation-k91 consumes the selected deployment profile.

## Context
Read the producer's committed decisions and current artifacts: the storage
spec's recovery synchronization, decode, failure/resolution and boot sections;
CONTEXT.md's Recovery entry barrier; the recovery-sync research note and its
probe.c, test_sync.py, verify_sync.py, source_record.json and verification.json.
The encoding research note retains the independent Python reader boundary.
k83 and k91 carry the changed boot/repair and resource handoffs. The prior reader
review/integration are custom-native-storage-read-validation-k108/k109.

## Done when
- Independently contest actual-library versus source attribution: Apple 3.51.0,
  upstream 3.51.0 and Python-linked 3.53.4 are distinct. Verify native journal/main
  xSync flags, syncDir and pragma-trigger behavior; source fallback is not observed
  Apple syscall behavior. A successful direct F_FULLFSYNC is not a power-loss or
  directory-persistence measurement. Assess whether the chosen supported VFS
  boundary states every remaining platform premise precisely enough to consume.
- Attack journal-content/name-before-playback, main-before-unlink and
  directory-after-unlink ordering, cold entry, setup before open, refused-format
  paths and recovery/commit/seal composition. Look for stale rollback replay
  across later commits and process/power failure, including after a barrier
  failed or completed with an untrusted result. Present-day flushing must never
  certify already weakened history, earlier-boot Partial/Waiter or native debt.
- Contest failure propagation and ownership: no accepted image or new application
  transaction, seal, attachment or dependent effect may overtake failed recovery.
  Cleanup may mutate files but cannot clear the failure. Retry joins old workers,
  preserves known COMMIT outcomes and original/current-seal pairs, and restarts
  full validation/barriers. No timeout, lost callback or absent journal is a join,
  native witness, seal, reset authority or permanent-refusal waiver.
- Inspect the forwarding instrument and its native calls, exact subject hashes,
  39 named cases and six assertion-specific mutation controls. Contest fixture
  hotness, full recovered-byte comparisons, after-call versus actual kernel
  failures and process exits versus power cuts. The minimal schema, unobserved
  truncation, conservative pre-delete flush and untested base-I/O failures must
  remain visible limits. Check that every control dies for its claimed assertion,
  not a fixture, compiler, setup or line-matching error.
- Verify the descriptor/exclusion and allocation/repair handoffs stay explicit:
  the extra descriptors must bind the exact inodes and directory, no main-inode
  close may cancel SQLite locks, and an owned-path experiment is not k87's lease.
  k91 retains all peak journal/pager/schema/image-pair bounds and full native reader
  acceptance. k83 retains actionable rollover, unknown history, persistent flush
  unavailability and repair with/without original journal coverage.
- Record actionable findings against the producer artifact. If integration is
  warranted, insert its same-stem integrate-review-design immediately before
  the first later sibling with live work (currently k91), carrying this review's
  handle. Allocation must follow that integration. No implementation planning.

## Notes
Inspection-only review, no in-session reviewer or producer fixes. Owned temporary
files/headless children only; no host database, installation, GUI or reboot.
k87 retains registration/publication/runtime/path/callback exclusion; k83 boot
and repair; k62/k63/k55/k57 native, command and actual-companion acceptance.
No parent closes or storage ADR is earned from this bounded profile alone.

## Findings

Read against commit b1e0315 (custom-native-storage-recovery-sync-k110); the
working copy is that commit's empty child after the Grove 21 migration commit,
so every anchor is into the current tree. Findings only; no artifact was
changed and nothing was built, run or linted. Material findings first.

Verified independently before contesting: the four upstream version-3.51.0
files were fetched and their digests equal `source_record.json`, and each cited
range says what the record says (`fullfsync` is a FLAG pragma with no
NeedSchema; `journal_mode` and `synchronous` carry NeedSchema; the dispatcher
loads schema before any NeedSchema pragma and refuses `synchronous` assignment
when autocommit is off; `pagerSyncHotJournal` syncs with a hard-coded NORMAL
before `pager_playback`, so truncation follows it; `extraSync` is set only for
EXTRA and is what DELETE passes to `xDelete`; `full_fsync` falls back from a
failed F_FULLFSYNC to `fsync`, `unixSync` ignores directory-sync failure, and
`unixDelete` syncs the directory with plain `fsync` only when asked). The
system `sqlite3` reports exactly the pinned Apple 3.51.0 source ID and Python's
module reports 3.53.4. The five frozen subject digests equal the committed
files, before equals after, the encoding report's contract digests equal the
current spec, glossary and note, all 39 named cases passed, and each of the six
mutations fails at the parsed start line of its marked assertion
(`test_sync.py:131, 138, 176, 219, 232, 297`) with the wrong-line and
wrong-message controls rejected. The spec's flag, syncDir and pragma-trigger
statements are the recorded native event rows, not source inference.

1. **Material — "never silently select a weaker profile" has no detector.**
   `docs/research/rejected-native-editor-storage.md:637-641` requires the pinned
   ordering to be re-established if the library, VFS, filesystem or adapter
   changes and forbids silently selecting a weaker profile, but the design
   specifies no runtime check of the profile it depends on. Nothing compares
   the linked library's source ID with the pinned record (the probe's own
   `test_build_identity`, `test_sync.py:80`, is the cheap model), nothing checks
   the store's filesystem type or locality (the probe prints `f_fstypename`,
   `probe.c:215`, and no case asserts it, so the note's "recorded local APFS
   filesystem", `custom-native-storage-recovery-sync.md:92`, is recorded but
   never checked and a run elsewhere would freeze the same report), and nothing
   distinguishes a volume where F_FULLFSYNC returns success without the
   directory-persistence premise. A macOS update replacing the system SQLite,
   or a store under a home directory on SMB or exFAT, is indistinguishable from
   the pinned profile until a call fails, and a call that succeeds on the wrong
   profile is exactly the silent weaker selection the sentence forbids. State
   the checks as part of policy installation (source-ID equality with the
   pinned record, `fstatfs` type and `MNT_LOCAL`, one probing directory
   F_FULLFSYNC at install), route their failure into the recovery/repair
   disposition, and hand the acceptable-mount decision explicitly to k83/k87.
   The deployment-acceptance sentence at `:490` is release-time; this is its
   runtime half.

2. **Material — a strict-call failure inside an application commit or seal is
   unexercised and unlisted as a limit.** The composition claim at `:635-637`
   has one positive control (`test_subsequent_commit_follows_barrier`,
   `test_sync.py:268`). Every injected fault fires at the first site match with
   no phase qualifier (`probe.c:57-71`), and all seven sites are reached during
   recovery before the commit phase, so the fourteen `operation="commit"`
   failure cases (`test_sync.py:168-173`) and the `later-commit` mutation show a
   recovery failure blocking a later commit, never a failure inside the commit.
   That is the path that produces the one new outcome this design introduces:
   COMMIT reports `SQLITE_IOERR_DELETE` after the unlink succeeded and the
   directory flush failed, leaving the transaction committed in the in-memory
   filesystem with uncertain durability. The spec routes it correctly in prose
   (the new first row of the failure table at `:785`, then "COMMIT error … any
   uncertain outcome" → re-enter, compare pairs), but the note's limit list
   (`custom-native-storage-recovery-sync.md:101-108`) omits it, and the frozen
   report cannot show that the failure latch, SQLite's ERROR-state cleanup (no
   in-process rollback; a hot or already-unlinked journal left for the next
   entry) and the resolver's classification compose. A phase-qualified fault
   name is a small probe change; at minimum the limit must be visible.

3. **Moderate — the exact-inode binding requirement forbids the only supported
   mechanism without naming an admissible one.** `:645-652` requires every
   synchronization descriptor to be bound to "the exact main/journal inode used
   by SQLite" and says "A second open by pathname alone is not the deployment
   binding proof". A forwarding shim never sees SQLite's descriptor: the unix
   file structure is not API, no file-control returns the descriptor, and the
   only supported identity check is `SQLITE_FCNTL_HAS_MOVED`, for the main
   database only. The probe itself opens by pathname (`probe.c:125`). Either
   restate the requirement as the verifiable property (open by path inside
   k87's exclusion window, `fstat`/`stat` dev+ino equality at open, `HAS_MOVED`
   on the main before each barrier), or select a shim that owns the descriptors
   (a complete VFS rather than a forwarder) and price it. As written, k87
   inherits a sentence it cannot satisfy and cannot know it has satisfied.

4. **Minor — the cost is structural in the observations but unstated, and two
   flushes per commit are redundant by construction.** The recorded rows fix
   the count: a hot recovery issues six direct F_FULLFSYNCs plus two for the
   entry barrier (redundant on that path, since delete-directory has just run);
   a cold entry issues two; a commit issues seven direct calls (journal and
   directory twice, because SQLite syncs the journal once after the page
   records and once DATAONLY after the record count; main; pre-delete main;
   delete-directory) plus three internal F_FULLFSYNCs from `fullfsync=ON` that
   the direct call immediately repeats on the same inode. The spec declares the
   pre-delete flush deliberate (`:629-631`) but says nothing about the second
   journal-directory flush per commit (the base VFS's own DIRSYNC is one-time
   for exactly this reason, `os_unix.c:3935-3947`) or about keeping `fullfsync`
   on under a policy whose checked call is the direct one (`:637`). "No latency
   bound is inferred" (`:724`) leaves k91 and the human without a number for a
   design that trades every transition's latency, and one selection is several
   transitions. State the per-operation counts as a structural fact and justify
   or drop the redundant calls.

5. **Minor — the shim contract is silent on file kinds other than main and
   journal, and the probe aborts on them.** `probe.c:119` aborts on any open
   that is not MAIN_DB or MAIN_JOURNAL with a name, so "Forward the underlying
   locking and I/O" (`:615-616`) is unexercised for a statement sub-journal
   spill (`pager.c:4516-4526`, a VFS file once it exceeds the spill threshold),
   a temp journal or a temp database. Whether the candidate's conditional
   single-row UPDATE ever opens one is a statement/library property the adapter
   must pin (k91). State the rule for those opens (forward with no barrier,
   refuse, or bound them out) rather than leave it to the abort.

6. **Minor — the quality-check claim is unfrozen.** k110's log records Ruff,
   format and strict Pyright passing and the note's Reproduce section lists the
   commands, but `verification.json` carries no record of them (contrast
   `quality_checks` in the encoding report), so the frozen report cannot show
   they ran on the frozen subjects.

7. **Minor — the profile identity is unrecorded in the store.** "Every
   participating operation must use the policy from enrollment onward" and
   "cannot retroactively certify a store whose earlier accepted Bind, promotion
   or Arm used weaker or unknown persistence" (`:641-644`) have no durable fact
   to check against: format 4 and receipt version 1 are unchanged and k87's
   registration carries no synchronization-profile identity, so a later profile
   revision or a store touched by a non-policy reader cannot be told apart from
   a policy-covered one. Record the profile identity in the registration (not
   the image) so the sentence is checkable and a future change has a hook.

8. Trivia: `:991` "The enforced synchronization boundary are prerequisites"
   (number agreement after the edit); the note's `dladdr` path is a dyld-cache
   image name rather than a file on disk on this OS, so a runtime identity check
   (finding 1) should compare the source ID, not the path.

Assessed and not findings: the separation of Apple 3.51.0, upstream 3.51.0 and
Python-linked 3.53.4 throughout the spec and note; the journal-name-before-
playback, main-before-unlink and directory-after-unlink ordering (the base VFS
does no directory sync for a journal opened without CREATE, so the strict
journal-directory barrier is the only one on the recovery path, and truncation
follows the hot-journal sync in the pinned source); the cold-entry and
refused-format paths and their failure cases; the retry and latch semantics (a
poisoned latch refuses every deletion path, so the hot journal survives for the
next entry, and a retry is a fresh worker with a fresh latch); SQLite's
ERROR-state handling of a mid-commit strict failure as consistent with the
spec's re-entry rule; the `ignore-error-later-commit` control, which reaches its
named assertion only because the commit branch's `poisoned` check sits outside
the `#ifdef` — correct, but worth a comment; fixture hotness (magic,
`0 < nRec < 0xFFFFFFFF`, changed main bytes) and full recovered-byte comparison
in every recovery case; the process-exit-versus-power-cut and after-call-
versus-kernel-failure distinctions, stated correctly everywhere; the
stale-journal control as a deliberate fault; the k83/k91/k87 handoff wording;
the glossary entry; and the ADR stance (no storage ADR while unadopted),
unchanged from k108's assessment.

## Decisions (running log)

- Bootstrapped from the mandate; kind `review-design`. The producer's commit
  was read by handle and compared with the working tree, its empty child.
  Graph tooling was unavailable; bounded source reads instead. No in-session
  reviewer: a review spends none. No test, build, lint or probe run.
- The pinned source claims were verified by fetching the four upstream
  version-3.51.0 files to the scratchpad and comparing digests and cited
  ranges; the native identity by `sqlite3 --version` and the Python-linked
  version by import. Inspection, not a build or a test.
- Findings 1 through 3 are worth acting on and 4 through 7 are cheap, so an
  integration is cut with the bare stem, carrying this review's handle and not
  the findings. The first later sibling in k86 with live work is the allocation
  design k91, so the integration is inserted ahead of it. k86 and all
  ancestors stay live; this retirement triggers no parent close.
