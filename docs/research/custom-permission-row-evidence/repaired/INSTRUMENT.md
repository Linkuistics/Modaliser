# Causal permission instrument

k201 adds observation-only denial delivery to a separate copy of k200's audited
repaired candidate. The handoff is `../instrument-result.json`. k203 integrates
the final review. Current
receipt roots are `instrument-controls-k203/` and `instrument-build-k203/`.
`instrument-controls-k203-red/` preserves the expected failing tail control.
The k201 `instrument-controls-final/` and `instrument-build-final/` roots remain
frozen historical receipts; their result is retained in the k201 commit.
`instrument-controls/` and `instrument-build/` preserve completed preliminary
runs before the final test-scaffold/runner changes; they are not current-byte
revalidation roots. The full copied subject is `instrumented/`.

The inherited `instrumented/build.mjs`, `verify.mjs`, `subject.json`, build and
control receipts still describe their predecessor. Do not execute those two
historical entrypoints or treat those copied receipts as this build's result.
`instrument-copy-map.json` identifies the pre-edit copy. `baseline/` and all
k200/predecessor files remain unchanged.

## Reproduce and verify

From the repository root:

```sh
node docs/research/custom-permission-row-evidence/repaired/verify-instrument.mjs
node docs/research/custom-permission-row-evidence/repaired/instrument.mjs --help
node docs/research/custom-permission-row-evidence/repaired/instrument.mjs controls /tmp/k201-new-controls
node docs/research/custom-permission-row-evidence/repaired/instrument.mjs build /tmp/k201-new-build
```

Use a new output directory each time. The controls run on temporary copies;
build temporarily injects only the checked replacements and restores its own
bytes. Do not run the build concurrently with another source writer or build.
No command launches Modaliser, Code, a permission prompt, or a VM. An interrupted
build's `before.json` and replacement map identify restoration work; interruption
is not successful restoration. The executable is retained at the separate `/tmp`
path in the final build receipt. Its disappearance is a handoff limit requiring
new build receipts, not permission to relabel a reference binary.

## Evidence path and synchronization

The access worker snapshots a diagnostic source origin before its native read.
It carries observation ID, captured revision and origin through its existing
synchronous loss callback. The route snapshots its current recipients and their
installation identities under its own lock, then releases that lock. Capture
loss still runs before source loss. Gate revision reads bracket those calls
without a source/admission lock held. Source mutation records return to the
route before its separate `source-delivery` append; the worker records
`delivery-return` after the callback returns and before releasing its occupied
slot. The original raw read and `permissionWitness` schema/oracle are unchanged.

Source generation remains owned by the main run loop. Each of its two existing
increments is surrounded by diagnostic state-lock publications: transitioning,
then the updated mirror and a clean flag. Off-main snapshots read only those
diagnostic fields under the state lock. Clean, equal generations can qualify;
overlapping transitions remain unresolved. Neither flag nor mirror is read by
an authority predicate. Gate revision is monotone up to saturation, so equal
non-saturated before/after brackets establish its value during source
arbitration. Differing/saturated brackets reject qualification. This is an
explicit inference from owner-locked observations, not a claim that all
overlapping deliveries can be reconstructed.

Pending-intent clearing and ready/binding revocation have separate mutation-local
before/after pairs captured inside their existing state closures. This matters:
`stopWatching` and disposal can change authority between those closures without
holding the admission lock. An outer pair alone could falsely attribute that
change to denial. The checker requires an actual local transition. The route's
installation identity and captured origin additionally prevent a changed source
with matching peer/generation from borrowing the transition.

The new 512-row ring is appended/exported after releasing owner locks. InputProbe
exports it after releasing its own lock. Existing authority locks, native calls,
callback order, cleanup and admission predicates retain their behavior. No
diagnostic record grants permission, readiness or recovery.

## Reader and controls

`instrumented/causal-oracle.mjs` exports `verifyCausal(snapshots, options)`.
Each snapshot has `permissionWitness` and `denialDelivery`. Optional decimal
`witnessAfterSequence` and `deliveryAfterSequence` select explicit independent
interval boundaries (default `"0"`). The caller must supply a coherent complete
raw worker/recovery interval ending with no occupied observation. The reader
explicitly rejects strict witness `pendingAtEnd=true` as an incomplete worker
interval; earlier qualifying pairs do not make that interval complete.
Snapshots read the raw witness before the causal stream, so an export can catch
a source delivery/return before its raw finish, or even catch a new causal row
after a raw idle snapshot. A raw idle flag alone is insufficient: every observed
native delivery must also have its matching raw finish and actual causal return.
k192 must consume both checks and reject an incomplete end at the existing
measurement cap. It may retain later scheduled overlapping exports within the
same window to complete coverage, but must not extend the budget, trim the tail,
append cleanup, or call an unreturned worker complete. This is the conservative
complete-interval alternative adopted for review finding 1. Both streams require
valid bounded snapshots,
continuous sequence coverage and agreeing overlap. Missing history, conflicting
exports, unresolved source/revision snapshots or missing returns cannot qualify.
The unchanged strict raw witness runs independently before causal qualification.
Every mutation-local state must preserve the origin's saved peer and be
non-disposed. A binding that completes after observation origin capture can
therefore fail saved-peer equality despite unchanged source identity/generation.
Capture identity must be present, but has no origin-side counterpart: revision
brackets describe the capture installed when loss is delivered, not proof that
it is the capture installed when the read began. The current library installs
one capture; this is not a cross-capture lineage guarantee.

The final controls include all eight inherited native-read, worker/gate,
tap-cleanup, Escape, replay, arbitration, raw-trace and review programs. The
arbitration scaffold now extracts the real revocation method and supplies its
new diagnostic fields. Other inherited assertions and negative mutations remain.
The causal fixture extracts the actual capture initializer and source mutation
methods, with inert native/evaluator/scheduling boundaries. Its positive cases
revoke ready/binding or pending-only authority and recover the tap; prior
false-trust loss,
unrelated departure, stale revision, replaced source, generation overlap/change,
intervening stop and overflow reject despite passing the strict raw witness.
Evidence mutations cover missing return, wrong cause/revision/identity, return
order, conflicting/incomplete/disjoint exports. Offset-boundary and agreeing
overlap controls pass. Actual stopped-worker and repeated-denial schedules pass;
disposed source, changed saved peer, main-thread delivery/return and reversed
clock mutations reject. Three occupied-tail exports reject with the explicit
incomplete-interval reason even after an earlier successful denial/recovery.
Schedule and mutation reasons are pinned; revalidation replays every retained
negative snapshot and compares its full error message to the recorded result.
Separate actual-adapter mutations remove native identity
or origin and fail the positive schedule. Both exact generation-writer blocks
reject a deliberately unmarked transition. An independent direct-assignment
inventory checks the initialization and both writes, and rejects extra plain,
compound and overflow assignments; it is a bounded source check, not a general
Swift parser. Adapter mutations run against the same temporary subject as the
other controls. The unbound `repaired/causal-mutations.json` is retained historical
stdout, excluded from the result inventory and never a current receipt.

## Limits and handoff

The ring is bounded by 512 records, not a fixed byte budget: peer strings and
dictionary capture/serialization cost remain part of the measured workload.
`output-overhead-check.json` records 10,000 single-thread appends, a 512-row JSON
export and unchanged gate authority for one retained row shape. It does not
bound contention, owner-state allocation or native sampling latency. k192 and
the conditional repaired run retain their own cadence/coverage checks.

Raw timestamps supply only a conservative order check; clock reversal rejects
qualification. They never replace causal IDs. The original absence of a
correlated native-enter row remains; observation-start does not prove entry or
an AX call hung. Hashes establish consistency with trusted receipt roots, not
authenticity. The inherited inventory excludes symlinks and `.git`/`.build`
subtrees within source/dependency trees. Toolchain versions and SDK location are
recorded, not a byte inventory of the SDK.

The build command targets the full executable and may be incremental. k201's
preliminary `instrument-build/` contains the full 866-task compilation; its
`instrument-build-final/` reused those outputs. k203 changes only offline
reader/control scaffolding, so its new full-target build can reuse the same
SwiftPM outputs. The checked Swift/replacement inputs and actual binary digest
are the identity evidence; a short build is not a clean compilation claim.

The in-session seam review's six findings were actionable: generation writers,
revision bracketing, mutation-local attribution, return linkage, unlocked ring
export and recipient identity. Each was implemented with the controls above.
Its qualification trade-off is explicit: ambiguous overlaps are retained and
rejected. It did not review the final implementation. Grove review k202 supplied
that
fresh read; k203 applies its reader/control and handoff findings. The integration
log classifies each finding and k191 reconciles its original obligations. The
offline handoff and
full build establish no native admission or native qualification; no slot was
reserved. Original native acceptance and k197's final reconciliation remain.
