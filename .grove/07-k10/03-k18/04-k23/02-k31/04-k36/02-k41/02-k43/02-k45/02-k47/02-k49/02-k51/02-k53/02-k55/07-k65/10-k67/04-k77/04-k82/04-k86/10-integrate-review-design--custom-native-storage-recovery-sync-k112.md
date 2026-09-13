# custom-native-storage-recovery-sync-k112

**Integrates:** custom-native-storage-recovery-sync-k111

## Goal
Triage the findings of custom-native-storage-recovery-sync-k111 against the
recovery synchronization design and apply the ones that hold, before
custom-native-storage-allocation-k91 consumes the selected profile.

## Context
Read the review's findings from its own committed leaf, and the producer's
commit by its handle (custom-native-storage-recovery-sync-k110). The artifacts
are the storage spec's recovery synchronization, barrier failure/retry, decode
and boot sections, CONTEXT.md's Recovery entry barrier, the recovery-sync
research note, and probe.c, test_sync.py, verify_sync.py, source_record.json
and verification.json under docs/research/custom-native-storage-recovery-sync-evidence.
The review verified the pinned upstream source facts and the native library
identity independently; its findings cite spec, note and probe lines. The k83,
k87 and k91 task bodies carry the profile's handoffs and are in scope where a
finding names them.

## Done when
- Each finding is classified as applied, rejected with the reason recorded, or
  externalised as a new producer/review chain beside this leaf where it would
  redesign rather than repair. A rejected finding is not a silent omission.
- Applied changes keep the spec, note, glossary, probe/tests and frozen report
  reconciled; any changed subject is re-frozen with its controls, and no
  measurement is taken while its subjects move.
- Nothing here treats power loss, APFS metadata persistence, the production
  adapter, descriptor identity or a deployed EXTRA/fullfsync result as
  established; k91, k87, k83, k62/k63 and k55/k57 keep their boundaries, and a
  barrier failure grants no reset or permanent-refusal waiver.
- k91 is not consumed until this integration is retired.

## Notes
One narrow in-session reviewer at most, for a specific non-mechanical fix.
Owned temporary files and headless children only; no host database,
installation, GUI or reboot.
