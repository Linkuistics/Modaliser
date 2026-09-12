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
| Arm | Publish write kind and captured application lifetime on Full Active before the write can be issued. Preparation and focus use the same rule. |
| Complete armed write | Replace Armed with the accounted-for completion disposition only with the native contract's certificate. Function return alone supplies none. |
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
Capacity is the union of committed positions and pending claims by original key:
a Reserve committed before result delivery still holds one position, not two.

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

For a live ambiguous outcome, reopen under the same exclusive lease, letting
SQLite finish recovery. Compare with the complete expected before and after
images, including their revisions. If exactly one matches, perform a successful
same-image commit with a new revision before publishing the classification.
This seals the observed state; it never replays the original operation or sends
anything. If neither matches, or the seal fails or is itself ambiguous, retain
the reservation for storage recovery. A further resolution attempt must account
for a possibly committed seal as well; an unexpected newer revision cannot be
silently accepted. The experimental resolver checks one successful seal only.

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
