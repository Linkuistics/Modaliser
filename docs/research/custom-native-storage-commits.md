# Native editor storage commit experiment

This is retained evidence for the rejected crash-recovery proposal.
Its recovery prerequisites no longer bind the editor handoff; see
[Editor actions use live state](../adr/editor-actions-use-live-state.md).
Frozen reports record the earlier subjects and contract, not current acceptance.

The [candidate storage design](rejected-native-editor-storage.md) uses one
bounded image transaction for every record, role and capacity transition. This
experiment tests that mechanism on temporary SQLite files. It is a design
artifact, not a production runtime or a custom-image keyboard acceptance result.

## Source basis and scope

The configured connection uses DELETE rollback journaling, synchronous EXTRA and
macOS fullfsync, checking those three settings each time. The fixture assumes
the linked SQLite default page size; it neither sets nor verifies 4096-byte
pages. Explicit page-size enrollment/validation and a wrong-page-size control
remain deployment requirements before the proposed page ceiling is relied on.
Those format controls now have a separate
[fixed-encoding experiment](custom-native-storage-encoding.md). The commit/seal
model here deliberately retains its symbolic JSON fixture, short identities,
opaque detail and large journal-spill payloads. Its schema is not the fixed
candidate format or a migration source. No format validation or peak-allocation
result is inferred from this unchanged ownership model.
SQLite distinguishes the
last-commit durability of EXTRA from FULL in
[its synchronization reference](https://www.sqlite.org/pragma.html#pragma_synchronous);
[fullfsync](https://www.sqlite.org/pragma.html#pragma_fullfsync) requests the macOS
flush operation. Neither a successful setting query nor these tests establishes
that a particular device honored all barriers during power loss.

[Atomic commit](https://www.sqlite.org/atomiccommit.html) describes rollback-journal
recovery and its filesystem assumptions. The experiment never removes a hot
journal. Normal open requires the existing database and expected epoch/boot;
the separate `create_fixture` helper deliberately creates known-empty temporary
fixtures and supplies no production enrollment or repair mechanism.

SQLite's [transaction error rules](https://www.sqlite.org/lang_transaction.html)
and [autocommit query](https://www.sqlite.org/c3ref/get_autocommit.html) motivate the
three-way result classification. Only a joined rollback before COMMIT was
attempted, followed by the exact old image, is credited as known no-commit here.
An ambiguous result keeps the pending owner until reopened classification and a
successful same-image seal; the original transition is never reissued. The
resolver now saves each seal's own before/after pair before it can write, keeping
the original operation's outcome independent of that seal's commit. A known
rolled-back seal permits only its before image on retry. Resolution
permanently cancels that opening even when it finds the write committed. A later
explicit selection needs a new opening after existing obligations are discharged.
The probe does not retry COMMIT errors; its sole serial connection excludes
competing readers/writers, but unexpected errors still take this costly path.

The run used Python 3.14.7 and its SQLite 3.53.4 library on macOS 26.6.2 arm64.
The [report](custom-native-storage-commit-evidence/verification.json) records the
exact SQLite source ID and SHA-256 identities of the executable model, tests,
verifier and strict type-check configuration before and after measurement.
This is the Python-linked SQLite build; it is not evidence that Modaliser's
eventual native adapter links those same bytes.
The separate [native join controls](custom-native-storage-join.md) measure
Apple's SQLite 3.51.0, so the two instruments do not measure the same library.
Their unchanged-storage rerun is attested in k85's running log, without a
separately retained rerun artifact.

Graph discovery could not start because a pre-coordination or unverified
generation was active. No graph project, generation, pagination or coverage was
established, and no other session was stopped. Bounded source reads covered the
named transaction/opening/admission artifacts and prior reviews. No claim about
the rest of the production code follows.

## Reproduce

From the repository root on macOS, with Python 3.14 and pytest
(9.0.3 in the measured run):

```sh
python3 docs/research/custom-native-storage-commit-evidence/verify_storage.py
```

The [verifier](custom-native-storage-commit-evidence/verify_storage.py) runs the
[named traces](custom-native-storage-commit-evidence/test_storage.py), then copies
the [storage model](custom-native-storage-commit-evidence/storage_model.py) into
private temporary directories for each mutation. It requires a valid test run,
no collection/setup errors or skips, the exact target case and the intended
failure message and exact failure source line identified by a unique assertion
marker. It normalizes object addresses before retaining observations. Separate
verifier controls reject a wrong line, an unrelated assertion and a missing
location. It syntax-checks each mutant and preserves the measured
subjects. It runs each mutant's named case, not the entire suite for each mutant.

The tests create only temporary databases and owned Python children. The killed
writer sends a flushed boundary marker and kills its own process with SIGKILL;
the parent checks both the signal exit and the exact marker before reopening.
No desktop, accessibility call, companion socket or host installation is used.

## Results and discriminators

All 73 named cases pass: 68 storage traces and five verifier checks. Twenty-four
mutations fail at their named source assertions.
The report keeps every case and control, rather than totals alone. A second
run reproduced every named result and the complete normalized report byte for
byte, with all measured subject digests still matching the current files.

| Mechanism | Evidence |
|---|---|
| Atomic image commit | Reserve, Bind, promotion, arming, accounted completion, local retirement, receipt and deletion each kill the writer after BEGIN, after UPDATE and after COMMIT. Reopen yields the exact prior image before commit, or the expected new revision/phase after it. |
| Actual rollback journal | The reserve child writes a 100,000-byte payload with a two-page cache, exercising multiple pages. This is not an injection inside SQLite's xWrite/xSync calls. |
| Owned validation refusal | An oversized Reserve is claimed before encoding rejects it in `finish`. The owner retains the pending claim and resolves the unchanged image with an extra revision/seal and sticky cancellation. This is conservative resolution, not the failure table's early-validation release. Pre-ownership refusal has no pending claim; runtime adoption still owes certified early-refusal release. |
| Known no-commit | READONLY is induced on the owned connection; SQLITE_FULL is induced by its page ceiling. Tests assert the actual SQLite error code and preservation of the old image/capacity. These are not device-I/O failure injections. |
| Lost/ambiguous result | Reserve, Bind, Arm and Complete exceptions after UPDATE and after COMMIT retain the pending owner and refuse later claims until joined classification and a successful same-image seal. A committed-but-unreported Reserve counts once. Sticky cancellation then prevents attachment even when classification is committed. |
| Armed debt after resolution | Uncertain Arm preserves Full on no-commit and Armed on commit; uncertain Complete preserves Armed on no-commit and Full on commit. All remain cancelled. An Armed record refuses completion without a supplied abstract certificate, discriminated by `seal-supplies-native-certificate`; the seal itself earns none. These attached fixtures refuse local retirement and require terminal receipt disposition. Native issue and the synchronized never-issued witness are not modeled. |
| Repeated uncertain seals | Alternating before/after-COMMIT seal-result loss keeps the immutable original outcome, pending owner and send fence. A committed seal after an uncommitted Bind leaves Partial; it never manufactures Full. Lost promotion results likewise preserve the actual Active/Waiter role. Each explicit attempt issues at most one seal. |
| Failed rollback and COMMIT | SQLite's authorizer rejects ROLLBACK following an actual READONLY failure, or rejects COMMIT, for both an original Bind and a seal. Each raises SQLITE_AUTH and retains ownership even though connection close later restores the old image. Re-enabling storage permits classification and a seal. These failures are SQL-prepare rejection, not simulated failed device sync. |
| Seal retry boundaries | Repeated READONLY seals retain capacity. A fabricated current-seal after image following known rollback, an obsolete original revision, a future revision and same-revision changed content all refuse. A late caller cannot invoke the attempted original write again; resolution cannot run on an unattempted or completed operation. |
| Uncertain deletion and revision exhaustion | A committed-but-unreported deletion holds its original capacity position through seals until publication, while an uncommitted deletion keeps its record. Validation of the incremented revision refuses before a write could make the image unreadable; failed sealing at exhaustion remains owned for epoch repair. The pending owner globally fences the store; a justified new epoch must reset revision, which a same-epoch seal cannot do. |
| Promotion and admission | Full Waiter retains its peer's hold through lost ACK, failed receipt deletion, failed promotion and pending promotion. A foreign claim behind an owned pending operation records no simulated identify contact because the serial-context guard excludes it. The committed Waiter separately enforces its peer's hold. Both serialized orderings of foreign versus replacement claim are exercised after old-waiter retirement/reclamation. |
| Waiter-first recovery | Failed waiter deletion prevents Active recovery even with a completion certificate. Retrying deletion permits recovery; an uncertified Armed Active remains intact. The mutation tests this chosen order, not a claim that the order is necessary for native safety. |
| Physical position reuse | Sixteen receipts fill all positions. Failed deletion leaves capacity occupied; successful deletion permits position zero to hold a different key. A late old-key deletion is rejected while the replacement is also terminal, so a phase mismatch cannot mask the identity check. |
| Old callback image | An older revision/image cannot overwrite a successor. Its mutation changes the compare condition and is caught at the expected rejection. |
| Snapshot fence | A pending Bind blocks snapshot construction; an earlier Partial requires Bind or joined stop. Full/Armed/Receipt remain represented until local retirement or reclamation. Actual begin-buffer issue remains a runtime check. |
| Release evidence | Cross-boot/epoch mismatch, absent database, digest damage and unreadable bytes refuse. Live Full no-send uses local retirement, and armed recovery requires the supplied certificate. |

The foreign-admission mutation removes the combined holder/waiter refusal;
the model otherwise has overlapping guards. It demonstrates that a foreign
claim can reach simulated contact behind a committed Waiter if that combined
check is removed, not that each guard is independently covered. Provisional
Reserve contact blocks every new operation through pending-write exclusion.
Coordinator reentry while identity contact is awaited remains a concrete runtime
control; neither of these traces establishes that interleaving. Similarly, the
snapshot tests inspect the
storage-side fence and returned keys; they do not send begin frames or prove
ordering against an independently scheduled native callback.

An initial omitted-COMMIT mutation failed promotion setup before reaching the
crash boundary. That result was rejected. The retained control starts with
Reserve, so no earlier model COMMIT is needed, and fails the recovered revision
assertion after the child's declared committed boundary. The verifier now
requires both the recovered revision expression and its exact
source line, so a child-exit or boundary-marker failure cannot earn this control.

Extending lost-result checks from Bind to Reserve exposed double-counting of the
same position as provisional and durable after COMMIT. The regression first
failed with `2 == 1`; capacity now unions those claims by original key, and its
retained mutation recreates that precise failure.

The unchanged [admission/receiver verifier](../specs/models/verify-editor-admission.mjs)
also passed in an isolated copy: 46 named traces, 23 mutation controls and two
1,000-trace samples. Its generated report matched the existing
[retained report](../specs/models/editor-admission-verification.json) byte for byte.
Its existing witness limitations still apply. This rerun does not compose the
two executable models or turn its atomic-commit premise into physical evidence.

The seal controls use the documented
[SQLite authorizer](https://www.sqlite.org/c3ref/set_authorizer.html) through
[Python's connection hook](https://docs.python.org/3/library/sqlite3.html#sqlite3.Connection.set_authorizer).
The hook rejects statement preparation; it does not replace the storage model's
commit logic or claim to inject a filesystem fault. Separate result-loss hooks
throw after named completed SQLite calls. They deliberately remove the result
from the simulated owner, unlike mere Scheme notification loss when the native
owner still knows that COMMIT succeeded.

The first new controls reproduced the missing seal-pair retry, original-write
replay and revision-overflow defects. A separate deletion trace then failed with
zero held positions after a committed-but-unreported deletion; the serial guard
already prevented actual reuse, but capacity reporting omitted its pending key.
Each correction has a retained assertion-specific mutation. The verifier also
rejected a stale mutation anchor after formatting changed the expression's
layout; no missing-anchor run was credited as a successful discriminator.

Ruff formatting/lint and strict Pyright checks apply to the experimental Python
files. No production build or GUI suite is needed for this design-only change.

The live owner contract requires one immediate synchronous resolution attempt
after joining an uncertain writer and before reporting selection failure.
Later attempts require explicit recovery action; a selection while pending
refuses without triggering retry or being queued. The experiment deliberately
exposes `finish` and `resolve` as separate steps and does not test that scheduling
or user-visible reporting. Successful resolution never resumes the old opening.
The storage candidate retains the committed-but-unreported Arm availability gap
until the native contract supplies its synchronized never-issued disposition;
these tests do not close that gap or endorse permanent selection refusal.

SQLite's [close contract](https://www.sqlite.org/c3ref/close.html) distinguishes
successful destruction from BUSY and deferred close-v2 cleanup. Deployment must
join resources and exclude future worker/callback writes. The mandatory seal
also contests retained writer locks: under the
[rollback locking contract](https://www.sqlite.org/lockingv3.html), RESERVED may
leave the old image readable while preventing the immediate seal; EXCLUSIVE
blocks reading. This Python instrument does not exercise those native resources
or predecessor locks. The separate
[native join experiment](custom-native-storage-join.md) now supplies C API
failed/deferred-close and predecessor-alive controls on its identified native
SQLite build. It also reproduces future old-worker writes after a successful
seal. Deployment still owes actual resource accounting and runtime/callback
exclusion, including path replacement. A close failure preventing joined result
publication after COMMIT remains uncertain even though the data committed.

## What this does not establish

The storage model's exclusive serial owner, predecessor exclusion, process
evidence and retirement/acknowledgement certificates are supplied premises.
Identify contact and attachment are simulated; tickets derive from fixture
revisions and native detail is opaque. It does not implement the actual socket
binding, peer-issued tickets, full wire tuples, cancellation event source,
descriptor retention or process lease. The request fixture refuses a replacement
claim until the caller has performed the old waiter's retirement sequence; it
does not implement the whole latest-selection queue.

The tests do not inject OS/power failure, torn sectors, failed F_FULLFSYNC,
journal-directory persistence loss, lock-path replacement or concurrent Modaliser
processes. The kill markers identify completed SQLite API calls, not internal
journal-write phases. Seal and rollback failures are now exercised at SQL-call
boundaries in one live owner. Process death during a seal and real asynchronous
completion callbacks are not exercised. Failed/deferred native close and
predecessor-alive locking are covered by the separately linked characterization,
not by this Python model or a deployed runtime. The current seal descriptor is volatile;
successor recovery must consume the durable image under the separate exclusion
and boot rules, not reconstruct an old result from a revision alone.

Missing-all-state versus genuine first use, rollback to a valid older store,
host enrollment/registration, byte-level production encodings, complete schema
validation at the deployed native adapter, peak journal allocation and actionable damaged/unavailable-store
repair remain separate evidence needs. A valid checksum does not solve them.
Earlier-boot images, including empty ones, are deliberately refused. Automatic
routine boot rollover is a separate required startup design, including retained
Partial obligations and cross-boot receipt discharge; it is not covered by
calling every reboot a repair case. Native AX completion and
physical workbench-command confinement remain independent prerequisites.
This experiment earns an intact-store candidate and review, not permanent
refusal as a product policy, a shipping bridge or automatic keyboard delivery.
