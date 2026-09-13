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

## Decisions (running log)

- Verify-tier graph startup and coverage refuse the incompatible active generation;
  no project/generation or coverage is established. Read the named experimental
  sources directly; leave other sessions running. The official pinned SQLite
  archive and source hashes match, and the cited pragma, playback and authorizer
  branches confirm the material findings.
- Finding 1 is real but requires a recovery durability mechanism beyond a repair
  of the reader. Externalise that producer before allocation, with a required
  design review; clarify the current specification's unresolved recovery exposure
  now. A pragma-configured EXTRA write profile does not retroactively cover
  recovery. Do not adopt a directory-sync mechanism without its failure contract.
- Finding 2 is actionable: retain pre-open size/header bounds, defer only extent
  divisibility until playback completes, and qualify header repair by journal
  coverage. A partial extent within the existing byte bounds costs no broader
  parser input. New owned-file controls must show recovery and journal-free
  refusal; no measured process interruption is called a torn-write experiment.
- Findings 3–5 are actionable contract/evidence repairs. Remove the authorizer's
  invisible-schema assertion and rely explicitly on pinned source/order evidence;
  give the post-recovery extent recheck a discriminating control. State the
  reader property and per-deployed-library acceptance, and define its two terms.
  Finding 6 is minor but cheap to repair: exclude the unknown-count sentinel and
  remove the non-discriminating transaction flag assertion.

- Finding 1 is externalised as custom-native-storage-recovery-sync-k110, with
  required producer review before k91. Its source finding is scoped to recovery
  before pragma configuration on a non-EXTRA-default path; no universal claim
  about every build or VFS is needed. Findings 2–6 are applied as above.
- The partial-page recovery and journal-free post-read controls first failed
  under the old reader, then passed after deferring divisibility. The verifier
  passes 374 cases and 71 isolated mutations, plus Ruff lint/format and strict
  Pyright. All retained case outcomes and mutation case/message attributions
  match the previous report. Only the obsolete early-partial refusal case/control
  is replaced by the two partial-extent cases and their two discriminators.
- The artifact audit also found the old partial-page claim in the research
  summary; reconcile it and the spec's evidence roll-up before the final freeze.
  The unadopted storage candidate still earns no ADR. No in-session reviewer is
  needed for this tested guard relocation and source-qualified contract repair.
  k110/k91 remain live in k86, so retirement triggers no parent close.
