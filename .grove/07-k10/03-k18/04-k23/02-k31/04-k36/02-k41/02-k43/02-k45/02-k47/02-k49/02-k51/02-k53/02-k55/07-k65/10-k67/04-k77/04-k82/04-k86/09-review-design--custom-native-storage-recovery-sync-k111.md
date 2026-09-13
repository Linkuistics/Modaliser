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
