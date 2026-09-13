# custom-native-storage-recovery-sync-k110

## Goal
Resolve recovery synchronization before accepting a recovered image or issuing
subsequent storage/native work, using the actual intended library profile.

## Context
Integration custom-native-storage-read-validation-k109 externalises the
synchronization gap from review k108. Read their committed decisions and the
storage spec's recovery synchronization requirement. reader_source.json pins
verified SQLite branches; Python reader controls are not Apple adapter evidence.

## Done when
- Establish the recovery path's effective safety level, fullfsync and journal
  deletion behavior on the intended deployed library. Account for pragma schema
  initialization occurring before synchronous/journal_mode configuration, and
  the ban on changing synchronous inside a transaction.
- Choose a concrete supported recovery durability boundary and justify it against
  alternatives (for example host-managed synchronization or a different explicitly
  costed deployment profile). Define what can proceed before/after it, including
  refused format reads, subsequent commits, seals, dependent native work and
  restart. Do not claim a later EXTRA pragma retroactively covers playback.
- Define failed/ambiguous barrier, interruption and retry handling under the
  existing runtime/path exclusion premise. Contest journal resurrection and
  possible stale rollback replay across later commits and power loss; preserve
  unknown obligations. Separate source, instrumented sync calls and actual
  platform durability evidence. No silent reset or indefinite-refusal waiver.
- Reconcile the storage candidate, reader evidence and k83/k91 handoffs. Add a
  same-stem review-design after this producer and sequence it and any integration
  before custom-native-storage-allocation-k91 consumes the profile. No in-session
  reviewer substitutes for that required tree review.

## Boundaries
k91 retains peak journal, allocation and image-pair bounds; k87 registration,
publication and runtime/path exclusion; k83 boot/repair policy; k62/k63 and
k55/k57 native, command and actual-companion acceptance. Owned temporary files
and headless processes only; any required GUI uses an owned TestAnyware clone.
No implementation planning, host database, installation or requested host reboot.

## Decisions (running log)

- Verify-tier graph startup and coverage both refuse the incompatible active
  generation; no project, generation or coverage is established. Use bounded
  source reads of the named reader and native-join instruments, without stopping
  other sessions. The working copy begins empty after k109.
- The intended native library is Apple's /usr/lib/libsqlite3.dylib, reporting
  SQLite 3.51.0 with DEFAULT_SYNCHRONOUS=2 and fullfsync initially off. Keep its
  observations separate from the Python-linked 3.53.4 reader. A setting read is
  not a recovery-free operation. Measure recovery through a forwarding VFS and
  owned hot journals before selecting the synchronization boundary.
- Route this question to native call-order and failure controls: the existing
  ownership abstractions assume durable publication and cannot establish OS
  flush behavior. No production bridge or new ownership model is implied.
  The required tree review owns the adversarial read; no in-session reviewer.
- The native forwarding probe confirms that fullfsync=ON still leaves the hot
  journal xSync at NORMAL, upgrades the main xSync to FULL, and deletes with
  syncDir=0 even when synchronous=EXTRA is the recovery-triggering pragma.
  Choose a host-enforced VFS synchronization boundary on the Apple unix/APFS
  profile, active before open and shared by recovery and application commits.
  Direct F_FULLFSYNC failures are never downgraded to fsync success. Preserve the
  existing format/order, runtime/path exclusion and boot-policy prerequisites.
- A post-read directory flush alone is rejected: it cannot enforce successful
  journal and main synchronization before SQLite modifies pages or unlinks the
  journal, nor expose a weaker fallback as a failed strict flush. The candidate
  enforces journal contents/name before playback, main contents before unlink,
  and directory durability after unlink; an entry barrier also covers cold opens
  and a predecessor that died after unlink. This costs extra flushes and retained
  descriptors, explicitly handed to allocation, without a new epoch or format.
- Resumed after the Grove 21 migration on an empty working copy. The committed
  native probe passes all 34 cases on the same Apple library. Graph startup and
  coverage still refuse; no indexed generation is claimed. Freeze source/runtime
  identity and assertion-specific mutation controls before publishing the result.
- Recovery entry barrier names the separate main/directory synchronization on
  every joined entry, including cold reads and successful playback followed by
  format refusal. It cannot certify historical freshness, repair an already lost
  Bind, replace a resolution seal, or discharge native obligations. Any failed or
  ambiguous barrier fences later reads, commits, seals and dependent work until a
  joined complete retry succeeds; stale history still takes independent repair.
- The completed profile preserves format 4 and receipt version 1, adds no
  ownership-model transition, and uses the same strict synchronization policy for
  recovery, subsequent commits and seals. Its supported VFS/API choice remains a
  reversible candidate; no storage ADR or runtime adoption is earned. The spec
  and glossary distinguish entry synchronization, validation, seal publication,
  historical freshness and native retirement. k83/k91 and the k86 brief carry the
  explicit repair/resource handoffs; k87 retains exact descriptor/path exclusion.
- The frozen native verifier passes 39 named cases and six assertion-specific
  mutations; Ruff lint/format and strict Pyright pass with the test interpreter.
  Five new cases add native identity, failed cold-entry publication and failed
  synchronization after format refusal. All 34 original cases remain. Mutation
  attribution uses parsed assertion starts after formatting; wrong-line and
  unrelated-message controls refuse. Source hashes and runtime identity are
  pinned separately; there is no source-equivalence or physical power-loss claim.
- Re-freezing the unchanged encoding/reader instruments against the reconciled
  contract passes 374 cases and 71 isolated mutations with subjects unchanged.
  Their read/order model still implements no native flush policy. The required
  same-stem review is custom-native-storage-recovery-sync-k111, inserted before
  allocation k91; that review owns any integration cut. k86 and all ancestors
  remain live, so this retirement requires no parent close or cascade.
