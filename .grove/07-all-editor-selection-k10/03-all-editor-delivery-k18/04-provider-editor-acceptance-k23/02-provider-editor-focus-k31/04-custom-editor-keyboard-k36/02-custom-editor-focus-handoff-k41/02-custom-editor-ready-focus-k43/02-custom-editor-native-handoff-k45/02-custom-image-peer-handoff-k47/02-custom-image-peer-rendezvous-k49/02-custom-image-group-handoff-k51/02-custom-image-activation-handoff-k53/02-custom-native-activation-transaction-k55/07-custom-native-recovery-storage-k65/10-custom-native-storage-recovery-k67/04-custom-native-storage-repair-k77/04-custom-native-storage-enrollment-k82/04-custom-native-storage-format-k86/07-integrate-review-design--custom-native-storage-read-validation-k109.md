# custom-native-storage-read-validation-k109

**Integrates:** custom-native-storage-read-validation-k108

## Goal
Triage the findings of custom-native-storage-read-validation-k108 against the
recovered-state reader design and apply the ones that hold, before
custom-native-storage-allocation-k91 consumes the reader contract.

## Context
Read the review's findings from its own committed leaf, and the producer's
commit by its handle (custom-native-storage-read-validation-k95). The artifacts
are the storage spec's decode/refusal contract, the encoding research note's
recovered-state reader section, and format_model.py, test_read_validation.py,
reader_source.json, verify_format.py and verification.json under
docs/research/custom-native-storage-encoding-evidence. The review verified the
pinned SQLite source facts against the official 3.53.4 amalgamation; its
findings cite that source by line where they rely on it. The k83 and k91 task
bodies carry the reader's handoffs and are in scope where a finding names them.

## Done when
- Each finding is classified as applied, rejected with the reason recorded, or
  externalised as a new producer/review chain beside this leaf where it would
  redesign rather than repair. A rejected finding is not a silent omission.
- Applied changes keep the spec, note, experimental representation and frozen
  report reconciled; any changed subject is re-frozen with its controls, and no
  measurement is taken while its subjects move.
- Nothing here treats power loss, peak allocation, the native adapter or a
  deployed EXTRA/fullfsync result as established; k91, k87, k83, k62/k63 and
  k55/k57 keep their existing boundaries, and reader refusal grants no epoch
  reset.
- k91 is not consumed until this integration is retired.

## Notes
One narrow in-session reviewer at most, for a specific non-mechanical fix.
No host database or GUI is a test fixture; owned temporary files only.
