# Permission experiment phase archives

This is k219's offline recorder/reader slice of k214. It does not launch a guest,
monitor the desktop, change permission authority, or establish native admission.
The following lifecycle-monitor leaf consumes this seam; complete protocol
freeze, readiness, ownership and scheduling remain with the k209 subtree.

## Run

From the repository root:

```sh
node docs/research/custom-permission-row-evidence/tools/archive/controls.mjs --verify docs/research/custom-permission-row-evidence/tools/archive-k219
node docs/research/custom-permission-row-evidence/tools/archive/controls.mjs /tmp/new-row-archive-controls
node docs/research/custom-permission-row-evidence/tools/archive/read.mjs docs/research/custom-permission-row-evidence/tools/archive-k219/positive/measurement docs/research/custom-permission-row-evidence/tools/archive-k219/positive/seal-receipt.json
```

Choose a new output directory for generation. An existing directory refuses;
failed output remains as evidence. `--verify` reads retained files, replays each
archive result and revalidates the k203 instrument. It does not rerun or replace
retained command logs. Generation runs both Node test programs and k203's retained
12-program/binary revalidation. No Swift source or frozen predecessor is edited.

`read.mjs` emits one JSON object. Exit 0 means a consistent, externally anchored,
sealed archive with a complete worker interval. It can still report failed strict
or causal qualification. Exit 1 covers corrupt or incomplete evidence, and exit 2
covers usage errors. `nativeQualification` is always false: full native acceptance
also needs lifecycle, actual stimulus, same-process, input/image and other evidence.

## Writer and receipt boundary

`PhaseWriter(root, config)` requires an existing root and exclusively creates
exactly one `setup`, `measurement` or `cleanup` directory. Config declares
`phase`, integer `startMs` and `capMs` on the driver's clock, and decimal-string
`witnessAfterSequence` / `deliveryAfterSequence` boundaries. Declare these before
recording and bind `start.json` in the later external phase/input receipt.
The consuming protocol owns the permitted cap, clock correspondence, readiness,
start/end coverage and timing-accounting policy. This module cannot authenticate
caller-supplied timestamps or decide those protocol conditions.

`append(fullSnapshot, {startedMs, completedMs})` synchronously writes one gzip
snapshot with `wx`, then one exclusive reference receipt. The full snapshot is
encoded only once. Each reference binds compressed and decoded byte lengths and
SHA-256 digests. Append returns a copy of its receipt; the writer retains only
references. Ordinals, serialized completion times and the declared cap are checked.
No aggregate embeds previous snapshots.

`seal({endedMs, reason})` exclusively writes `seal.json`, containing the start
receipt and ordered reference receipts. Reasons are `completed`, `deadline`, or
`error`; they describe recording termination, not experimental success. The
returned `{file, bytes, sha256}` must be retained outside the phase directory as
an immutable trust root. A seal is not its own input manifest. Hashes bind a
trusted root's bytes; they do not establish authenticity or resist rewriting
the entire root by an actor who controls it.

Each output has one writer. Directory creation prevents concurrent constructors
or resuming an interrupted phase. Append/seal failure poisons that writer, with
no retries, deletions or rollback. Synchronous writes returning do not promise
power-loss durability; this experiment recorder is not runtime crash recovery.

`readPhase(directory, sealReceipt)` checks all referenced bytes, ordering and
phase/cap bounds, and refuses missing, duplicate or unlisted files. It never
accepts caller-supplied ending offsets, trims a tail, extends a cap or searches
cleanup for a missing return. A later scheduled overlapping export can complete
an interval only inside the same still-open phase and original cap.

Without a seal receipt, `readPhase(directory)` reads the valid prefix in order,
reports a malformed reference/snapshot and the remaining incomplete files, and
returns `sealed=false` even if a local seal file exists. Malformed start metadata
cannot establish a prefix. Such a read cannot qualify a worker interval or
authorize continuing a writer. Preserve partial bytes and their errors.

## Worker interval and oracle composition

`checkWorkerInterval(phase)` consumes `permissionWitness` and `denialDelivery`
from every retained snapshot. Both rings must contain at most 512 rows with
valid decimal counters, contiguous coverage after the declared boundaries and
identical overlap. Later exports cannot go backwards or drop a gap. The control
suite crosses both rings' rollover boundaries.

Structural checking calls the unchanged raw reader with disagreement/recovery
requirements disabled **only to classify completeness**, then requires
`pendingAtEnd=false`. Every identified source delivery must join its raw denied
finish and actual causal return at the matching revision. Every raw delivered
denial must have a source record; orphan and duplicate returns refuse. Each
delivery must occur between its own worker-result and finish, with causal return
after delivery and before finish. Earlier successful pairs never exempt a tail.

Only after those checks pass do the unchanged strict witness and causal oracle
run with their original disagreement/recovery defaults. Their separate results
distinguish consistent failed experiments from synthetic qualifying witnesses.
The additional all-deliveries ordering check is intentionally outside the frozen
oracle: that oracle can reject a later candidate individually while retaining an
earlier qualifying pair. Neither oracle has been weakened or edited.

## Evidence and limits

`provenance.json` binds the original recorder, unchanged copied oracles, and the
exact recovery snapshot extracted from k203's checked control output. Synthetic
continuing-worker fixtures explicitly omit the terminal stop before adding later
events; no measured native window is modified this way. Retained negative archives
include occupied, unmatched and raw-idle/causal-new tails, missing return, overlap
conflicts, corrupt/missing files, unlisted tails, duplicate references, incorrect
decoded identities, phase substitution and cap extension. Some deliberately faulty
writer fixtures recompute their hashes to ensure structural checks discriminate.

`archive-k219/result.json` is the committed control receipt root. It binds the
source/dependency inventory, actual Node executable/version, command logs, before/
after inputs and every output except itself. Static local imports are checked
against the inventory; runtime dependencies are Node built-ins. The external k203
receipt and revalidator are hashed, and that revalidator checks its own retained
instrument/control/build inputs. This is the archive slice's dependency inventory,
not k215's complete guest/build/toolchain freeze. Offline reading materializes the
phase snapshots in memory; the 512-row limit is per stream export, not a bound on
whole-phase analysis memory or native logging latency.

The one in-session review found the omitted worker-result lower time bound.
Its regression failed before the fix and passes afterward; `review.json` records
the disposition. Prefix-reader failure also has a rejecting-then-passing control.
Actual lifecycle monitoring, native setup positive controls, full scheduled
cadence, and admission remain unperformed here. No guest or native slot was used.
