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
