# Native editor executor storage

This is the intact-store persistence candidate for the
[native editor transaction](vscode-native-editor-transaction.md). It does not
adopt that protocol. Initialization, loss of every local marker, damaged-store
repair, routine boot rollover and the exclusive runtime lease remain adoption
prerequisites. An absent database is never evidence that the runtime was never installed.

## Representation and interface

One host-owned storage module commits a complete bounded state image to one
SQLite database. The Scheme coordinator requests typed transitions; it cannot
write a file, replace a snapshot, invent a retirement certificate, or release
capacity through a separate operation. Native references never enter storage.
The existing transaction remains the authority for peer binding, admission,
receipt acceptance and completion evidence. This module makes those transitions
indivisible and preserves their identities.

The image contains exactly 16 reusable capacity positions, each empty or holding
an immutable opening key, original executor/peer, opening ticket, bound process
evidence, admission role, phase, optional assigned activation, and any armed-write
or terminal-receipt data. The complete record retains its original identity when
a successor acts on it. A position is an allocation location, never an identity.
Every mutation requires the original key and expected phase/role; a callback
addressing a freed position cannot name its replacement.

Admission role is stored as Active or Waiter, separately from Partial, Full,
Armed, LocalRetired or Receipt phase. A live phase occupies its recorded role;
terminal phases retain the historical role but occupy capacity only. At most one
live Active and one live Waiter exist; if both exist, their original peer is equal.
Thus promotion changes one stored role, and the derived Active/Waiter positions
change in the same image. Record enumeration never decides a role.

The database's format tag fixes its schema version. One snapshot row contains the
store epoch, boot identity, monotonically increasing revision, encoded image and
digest covering those values and the fixed format version. The
reader requires that exact singleton/schema, complete decoding, unique keys,
valid field combinations, both admission invariants and the per-peer receipt
bound. Unknown versions or fields refuse, rather than dropping obligations.
The encoded image is at most 1 MiB; input fields are byte-bounded before decoding
or allocation. Revision exhaustion refuses without wrapping. The concrete
identity/receipt encodings must agree with the framed runtime; the experiment's
short keys and opaque evidence are representations of those fields, not new wire
formats.

The digest detects covered accidental changes. It is neither authentication nor
proof that this is the latest image: an older valid copy can pass every check.
Do not restore a backup, infer freshness from a matching digest, or treat
`integrity_check` as detecting lost obligations. Host-owned enrollment must bind
the expected epoch and boot independently of the database being opened. Its
loss is a repair case, not permission to choose the epoch found in a file.

## Single writer and commit boundary

The native storage owner shares the exclusive executor runtime's lifetime.
One serial context owns the SQLite connection, provisional role/capacity claims,
pending write, immutable before/after images, and cancellation/send fences.
It enforces atomic role/capacity claims before identity contact, including legacy
admission checks. Scheme decides admission and dialog policy over those native
outcomes; it cannot bypass a native refusal.
SQLite's writer lock alone does not provide the executor lease, protect against
path replacement, or prove that an earlier native effect ended.

Each transition runs as an explicit immediate transaction. It validates the
expected epoch, revision, digest, opening key and phase/role, computes the entire
next image, then replaces image and metadata together with a conditional update.
Exactly one matching row must change. Successful COMMIT at the native worker is
the publication point. Only then may admission/capacity be released or dependent
transport/native issue be considered. A Scheme callback merely reports that
result; it cannot publish it, write again, or authorize another generation.

Use the local SQLite rollback journal in DELETE mode, synchronous EXTRA and
macOS fullfsync, verifying the settings on each connection. EXTRA adds the
journal-directory sync missing from FULL; fullfsync requests macOS's stronger
flush mechanism. These choices follow SQLite's
[synchronization contract](https://www.sqlite.org/pragma.html#pragma_synchronous)
and [fullfsync contract](https://www.sqlite.org/pragma.html#pragma_fullfsync).
Use one main database, no attached databases, WAL, memory journal or writable
schema, and no automatic migration. The proposed main-file ceiling is 1024
4-KiB pages. Deployment schema validation must check `page_size=4096` before
using that ceiling, and enrollment must explicitly create that page size. The
experiment currently assumes the linked SQLite default and does not verify it;
wrong-page-size rejection remains a deployment control. Journal space and
temporary memory need their own admission/preflight
bounds; `journal_size_limit` would not bound an in-flight journal.

The rollback journal is part of the store. Open the existing database read/write
without CREATE and let SQLite recover an interrupted transaction before reading
the image. Never delete or rename a hot journal to make an open succeed. SQLite
documents automatic rollback and its filesystem assumptions in
[atomic commit](https://www.sqlite.org/atomiccommit.html).

## Required transitions

Each row below is one expected-image commit; issue permissions also require the
live runtime's original cancellation/phase fence after commit.

| Transition | Durable change and dependency |
|---|---|
| Reserve | Claim a free position and Active/Waiter role provisionally before identity contact; publish Partial with bound peer evidence and ticket before begin. Provisional claims count toward capacity and admission. |
| Bind | Add the exact assigned activation to Partial, preserving role and opening identity. Full Active must commit before any attachment byte reaches a buffer. |
| Promote | Change the exact Full Waiter to Active only after the previous Active is terminal and every same-peer receipt is durably reclaimed following acknowledgement. No extra capacity or new identity. |
| Arm | Publish write kind and captured application lifetime on Full Active before the write can be issued. Preparation and focus use the same rule. A committed-but-unreported Arm stays Armed and cancelled after resolution; its missing never-issued disposition remains a native-contract prerequisite. |
| Complete armed write | Replace Armed with the accounted-for completion disposition only with the native contract's certificate. Function return and storage sealing supply none. Resolution preserves Armed on no-commit or the accounted disposition on commit, with cancellation sticky in both cases. |
| Retire locally | Publish LocalRetired using the live joined no-attachment witness, or valid successor Partial/Waiter evidence in the permitted boot scope. Clear only that record's live admission role. |
| Retire with receipt | Publish the immutable complete-tuple receipt with its native retirement evidence and clear only its admission role. A live no-send owner must instead retire locally. |
| Reclaim | Replace only the matching terminal record with an empty position. LocalRetired needs no peer request; Receipt requires matching acknowledgement or the separately established peer-retirement witness. Commit before reuse. |

Local retirement and reclamation are separate commits in this candidate. This
preserves the chosen waiter-deletion-before-Active recovery order and makes
failed deletion inspectable. It costs a write and temporarily retains capacity;
it does not imply that deletion is necessary for native safety.

While a Waiter is live/provisional or promotion is pending, its peer holds vacant
Active admission. Foreign claims refuse before peer contact, including while an
old receipt's acknowledgement or deletion is missing. For same-peer replacement,
first make cancellation sticky on the older waiter, join its work, retire it and
reclaim its position. Serialize the replacement claim with foreign admission.
If a foreign claim wins after retirement clears the hold, the replacement refuses
and the old waiter stays retired. If deletion fails, that replacement episode
stops; retry/repair may reclaim later, but cannot revive the older selection.

A retained-tuple snapshot is computed from the last committed image in the same
native serial section that commits begin to its output buffer. Include every
same-peer Full, Armed and Receipt until reclamation commits. Exclude LocalRetired.
Before a later begin, every preceding opening must have finished Bind, or have
permanently disabled attachment and joined its writes. A Bind finishing during
that join is visible to the snapshot. No await, delayed Scheme callback or fresh
storage operation may intervene between snapshot and begin issue. The runtime
must enforce this section; a returned list alone does not fence a later send.

## Failures and interrupted writes

A pending operation holds its provisional capacity/role or existing ownership
until its native writer has joined and its outcome is known. Expiry disables
sends immediately but does not cancel a SQLite operation into nonexistence.
No later write, retirement, snapshot-for-begin or promotion overtakes it.
Capacity is the union of committed positions and unresolved operations' positions
by original key. A Reserve committed before result delivery holds one position,
not two; a deletion committed without a known result still holds its original
position until resolution publishes. The serial-owner guard also prevents any
other mutation or allocation from overtaking that uncertainty.

| Observation after joining the writer | Disposition |
|---|---|
| Validation refused before transaction mutation | No commit; preserve the existing image. Release only this operation's provisional claim, if any. |
| No COMMIT attempted, rollback known complete, and intact reopened image equals the expected before image | Known no-commit. A failed reserve releases only provisional capacity; failed Bind/promotion/retirement/deletion retains the old durable state. |
| Native COMMIT returned success, notification delayed or lost | Native owner retains the committed result independently of notification. If the native owner still knows success, this is not ambiguity merely because notification is missing; existing cancellation still fences later issue. A successor reads the committed phase; it cannot reconstruct the live no-send witness. |
| COMMIT error, interrupted result delivery, or any uncertain outcome | Keep ownership and capacity, make cancellation sticky for this opening, finalize/join the old connection, and resolve before any subsequent transition. Classification as committed never revives this opening; a later explicit selection needs a new opening. Neither a timeout nor a false `in_transaction` value proves no commit. |
| Missing, malformed, changed-epoch, wrong-boot, inconsistent or inaccessible state | Retain the uncertainty and enter explicit retry/repair. Never recreate empty state. |

The experimental owner conservatively retains every exception raised by its
owned `finish`, including validation before BEGIN and a zero-row conditional
update. Its first table row is exercised only before an owned write exists; it
does not implement the early-validation release optimization for owned writes.
An oversized proposed image therefore takes the resolution route, adds a seal
revision and cancels the opening despite no original mutation. Runtime adoption
must distinguish certified pre-mutation refusal from uncertainty as above;
never clear ownership for a generic storage/validation exception that could
instead describe damaged existing state.

### Resolving an uncertain operation and its seals

The live native owner marks the original operation attempted before calling the
writer. An exception makes cancellation sticky before reporting it; the original
operation can never be issued again. This includes a failed rollback: even if
closing the connection later restores the old image, that observation does not
retroactively turn the failed call into a certified no-commit result.

Retain the immutable original before/after pair, opening key and capacity claim.
Resolution additionally holds the original outcome once classified, and at most
one current seal's complete before/after pair. A **resolution seal** commits the
observed obligation image unchanged at the next revision; it does not replay the
original transition, issue a send, or supply a native retirement certificate.
The pairs are bounded images, not an accumulating retry history. Complete
allocation bounds remain part of the enrollment contract.

**Join** requires both connection-resource destruction and exclusion of future
work through the predecessor. The native serial owner first permanently fences
new initiation, then waits for the preceding worker to reach owned teardown.
Finalize its statements, close BLOB handles and finish backups before closing
the connection. Track resource lifetimes separately from operation outcomes;
cleanup must attempt every owned handle and retain every non-OK result rather
than return after the first error or overwrite it with a later success. Any
reported cleanup error blocks joined-result publication; it does not by itself
mean the handle survived. Preserve any known native COMMIT result through
teardown and delayed Scheme reporting. A reporting callback is never the owner
of that result.

The candidate uses explicit resource cleanup followed by `sqlite3_close`.
Its documented retained-resource failure is BUSY: a defence against violation of
the complete-cleanup premise, including after a successful COMMIT. BUSY leaves
a fully live connection requiring cleanup and another close. Prefer ordinary
close for an explicit successful SQLite-destruction checkpoint and a visible
refusal when resources remain. Both APIs destroy resource-free connections;
neither removes the owner's lifetime-accounting obligation. `sqlite3_close_v2`
instead makes a retained-resource connection an unusable zombie and returns OK
before destruction. That OK can leave RESERVED or EXCLUSIVE locks blocking the
seal until cleanup; a lock-free zombie can instead coexist with a successful
seal. See SQLite's [close contract](https://www.sqlite.org/c3ref/close.html).

This is SQLite-level destruction under its API contract, not an independent
certificate that every OS descriptor close succeeded. The native observation
does not establish an I/O-error discriminator: upstream SQLite discards xClose
errors, and its unix VFS logs descriptor-close failure rather than returning it
through ordinary close. The [join evidence](../research/custom-native-storage-join.md)
distinguishes that source fact from the measured Apple build. The candidate
accepts this observability limit; an unreported destructor error cannot trigger
a close-result recovery branch, and no runtime log-consumption mechanism is
established here.

A reported cleanup error or BUSY makes cancellation sticky and leaves join
pending. If COMMIT is known successful, its outcome stays committed while
publication is blocked; only an unknown outcome takes outcome classification.
Neither condition undoes a commit or justifies replaying the operation.
Retain ownership until both resource destruction and worker exclusion hold.

Separate [native join controls](../research/custom-native-storage-join.md)
observe main-file closure and before/after-COMMIT data with statements, BLOBs
and backup sources on the measured native SQLite build. The observation hook
is experimental, not the proposed production destructor interface. The actual
runtime still owes complete resource accounting, worker and callback fencing,
and registration-based exclusion across path replacement. Neither native close
nor an old worker's exit supplies AX-effect completion or workbench drain.

The native owner initiates one synchronous resolution attempt immediately after
joining the uncertain writer and before reporting the failed selection. If join
cannot be established, retain ownership and report recovery pending. The first
attempt needs no user action; every later attempt requires an explicit recovery
action. The experimental `finish` and `resolve` calls expose these steps
separately for injection and inspection, and do not implement that scheduling.

Each attempt joins the previous connection and performs at most one new seal,
under the same exclusive runtime lease and the same-boot
premises for an intact store. It reopens through SQLite recovery before comparing:

| Retained state | Permitted observation and next step |
|---|---|
| No seal attempted yet, original outcome unknown | Require the exact original before or after image, including revision, epoch, boot and all records. Save `no-commit` or `committed` for the original operation. |
| No seal attempted yet, original native outcome already known | Preserve that authoritative result. Require its corresponding exact image as a consistency check, then seal; comparison cannot reclassify the result. |
| Current seal outcome ambiguous | Require that seal's exact before or after image. Preserve the original operation's saved outcome regardless of which seal image is found. |
| Current seal known not committed | Require only that seal's before image. Its after image is unexpected state, even if it has the next revision and a valid digest. |
| No permitted match, unreadable or invalid state | Retain the operation and cancellation; hand off to storage repair. Do not accept an arbitrary newer revision, older valid backup or matching record subset. |

A consistency mismatch after a known result is evidence of violated storage or
exclusion premises, including a possible unjoined writer. It blocks publication
and requires repair; it neither erases the saved result nor proves a unique cause.

Before issuing the next seal, replace the current seal descriptor with its full
expected before/after pair. Only a successful native COMMIT and joined writer
publish the original classification and clear this operation's pending claim.
A known no-commit seal narrows its permitted result to the before image. An
exception retains both possibilities until a later attempt compares them; neither
case releases the owner. Check the incremented revision before any mutation.
Exhaustion pauses the entire store, retaining every record and pending claim;
all peers' admissions, transitions, begin snapshots and attachments are blocked.
A justified new-epoch publication must reset the revision: no same-epoch seal
can succeed at exhaustion. Never wrap or publish an image the reader rejects.

Do not optimize away the seal when comparison finds the original before image.
Under SQLite's [rollback locking contract](https://www.sqlite.org/lockingv3.html),
a lingering predecessor's RESERVED lock can coexist with a reader of the old
image but prevents the seal's immediate writer lock; EXCLUSIVE blocks the read
itself. A failed seal or read retains pending ownership and any saved outcome.
This lock check detects retained writer locks, not every live connection or future callback,
and does not replace the join or runtime lease. Certified no-commit in the
failure table already has a joined rollback witness; image comparison alone
does not. The native controls reproduce RESERVED/EXCLUSIVE refusal while an
owned predecessor remains alive, including a v2 zombie whose close returned OK,
then successful sealing after teardown. They also show an old lock-free
connection writing after a successful seal, with
and without the main-file observer. The deployed runtime must prevent that
future execution independently; a successful seal is not its exclusion witness.

For example, an uncommitted Bind leaves Partial at revision 7. A seal that commits
at revision 8 but loses its result is resolved from its own 7/8 pair. A successful
seal at revision 9 still reports **Bind did not commit**, leaves Partial intact,
and leaves the opening cancelled. It cannot reinterpret the seal's commit as
Bind, recreate Full, or revive attachment. Promotion and deletion use the same
rule with their original role/position changes.

A resolved Arm that did not commit leaves Full Active; one that committed leaves
Armed Active. Neither may issue the cancelled native write. Even with issue
withheld, the Armed case cannot retire locally or clear Armed on storage evidence:
until the native contract establishes its synchronized live never-issued
disposition, it blocks every participating editor send, including legacy sends.
This storage-caused availability gap belongs in actionable recovery as well as
native completion design; it is not an accepted permanent refusal policy.

A resolved Complete that did not commit leaves Armed and still requires its
original established completion evidence for a new expected-phase disposition
commit; do not replay the native effect or blindly replay the uncertain write.
A committed Complete retains the accounted-for disposition (Full in the model).
Both outcomes leave the opening cancelled. The already-attached invocation
still needs terminal receipt retirement and acknowledgement/reclamation; Full
does not revive selection or supply a live no-attachment witness. Loss of the
owner also loses any merely live completion/never-issued witness and requires
the successor's separately justified recovery disposition.

A failed attempt ends with storage recovery pending; it does not schedule a
background retry. Once writable storage is restored, the next explicit recovery
action compares the retained pair and tries one seal. A selection arriving while
recovery is pending is refused without an opening, peer contact, queued work or
implicit retry, and reports that explicit storage recovery is needed. After
successful resolution, normal original-key retirement/reclamation may proceed and a new explicit
selection may be admitted once those obligations permit it. Even a successful
first resolution reports the original selection failed; it never resumes it.
Recurring I/O failure, invalid state or revision exhaustion uses the separately
required repair procedure; retrying forever is
not that procedure.

Result notifications carry the runtime lifetime, opening key and expected
operation/revision, including the current seal revision for a seal. They report
the native owner's saved state, and cannot perform another commit or clear a
newer pending operation. The temporary experiment's calls are synchronous; actual
queued callback rejection remains a runtime check. If the owner dies, the live
resolution descriptor is lost: a successor establishes exclusion, joins SQLite
recovery and consumes the durable obligation image under the existing recovery
rules. It cannot fabricate the original outcome or continue the old dialog from
that image. Earlier-boot and replaced/damaged state remain outside this route.

SQLite can roll back a whole transaction for some errors and leave it active for
others. Its [transaction error rules](https://www.sqlite.org/lang_transaction.html)
and [autocommit query](https://www.sqlite.org/c3ref/get_autocommit.html) are inputs
to joining the connection, not substitutes for outcome classification.
This candidate does not retry COMMIT on BUSY. Its sole serial connection has no
competing reader/writer and no unfinished statements at COMMIT, so that source
of BUSY is excluded by the experiment premises, not by the zero busy timeout.
An unexpected COMMIT error still takes the sticky-cancellation route, even when
SQLite would permit retry; this deliberately sacrifices that selection.

After process death, exact predecessor exclusion and the runtime lease must be
established separately. SQLite recovery joins the filesystem transaction; it
does not join another still-running worker. Read the complete current image
before interpreting either role. Retire and reclaim the predecessor's valid
Partial/Full Waiter first, even when an Active is armed. Failed waiter deletion
stops that recovery episode before its Active receipt. A later explicit attempt
retries deletion, then proceeds; unresolved errors require the separate repair
procedure. An uncertified armed Active remains occupied throughout.
Committed promotion is Active, even when no attachment was sent; rolled-back
promotion is Waiter. Never repeat an old reserve, Bind, arm, promotion or native
effect to discover which one happened.

## Boot and evidence scope

The intact-store recovery inference is limited to the same boot, an expected
epoch, correct SQLite/filesystem operation, joined writers and no outside
replacement, deletion, rollback or uncoordinated writer. Ordinary open refuses
an earlier-boot image, including an empty one. It cannot use Partial or Waiter
to release admission after power loss. The stronger synchronization settings
are prerequisites for that future argument, not a claim that a process-kill
experiment tested device caches, directory persistence or OS failure.

Routine boot rollover is a required startup path distinct from damaged-store
repair. Its design must cover a store independently established as intact and
current, holding no records, only LocalRetired records, or Partial records, without
requiring user repair merely because the boot changed. Preserve Partial until
its disposition is justified; matching an epoch alone does not establish
freshness or prove that a later Bind was never lost. Old Full/Armed records and
unacknowledged Receipts require explicit cross-boot completion/discharge rules;
the same-boot peer witness cannot erase them. Rollover must preserve obligations
across interruption. If automatic rollover cannot be justified, state its exact
user cost and resolve that adoption gap; ordinary refusal is not its design.
The present experiment implements no rollover, even for an empty store.

Cross-boot adoption must establish the exact deployed SQLite/VFS and storage
barriers for Bind/promotion-before-attachment and arm-before-issue, initial
database and registration publication, and loss of every marker. Alternatively
it must provide a verified quiescence-based epoch transition that does not use
old Partial/Waiter as no-send evidence. Until then, interrupted first use and
damaged/unavailable storage remain explicit unresolved adoption work. This
candidate does not accept permanent editor-selection refusal as the product's
repair behavior.

## Test seams and alternatives

The [temporary-storage experiment](../research/custom-native-storage-commits.md)
implements the complete-image transaction, key/revision checks and a serial
admission model against real SQLite files. It kills only its own child writers
at named SQL boundaries. Same-boot process termination, simulated callbacks,
SQLite READONLY/FULL errors and malformed records are separate controls. Native
leases, witnesses, cancellation sources and transport delivery remain abstract;
the actual companion/runtime must test them at its existing inert seam.

The experiment now contests repeated uncertain seals, failed rollback/COMMIT,
sticky cancellation, the no-replay guard, revision exhaustion and capacity held
through uncertain deletion. Its rollback and COMMIT failures use SQLite's SQL
authorizer, and its read-only failure uses SQLite query-only mode. They are real
SQL errors on temporary files, not filesystem flush or device-failure injections.
The repeated-seal descriptor and writer join are live same-process state; they
are not a durable repair protocol or an implemented runtime lease.

The native join instrument characterizes the resource/lock premise separately
from that Python model. It uses real C API close results, a forwarding main-file
close observer, and independent processes for reads and immediate seals. Its
plain lock controls omit the observer. Those probes use connection-default
synchronization to reach the locking operation directly; the predecessor uses
EXTRA/fullfsync. This is lock/lifetime evidence, not a durability measurement or
a tested Modaliser adapter. A successful close still needs the host-owned
worker/callback fence before resolution can publish.

The existing admission/receiver abstraction retains its atomic-commit premise.
It is rerun unchanged; it is neither composed with the storage experiment nor
evidence of disk durability. Concrete storage tests add physical slot reuse,
two-peer provisional admission and before/after-image interruption checks.

Whole-image SQLite replacement keeps the cross-record invariant inside one
transaction and bounds encoding work, at the cost of rewriting up to 1 MiB
per transition. Normalized rows could reduce writes but introduce more schema
and cross-row updates for at most 16 records; revisit if measured latency at
the real runtime is unacceptable. Per-record files plus renamed admission
metadata require a second commit protocol across files, so are not selected.
Neither alternative solves total storage loss or supplies native quiescence.
DELETE is chosen over WAL to keep the recovery file set to the main database
and rollback journal, avoiding WAL/checkpoint and shared-memory sidecars in the
repair contract; this gives up WAL reader/writer concurrency that a sole serial
owner does not need. It is not a claim that WAL with FULL lacks durability;
see SQLite's [WAL trade-offs](https://www.sqlite.org/wal.html).

The shipping library/configuration boundary and inert native dependency remain
governed by [decision-free libraries](../adr/0021-decision-free-libraries.md) and
[host-installed native reach](../adr/0023-native-reach-is-host-installed.md).
No storage ADR is adopted before the candidate's repair, runtime and platform
prerequisites are established; assess its durable format and recovery cost at
that agreement point.
