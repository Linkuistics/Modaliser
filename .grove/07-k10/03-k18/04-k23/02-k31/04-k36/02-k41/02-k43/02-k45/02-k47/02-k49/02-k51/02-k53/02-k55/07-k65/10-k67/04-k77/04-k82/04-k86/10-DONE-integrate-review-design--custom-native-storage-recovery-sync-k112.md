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

## Decisions (running log)

- Bootstrap adopts k112 and reads k111 from ce6aa219 and k110 from b1e03155.
  The jj working copy starts empty. Verify-tier graph startup refuses the
  incompatible active generation; no project/generation/coverage is established.
  Use bounded reads of the named artifacts without stopping other sessions.
- Finding 1 is an unclear contract: specify runtime source-ID/VFS/adapter,
  APFS/local-mount and directory-call checks before SQLite entry, but explicitly
  reject a successful probe as proof of metadata persistence. k83/k87 retain
  acceptable-mount/persistence acceptance and failure/repair; no deployment here.
- Finding 2 is a real evidence gap. Add a phase-qualified commit unlink-directory
  failure control and fresh-entry observation, keeping actual seal/resolver and
  other commit failure sites explicit as unmeasured composition requirements.
- Finding 3 exposes an unclear binding contract, not proof that a forwarding
  VFS is impossible. State the required same-object property under exclusion;
  supported pathname/stat and main HAS_MOVED checks are checks within that
  proof, not independent proof against replacement. k87 must establish the
  complete binding and same-inode-close discipline before adoption.
- Finding 4 is an accepted conservative cost, with counts checked against the
  event rows. Keep repeated directory, pre-delete and entry flushes and fullfsync
  enabled to avoid adding unreviewed per-file elision state. Do not report
  underlying Apple syscalls that this forwarder does not observe.
- Finding 5 is an unclear scope contract: only main and main rollback-journal
  file kinds are admitted by this candidate; other opens must refuse cleanly
  before underlying open. k91 must show the admitted statement profile stays
  within that surface or bring a reviewed extension. The probe's abort is not
  an admissible deployment failure path.
- Finding 6 is a real frozen-evidence omission: run and record quality commands
  inside the immutable-subject interval. Finding 7 is an unclear history
  contract: require a profile identity in registration, preserving unknown
  history on absence/mismatch. It attests enrollment, not outside-writer absence;
  exclusion and freshness evidence remain indispensable. Finding 8 is applied
  as grammar and dyld-cache identity clarification. No storage ADR is earned.

- Finding 4's arithmetic is rejected in part: frozen rows show five hot-playback
  direct calls plus two entry calls, not six plus two. Seven direct commit calls
  are confirmed. The claimed internal Apple F_FULLFSYNC total is unobserved;
  do not turn upstream branches into native measurements. Counts and retained
  redundancy are now explicit.
- The new mount and commit-failure tests fail at their intended assertions on
  the original probe, then pass after local-mount reporting and phase-qualified
  fault matching. Commit unlink failures preserve a visible later revision on
  fresh entry; neither actual seal/resolver composition nor a specific extended
  DELETE error code is established. The probe returns its flush error.

- The full frozen native run passes 42 named cases and eight assertion-specific
  controls, including all 39 prior cases and six prior controls. Ruff lint,
  format and strict Pyright run inside its unchanged-subject interval and are
  retained in quality_checks. The independent encoding/reader run passes 374
  cases and 71 mutations against the revised contract with subjects unchanged.
- Findings 1/7 do not justify a claim that a successful capability call or
  registration stamp detects weakened persistence or an outside reader; those
  implications are rejected. Unknown history and mount/device acceptance stay
  explicit. All findings are applied as bounded repairs or visibly accepted
  costs with the rejected portions recorded; no substantial redesign or new
  producer chain is needed. No in-session reviewer is spent.

- Final audit preserves every prior native case identity and control, and every
  prior codec/reader case outcome and control record. All frozen input and
  contract digests match the current files; journal seed hashes vary by fixture
  as documented. No shipping source or host application is changed.
- k91 remains live in k86, so retirement closes no node or ancestor. The k86
  brief and k83/k87/k91 carry the integrated boundaries. Retire this leaf and
  seal one focused jj change before signalling the driver.
