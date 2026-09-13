# Native editor executor storage

Historical proposal rejected when the user removed crash recovery from
Modaliser. The requirements and adoption prerequisites below no longer
bind. See [Editor actions use live state](../adr/editor-actions-use-live-state.md)
and the [current handoff contract](../specs/vscode-native-editor-transaction.md).
Retained experiments and frozen reports describe this earlier proposal;
they are not acceptance evidence for the current design.

This is the intact-store persistence candidate for the
[native editor transaction](rejected-native-editor-transaction.md). It does not
adopt that protocol. Initialization, loss of every local marker, damaged-store
repair, routine boot rollover and the exclusive runtime lease remain adoption
prerequisites. An absent database is never evidence that the runtime was never installed.

The fixed encoding represents cached preparation separately from invocation-owned
writes. The format-4 candidate defers Cached publication to focus Arm or terminal
retirement, retains established reuse across initiation fencing, and preserves a
live owner's historical positive focus result through receipt storage failure.
Its application, cache and receipt semantics and recovered-state reader form the
candidate consumed by allocation and publication after their required reviews.
Recovery uses a host-enforced VFS synchronization boundary on the intended Apple
SQLite/local APFS profile; successful flush calls are measured, while physical
power-loss persistence and cross-boot release remain separate prerequisites.
Receipt decoding returns
a typed value independently of host phase; companion admission uses its own
bounded descriptors and history under the transaction's receiver contract.
The [encoding evidence](custom-native-storage-encoding.md#remaining-boundary)
records the scope; codec acceptance is not a complete transaction representation.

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
The candidate's [fixed format](#fixed-format) is exactly 8192 image bytes;
input fields are bounded before decoding or allocation. Revision exhaustion
refuses without wrapping. The older commit/seal experiment retains symbolic
short keys and opaque evidence. Its JSON fixture is an ownership abstraction,
not this format, an earlier deployed version, or a migration source.

The digest detects covered accidental changes. It is neither authentication nor
proof that this is the latest image: an older valid copy can pass every check.
Do not restore a backup, infer freshness from a matching digest, or treat
`integrity_check` as detecting lost obligations. Host-owned enrollment must bind
the expected epoch and boot independently of the database being opened. Its
loss is a repair case, not permission to choose the epoch found in a file.

## Fixed format

This format has a separate [encoding experiment](custom-native-storage-encoding.md).
It specifies representations and structural refusals. It supplies no authority
to enroll a store, assert a native disposition or accept an earlier-boot image.
The remaining peak journal and total-allocation contract must be established
before publication consumes the format.

### Database and singleton

The SQLite application ID is `0x4D444C31`, user version is 4, page size is 4096,
database encoding is UTF-8, and auto-vacuum is NONE. Read/write format bytes are
both 1 for rollback journaling. The main file is at most 4,194,304 bytes and
1024 pages, including free pages. A known temporary fixture explicitly sets its
page size, encoding and auto-vacuum before creating any table. A production
enrollment must do the same only after establishing publication authority.

The sole schema object is the ordinary rowid table `durable`, rooted at page 2,
with STRICT typing. No additional table, index, view, trigger, generated column,
default, collation or schema extension is accepted. Its columns are in this order:

| Column | Exact declaration and structural constraint |
|---|---|
| singleton | INTEGER PRIMARY KEY; CHECK equals 1 |
| epoch | BLOB NOT NULL; CHECK length equals 16 |
| boot | BLOB NOT NULL; CHECK length equals 16 |
| revision | INTEGER NOT NULL; CHECK at least 0 and less than 9,223,372,036,854,775,807 |
| digest | BLOB NOT NULL; CHECK length equals 32 |
| image | BLOB NOT NULL; CHECK length equals 8192 |

There is exactly one row, whose singleton is 1. The reader checks stored types
and extents as well as declarations; constraints alone are not an integrity
certificate. The experiment's fixed schema declaration is the canonical
serialization of this table. Its complete schema entry must match, including
that declaration's text. Equivalent hand-edited SQL also refuses. This deliberately
avoids a second SQL-equivalence parser; only the module creates valid schemas.
Changing a declaration requires a format decision, never automatic rewriting.
[STRICT typing](https://www.sqlite.org/stricttables.html) adds enforcement at
write time; it does not replace the closed reader.

Epoch and boot are nonzero 16-byte values. Boot is the byte value of the native
boot-session UUID, independent of its displayed case and hyphens. Epoch identity
comes from authorized enrollment. Revisions range from zero through
9,223,372,036,854,775,806; advancing the last valid revision refuses. The digest
is SHA-256 over, in order, the eight ASCII bytes `MDLSTR04`, epoch, boot,
revision as an unsigned eight-byte big-endian integer, and the 8192 image bytes.
Fixed extents make this concatenation unambiguous. It has no JSON escaping,
terminator, length prefix or host-endian integer. The domain bytes identify this
format; the digest's freshness and authentication limits above still apply.

### Positions and identities

The image concatenates exactly 16 records of 512 bytes, in physical capacity
position order. Integers are unsigned big-endian. All reserved and unused bytes
must be zero; they are not an extension channel. There is no unknown-field skip,
record count supplied by the input, optional trailing data or permissive decoder.

| Offset | Bytes | Field |
|---|---:|---|
| 0 | 1 | Phase: 0 Empty, 1 Partial, 2 Full, 3 Armed, 4 LocalRetired, 5 Receipt |
| 1 | 1 | Historical admission role: 0 none, 1 Active, 2 Waiter |
| 2 | 1 | Retirement evidence tag, below |
| 3 | 1 | Receipt outcome tag, below |
| 4 | 16 | Original executor identity |
| 20 | 16 | Original request identity |
| 36 | 16 | Assigned activation identity, or all zero when absent |
| 52 | 8 | Opening ticket, 1 through 9,007,199,254,740,991 |
| 60 | 1 | Peer address byte length, 1 through 103 |
| 61 | 103 | Exact UTF-8 peer address followed by zero padding |
| 164 | 44 | Bound peer process evidence |
| 208 | 48 | Accessibility preparation effect cell |
| 256 | 48 | Focus effect cell |
| 304 | 208 | Reserved zero bytes |

An Empty record is entirely zero. Every nonempty record has nonzero executor
and request identities and a role other than none. Assigned activation identity
is also nonzero. These are opaque 16-byte identities; encoding does not prove
their required non-reuse. Generate and retain them under their existing owner
lifetimes. Their framed representation is exactly 32 lowercase hexadecimal
characters without separators; no UUID version-bit restriction is added.

The opening key is the exact peer address, executor and request triple. The
ticket is additional immutable correlation, never a substitute for that key.
The complete tuple additionally includes activation. The peer address starts
with `/`, is valid UTF-8, and contains no NUL, C0 control or DEL character.
Its 103-byte limit leaves room for the native socket terminator; the terminator
is not stored or sent. Do not normalize Unicode, resolve aliases or substitute
another socket address. Oversize addresses refuse before opening; truncation
would create another identity.

Process evidence is eight four-byte audit-token words in native word order,
each serialized big-endian, followed by an eight-byte birth-seconds value and
four-byte birth-microseconds value. Word 5 is a positive signed-32-bit PID;
birth seconds are positive and microseconds are 0 through 999,999. The other
audit words retain their exact unsigned-32-bit values, including zero. All
peer process evidence belongs to the row's boot. Field validity does not establish
successful kernel capture, no descriptor transfer or predecessor death; those
remain the existing peer-retirement contracts. This representation is used only
for socket-peer evidence; it is not the type of an application's effect metadata.

### Application bindings

Each present effect carries a host-owned application binding with these fields,
relative to the beginning of its 44-byte binding:

| Offset | Bytes | Field |
|---|---:|---|
| 0 | 16 | Original executor identity, equal to the enclosing record's executor |
| 16 | 8 | Capture ordinal, 1 through 18,446,744,073,709,551,615 |
| 24 | 4 | Captured positive PID, at most 2,147,483,647 |
| 28 | 16 | Unused zero bytes |

All integers are unsigned big-endian. The original executor has the existing
nonzero identity domain; the PID and ordinal are exact integers, not booleans.
The ordinal names a retained application capture within that never-reused
executor identity. An executor allocates monotonically without wrapping and
never assigns an old ordinal to another capture. One executor/ordinal pair
must have the same PID everywhere in the image. A different executor may use
the same ordinal; successors retain the original binding in old records.
The stored PID supplies only a partial cross-record consistency check: conflicting
PIDs expose a malformed binding, but reuse of an ordinal at the same PID is
undetectable. It is redundant correlation, not the capture's identity source;
live equality reads the retained application observation, never this stored copy.
The candidate keeps these four bytes for that check rather than shrinking the
binding. No reader may use them for process lookup or native targeting.

The executor namespace and ordinal allocator belong to the Modaliser process.
Replacing a Scheme engine does not replace either or reset the allocator;
the host retains them across a joined runtime replacement. A new process has
a new namespace and an empty live capture owner. Cache reuse is keyed by the
complete binding and requires its still-valid retained capture; recapturing the
same application under a new ordinal cannot reuse an old preparation success.
If a new capture exhausts the ordinal domain, clear the last capture/cache entry
and refuse the capture without wrapping, resetting the allocator or changing
any invocation-owned binding or durable effect.

The [live capture contract](rejected-native-editor-transaction.md#application-capture-and-equality)
defines how a retained application and fresh host observations share a binding.
Binding equality compares all three fields. It is deliberately finer than
physical process equality: after invalidation, even the same application can
receive a new ordinal and require cold preparation. Neither PID, a launch date,
an object address/hash nor an invented audit token is a serialized substitute
for that live comparison. Using PID/launch-date metadata as application identity
would leave the live comparison unjustified; borrowing peer audit bytes would
require a separately established application capture interface. The owner-scoped
label avoids those unsupported premises at the cost of being unusable by a
successor to find the application. No ordinal is supplied by the companion.

These bytes record correlation, not a live reference or a native completion
witness. A successor cannot recreate the capture or a preparation cache from
them, target the stored PID, or infer that an earlier effect ended. It may only
retain and compare the binding while applying the existing recovery evidence
rules. If native quiescence later requires additional persisted evidence, that
requires an explicit reviewed format revision; these fields do not supply it.

Version 4 retains the application-binding bytes and preparation-only Cached tag.
It forbids standalone Full Cached/Absent publication: a hit publishes Cached
with focus Arm or, if it stops first, with its terminal Receipt. The reader
refuses versions 1, 2 and 3 and other unknown versions without rewriting or
migrating them. The digest domain belongs to version 4; changing only metadata
cannot validate an earlier-domain digest. No version has been deployed or
enrolled by this experiment. Framed receipts remain version 1 because their
value fields are unchanged and contain no application or native evidence.

### Effects, retirement and receipts

An effect cell holds a one-byte state, three zero bytes, and the 44-byte captured
application binding. State 0 Absent requires the entire cell to be zero.
States 1 Armed, 2 NotIssued and 3 Accounted require a valid binding.
NotIssued records the native owner's synchronized proof that initiation was
permanently disabled before issue; Accounted records its established completion
disposition for possibly issued work. Neither tag may be created from timeout,
SQLite success, native function return alone or a peer-supplied value. The native
quiescence design still owes the actual evidence for both tags, on live and
successor paths. The codec only validates their representation.

State 4 Cached also requires a valid binding and is permitted only in the
preparation cell. It records that this invocation selected a live cache hit and
did not arm or issue preparation. It is neither NotIssued nor Accounted, and
does not encode the success or completion of a write by this invocation. Its
durable presence cannot establish or repopulate a live cache. A Full record
with Cached preparation must have a non-Absent focus cell; Cached with Absent
focus exists only in a terminal Receipt.

Keep both cells through Full and Receipt: accounting for focus cannot forget
preparation. A present focus cell requires Accounted or Cached preparation, and
both cells must contain the same application binding. Accounted preparation
alone does not assert success: the live owner must also have the positive result
and current eligibility required by the transaction's preparation contract.
At most one cell is Armed. A record's
phase is Armed exactly when it has one Armed cell. Only an Active Full, Armed
or Receipt can have any non-Absent effect. Arm fills the write's Absent cell;
focus Arm on a hit also fills Absent
preparation with Cached in the same commit. Accounting changes only the Armed
cell without erasing the other.
These are representational requirements on the existing transitions, not a
new permission to issue, complete or retry a native call.

Retirement tags are 0 None, 1 LiveNoAttachment, 2 SuccessorPartial,
3 SuccessorWaiter, 4 NoNativeWork and 5 NativeQuiescent. Receipt outcome tags are
0 None, 1 focus-observed, 2 refusal, 3 cancelled, 4 expiry, 5 native-error and
6 executor-lost. No other value is defined.

All these are structural tags. In particular NativeQuiescent is a redundant
summary of the stored cells, not an independently captured witness. Reading it
cannot establish native quiescence. The closed disposition domain may need a
versioned revision when the native witness design establishes its result classes.

| Phase | Required combinations |
|---|---|
| Partial | No activation, no effects, no retirement or outcome |
| Full | Assigned activation; no Armed cell, retirement or outcome; a Waiter has no effects; Cached preparation requires non-Absent focus |
| Armed | Active, assigned activation, exactly one Armed cell; no retirement or outcome |
| LocalRetired | No effects or outcome; LiveNoAttachment permits either role and an optional learned activation; SuccessorPartial requires no activation; SuccessorWaiter requires Waiter with assigned activation |
| Receipt | Active, assigned activation, a nonzero outcome, no Armed cell; NoNativeWork exactly when preparation is Absent or Cached and focus is Absent, otherwise NativeQuiescent |

A focus-observed Receipt additionally requires Accounted or Cached preparation
and Accounted focus. Accounted focus alone is insufficient to choose that
outcome: the owner also owes the existing positive focus observation. Other
terminal outcomes can retain Cached preparation and NotIssued or Accounted
writes. NoNativeWork here means this invocation armed neither native write;
it does not deny a prior invocation's preparation. NativeQuiescent summarizes
discharged invocation-owned cells, not the Cached cell. Role remains historical
after retirement.

### Cached preparation transitions

The transaction's [live preparation policy](rejected-native-editor-transaction.md#preparation-and-route-checks)
owns establishment, invalidation and native eligibility. The store uses the same
exact opening key, expected role/phase, revision and image commit as other
transitions. A hit supplies no additional admission or native-completion authority.

| Event | Exact transition and permission |
|---|---|
| Hit chosen after offer | Full Active stays Absent/Absent. The original live owner remembers the complete binding and that preparation was skipped. No commit precedes marker inspection or ready. This is a one-time choice for the invocation. |
| Cold preparation | Full Active Absent/Absent becomes Armed with preparation Armed. Only an issued positive result, independent completion and known committed Accounted publication while still eligible can seed reuse. |
| Focus on a hit | One expected-image commit changes Full Absent/Absent to Armed Cached/Armed under the same binding. Capture, established reuse, cancellation and route/permit checks must pass before Arm and again before issue. There is no standalone Cached commit. |
| Focus after cold preparation | Full Accounted/Absent becomes Armed Accounted/Armed. The owner's positive preparation result and live eligibility remain required; Accounted alone is insufficient. |
| Focus disposition | Independently certified NotIssued or Accounted replaces Armed focus and returns to Full, retaining preparation unchanged. |
| Hit stops before focus Arm | One terminal commit changes Full Absent/Absent to Receipt Cached/Absent with NoNativeWork and the truthful non-success outcome. The retained live choice supplies historical provenance even if cancellation or invalidation since removed reuse. A successor lacking that choice cannot invent it. |
| Retirement after Arm | Keep both cells and require every armed effect's independent disposition before Receipt. Cached with discharged focus uses NativeQuiescent. Positive focus observation additionally requires Accounted focus; the transaction contract explicitly leaves stop-then-late-observation classification to native/runtime design. |
| Reclamation | Existing acknowledgement/peer-retirement rules alone can empty the exact terminal record. No hit bypasses durable reclamation or releases another record. |

Cached can only fill this invocation's previously Absent preparation cell, in
focus Arm or terminal retirement. It never replaces Armed, NotIssued or Accounted.
Once chosen, a hit cannot fall back to cold preparation in the same invocation,
even while the stored cell is still Absent. Invalidation fences initiation and
leaves the invocation's binding, hit choice and all committed cells intact. A
later explicit selection can take the cold path after the entry is invalidated.
A terminal commit cannot create preparation/focus debt: Cached records no write.

A hit needs no durable back-pointer to its preparer. The live entry was seeded
only after that earlier preparation was durably Accounted; global admission
still requires prior native work to retire before this invocation proceeds.
Any earlier receipt keeps its own reclamation obligation. Neither Cached nor
NoNativeWork discharges an earlier effect.

All commits obey the existing operation/join/seal protocol. A known no-commit
or uncertain outcome fences initiation, holds unresolved ownership and forbids
replaying the original pending operation. It does not erase established reuse.
An uncertain combined Arm keeps exact Full Absent/Absent and Armed Cached/Armed
images. After joined sealed resolution, the old image permits no-effect terminal
retirement; the new image still requires focus disposition, even if issue never
ran. Neither permits resuming focus or retrying preparation. A cancellation
arriving during a known commit similarly retains the committed cells without
continuation. The conservative seeding policy also excludes known no-commit
accounting followed by committed retry, and uncertainty resolved to committed
Accounted; an independently
retained completion certificate may later support a new guarded accounting
transition after resolution, but the cancelled seeding invocation stays
ineligible. This buys one establishment point, not stronger native evidence, and costs a cold write on
the next selection. The transaction policy comparison prices that cost. Cold
marker verdicts are consumed only after successful known Accounted publication
while still live; an error is accounted and retires without marker inspection.
The publication wait spends the existing initiation budget.

Receipt uncertainty likewise preserves the exact before/after pair, including a
hit's Cached-only terminal image if focus was never armed. Reclamation uncertainty
retains capacity until the deletion's outcome is resolved. Both leave a previously
established cache intact while its capture remains valid and no independent
invalidation event has occurred. A successful resolution seal counts as its own
durable commit, never as a native result or as cache establishment.

**Historical focus result.** An original live owner retains a positive observation
once obtained for this invocation after Accounted focus. Cancellation, refusal,
expiry or a failed receipt commit cannot revoke that historical fact. Further
initiation remains disabled. If receipt publication is known not to have committed,
or joined/sealed resolution selects its old image, a new guarded terminal
publication must still carry focus-observed. Refuse an attempted downgrade to
cancelled or another non-success outcome, and refuse success without the positive
observation. This is truthful reporting of an earlier observation, not a claim
that the target remains focused at receipt delivery. A committed Receipt is
immutable, including when only its notification or reclamation fails.

Under the existing same-boot, intact-current-store, joined-writer and excluded-
predecessor premises, a successor starts with no live capture, cache, hit choice
or focus observation. Full Absent/Absent can retire as executor-lost with
NoNativeWork. Cached with NotIssued/Accounted focus retains both dispositions
and uses NativeQuiescent; Armed focus still needs the separate native witness.
Accounted focus alone cannot reconstruct a historical positive observation:
an old pre-receipt image therefore retires as executor-lost, while an already
committed receipt is replayed unchanged, including focus-observed or a Cached-only
refusal. New work requires a fresh explicit selection and the successor's own
cold capture. Earlier-boot, missing, corrupt or stale images retain their
separate recovery requirements.

### Cross-record state and framed receipts

Across the image, opening keys are unique; tickets and assigned activations
are unique within each peer. All records for one peer carry identical bound
peer process evidence. At most one live Active and one live Waiter exist, and
when both exist their peers agree. Each peer has at most one Receipt; no live
Active for that peer can coexist with its Receipt. A same-peer Waiter can
coexist with that Receipt while acknowledgement/deletion holds admission.
LocalRetired occupies capacity without recreating either role.

The framed terminal receipt is a flat JSON object with exactly seven fields:
`version` (integer 1), `peer`, `executor`, `request`, `activation`, `ticket` and
`outcome`. Identity, ticket and outcome domains are as above; the outcome is its
text spelling. The receipt object is capped at 1024 UTF-8 bytes within the outer
64-KiB frame. No binary process/native evidence crosses this receipt surface.
`settled` and `focus-editor-native-settled` carry the same receipt value; their
existing phase/method envelopes and receiver state still determine admissibility.

Reject duplicate or unknown members, nested values, arrays, wrong types,
noncanonical identity strings, and non-integer ticket/version values, including
booleans and fractional/exponent JSON numbers. Object member order and insignificant
whitespace are immaterial. Replay encodes the retained fields in the order above,
with compact separators and literal UTF-8. Receipt equality compares the entire
typed value, including outcome; it does not compare a caller-selected subset or
require identical JSON whitespace.

The codec returns an immutable **Receipt** containing a complete **ReceiptTuple**
(peer, original executor, request, activation and opening ticket), outcome and
version. Decode takes only bounded bytes; encode takes only a validated Receipt.
Neither operation takes an expected host record, attachment flag, descriptor or
history cell. Decoding every defined outcome establishes value validity only.
The host's separate projection requires a valid durable Receipt-phase record;
Partial, Full, Armed and LocalRetired are not sources of a wire receipt.

Admissibility belongs solely to the transaction's
[receiver table](rejected-native-editor-transaction.md#dialog-and-recovery-surface).
Its expected complete tuple and any previously accepted immutable value come
from companion-owned state. Passing a host phase into the decoder would couple
two different owners and duplicate that policy. Returning a generic JSON mapping
would instead repeat domain checks and equality rules in every consumer. Closed
values plus an explicit host projection keep those checks local without granting
receipt admission or native authority to valid bytes. Format 4 and receipt
version 1 retain their encodings; this interface split requires no migration.

The table also owns supersession and finalization: a newer accepted begin stops
older initiation without settling a command; attachment may precede old command
drain, but navigation waits. Finalization records history only in ticket order,
and duplicates are acknowledged only while their exact value remains retained.
The live-assigned row assumes truthful host outcomes, so receiver acceptance
alone cannot certify native success, even for a live never-attached tuple. The
closed unattached-retired row explicitly refuses native-effect outcomes. These
are receiver rules and premises, not changes to the typed value domain.

### Decode and allocation order

1. Require the independently supplied expected epoch/boot and external runtime
   and path exclusion. Bound the main file to 4096 through 4,194,304 bytes before
   SQLite opens it. Read only the fixed 100-byte header; require SQLite magic,
   4096-byte pages and rollback format bytes both 1. Extent divisibility is
   checked only after playback, so an in-bound partial final page may recover.
   Missing, redirected or preflight-invalid input refuses before SQLite recovery.
   This deliberately refuses even damage that playback could repair, as priced
   below. Install the recovery synchronization policy before opening existing
   storage read/write without CREATE; every connection to this store uses it.
2. Before the first recovery-triggering read, schema compilation or row
   retrieval, install per-connection limits:
   LENGTH 16,384, SQL_LENGTH 4096, COLUMN 16, EXPR_DEPTH 32,
   COMPOUND_SELECT 1, ATTACHED 0, VARIABLE_NUMBER 16, TRIGGER_DEPTH 0.
   Verify the effective limits, disable trusted schema and set fullfsync before
   playback using the deployed library's verified flag-only setup. Defer
   schema-reading synchronous/journal_mode configuration and verification until
   the read snapshot ends. Compile only the
   module's fixed statements. SQLite documents that LENGTH also bounds an
   encoded row in its [limit contract](https://www.sqlite.org/limits.html).
3. Establish a read snapshot with playback complete and the recovered page size
   and physical byte/header envelope validated before any stored schema is
   compiled or a page ceiling is applied. Failure returns no image. The currently
   verified instance starts a deferred transaction and reads the main application
   ID: on the pinned Python-linked SQLite, that header-value read performs
   playback without loading stored schema. BEGIN alone and cached page size are
   not recovery evidence. Require recovered 4096-byte pages, the byte bounds,
   header guards and whole-page extent before setting the ceiling to 1024.
   Header rereads must observe current bytes, and this process must close no
   descriptor for the store inode while SQLite holds its locks. The experiment
   uses unbuffered reads and retains its header descriptor until SQLite closes.
   Neither mechanism proves path/runtime exclusion.
   The ceiling pragma can compile schema before applying the ceiling; only the
   byte/header bounds and connection limits precede that compilation. Verify the
   returned ceiling and actual page count, including free pages.
4. Require exact schema, application ID, version, encoding and auto-vacuum.
   Fetch at most two metadata rows to detect a non-singleton. Check every stored
   type/length before copying the image BLOB. Require expected epoch/boot,
   revision domain, digest and SQLite integrity before interpreting records.
   Keep the recovery/header read, schema validation, shape checks, BLOB retrieval
   and integrity check in that same read snapshot. A cooperating rollback-mode
   SQLite writer cannot commit between shape and copy. This adds coherence to
   the existing sole-owner premise; it does not admit competing runtimes or
   protect against path replacement, direct file writes or a replaced journal.
5. Require exactly 8192 bytes before any record parser runs. Each record's
   offsets are constants. Check peer length and zero padding before decoding
   at most 103 bytes of UTF-8; construct no collection sized from input.
   Validate field combinations and the bounded cross-record sets before returning.
   After completed playback, perform the recovery entry barrier while retaining
   the same read snapshot and descriptor bindings, including on a subsequently
   refused format. Only a completely validated image with successful barriers
   may escape. On an earlier read/I/O failure, join cleanup and retain recovery
   pending; no best-effort barrier converts that failure to acceptance. End the
   read transaction and close its owned resources on every exit. Ending this
   read publishes no application transition or resolution seal.
6. Check the receipt's byte cap before UTF-8/JSON decoding. A byte scan rejects
   arrays, nesting and more than eight member positions before the JSON parser;
   the parser then rejects duplicates and requires exactly the seven defined
   members. The extra scanned position lets duplicate detection be independently
   exercised; it never becomes an accepted eighth field. Framing must separately
   bound queued outer frames and callback delivery.

Deployment acceptance must re-establish this ordering against the actual linked
SQLite library and adapter, including all connection setup statements. Run the
hot-journal, cached-observation, recovered-wrong-page-size, partial-extent and
read-coherence controls, and inspect that library's schema-loading path. Pragma
schema flags and the first B-tree read are internal implementation details, not
a portable SQLite promise. The Python-linked instance alone cannot authorize
the deployed Apple library. The recovery synchronization boundary below is
independent of these format/order controls; its native probe is not a complete
deployed reader.

These are input and module-data bounds, not total Python/Swift/SQLite memory
measurements. They do not bound SQLite's complete schema/pager workspace, rollback
journal, filesystem allocation or simultaneous original/current-seal pairs.
Those peak bounds remain required from the allocation design; page count,
cache_size and journal_size_limit must not be substituted for them.

The reader adds one retained read transaction and one fixed-header descriptor,
plus the synchronization policy's bound main/journal and directory descriptors;
it still retrieves only one bounded image. Header rereads have a fixed 100-byte
request, with no allocation based on header fields. Recovery can write or extend
the main file, sync it and finalize its journal before the recovered envelope or
page ceiling is checked. The preflight main-file bound does not bound a hot
journal's size, advertised original extent or playback work. Allocation must
bound journal admission, pager/schema workspace before the ceiling, those
recovery writes, the retained snapshot/cache lifetime, and simultaneous original
and current-seal images. The reader creates no application write transaction,
but its recovery effects cannot be budgeted as an inert file read.

### Reader refusal and recovery

An intact 1-KiB-page database is a wrong format and refuses without being edited.
A damaged current header can instead pass preflight while journal playback
restores a wrong-format original; that recovered format must refuse before the
page ceiling even though SQLite has already changed the main file and finalized
the journal. Refusal after entering SQLite never promises unchanged files.

A partial final page within the initial byte bounds may enter ordinary playback.
The pinned pager restores the original extent before replaying pages. An owned
hot-journal control recovers the complete original image; a journal-free file
with a trailing partial page refuses at the post-read envelope check unchanged.
This does not make arbitrary truncation recoverable: missing original bytes
still require valid journal coverage. Sub-page and oversized files still refuse
at the initial extent bound.

Invalid magic, page-size and rollback-format headers retain the controlled
storage-repair route before SQLite opens them. Those guards constrain the parser
format entering SQLite; divisibility does not. The three damaged-header controls
recover only because their journal contains the original page one. Without that
coverage, including with no journal, playback does not supply a replacement
header. Repair must distinguish these cases rather than promise universal salvage.
The retained availability cost is controlled repair for preflight-refused damage
that has adequate recovery data. No process interruption inside playback or
power-loss torn write was measured; an inadmissible envelope after a torn write
is a separate fault assumption, not a demonstrated interruption result. This
remains a boot/repair adoption requirement and grants no header-patching,
journal-deletion, stale-backup or epoch-reset authority to the ordinary reader.

After BUSY, I/O failure or interruption, retain the expected epoch and all
possibly outstanding obligations. Join the owned reader/worker before retrying
under the established exclusion authority. Each retry starts validation again;
it may encounter untouched, partly recovered or fully recovered bytes. A fully
recovered database after an interrupted read still supplies no accepted snapshot
until a new complete read succeeds. If preflight or recovery still refuses,
preserve the database and journal for the host-owned repair actor. Boot/damaged-
store recovery must specify that actor's bounded same-epoch salvage or justified
epoch transition, its quiescence conditions, user steps and behavior when it is
interrupted. A synchronization failure takes the recovery-pending disposition
below even when the bytes now look valid or format refusal would otherwise be
final. File absence or readability alone grants none of that authority.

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
Exactly one matching row must change. Successful COMMIT at the native worker,
with the synchronization policy active and no retained barrier failure, is the
publication point. Only then may admission/capacity be released or dependent
transport/native issue be considered. A Scheme callback merely reports that
result; it cannot publish it, write again, or authorize another generation.

Application write transactions require the local SQLite rollback journal in
DELETE mode, synchronous EXTRA and macOS fullfsync, with effective settings
verified before each write transaction, after entry recovery and the read
snapshot have completed. The VFS synchronization policy below remains active
for each application commit and resolution seal as well as recovery. EXTRA adds the
journal-directory sync missing from FULL; fullfsync requests macOS's stronger
flush mechanism. These choices follow SQLite's
[synchronization contract](https://www.sqlite.org/pragma.html#pragma_synchronous)
and [fullfsync contract](https://www.sqlite.org/pragma.html#pragma_fullfsync).
Use one main database, no attached databases, WAL, memory journal or writable
schema, and no automatic migration. The proposed main-file ceiling is 1024
4-KiB pages. Deployment schema validation must check `page_size=4096` before
using that ceiling, and enrollment must explicitly create that page size. The
older commit experiment assumes the linked SQLite default. The separate format
experiment explicitly creates and verifies 4096-byte pages and refuses a valid
1-KiB-page database without modifying it. Journal space and
temporary memory need their own admission/preflight
bounds; `journal_size_limit` would not bound an in-flight journal.

### Recovery synchronization

The intended library is Apple's system SQLite through its unix VFS, on local
APFS storage. Its measured connection default is synchronous FULL (2), with
fullfsync off. Setting or reading synchronous/journal_mode can load schema and
recover before applying the setting; synchronous assignment inside BEGIN is
refused. With fullfsync set first, the measured hot-journal xSync still requests
NORMAL, the main xSync requests FULL, and DELETE requests no directory sync.
A later EXTRA pragma cannot cover that playback. The
[native synchronization evidence](custom-native-storage-recovery-sync.md)
pins this library separately from the Python reader and upstream source.

Choose a host-owned forwarding VFS installed before open and explicitly selected
for every store connection, including diagnostic reads, recovery, commits and
seals. SQLite documents [VFS shims](https://www.sqlite.org/vfs.html#vfs_shims) as
a supported extension surface. This policy is private to the store; it does not
replace the process's default VFS or change unrelated SQLite users. Forward the
underlying locking and I/O for the admitted main database and its named main
rollback journal, and require the following additional barriers. Other file
kinds, including statement sub-journals, temporary databases/journals, WAL and
super-journals, must return a clean SQLite open error before underlying open;
they must never abort the host or silently bypass this policy. Allocation must
establish that the admitted statements and library stay within this file-kind
surface, including spills, or supply a reviewed extension with its own bounds.
The pager probe's abort for unsupported kinds is a fixture limitation, not this
deployment refusal path.

| Boundary | Required completion before continuing |
|---|---|
| Journal xSync, including hot-journal recovery | After successful underlying xSync, directly F_FULLFSYNC the bound journal descriptor, then its retained containing directory. Both must succeed before SQLite may restore, truncate or overwrite the main database. |
| Main xSync | After successful underlying xSync, directly F_FULLFSYNC the bound main descriptor before reporting synchronization success. |
| Journal DELETE | Refuse deletion after any retained synchronization failure. Otherwise directly F_FULLFSYNC the bound main before forwarding unlink, then directly F_FULLFSYNC the retained directory after successful unlink, regardless of SQLite's syncDir flag. Only then report deletion success. |
| Every completed recovery read, including a cold open | The recovery entry barrier directly F_FULLFSYNCs the main and then its directory before an image can be accepted or later work can start. Retain the read snapshot and descriptor bindings through this barrier. A completed playback followed by format refusal still needs it. |

Each direct call must itself report success. No fallback to fsync,
F_BARRIERFSYNC, a successful base-VFS return or a later successful flush erases
a failed strict call. Returning SQLite's synchronization/deletion error and
retaining a native failure latch are both required; cleanup must not hide the
failure even if SQLite later returns success. The pre-delete main flush is a
conservative guard on every deletion path, including rollback cleanup; the
earlier main xSync is not optimized away. The entry barrier covers a predecessor
that died after unlink, so a cold open with no observed recovery callbacks is
not a reason to skip it.

The same policy on application commits and seals closes the next transaction's
boundary too. Configure/verify EXTRA and DELETE only outside a transaction,
after recovered-format validation; keep fullfsync enabled. The pinned recovery
ordering and all barrier paths must be re-established if the library, VFS,
filesystem or adapter changes.

Before every worker's first SQLite open, policy installation must compare the
linked sqlite3_sourceid() with the accepted native source ID in the
[source record](custom-native-storage-recovery-sync-evidence/source_record.json),
check the selected base VFS and host adapter identity against that accepted
profile, and explicitly select the owned shim. A library pathname is diagnostic
only: a dyld-cache image name need not name an on-disk file. Under publication's
exclusion, fstatfs on the retained store directory and main descriptor must
report APFS and MNT_LOCAL, with the expected mount identity. Journal descriptors
must satisfy the same mount condition when opened. Perform one checked directory
F_FULLFSYNC before permitting SQLite recovery; a missing, failed or untrusted
result refuses entry. These are runtime compatibility/capability checks, not
measurements of directory persistence. An APFS/local flag and successful call
alone cannot admit an arbitrary volume: publication and boot/repair must define
the acceptable-mount/device persistence premise and bind its evidence to the
registered store. Unknown profiles, mounts or capabilities take explicit
recovery/repair with obligations retained; no default or weaker fallback is
selected. A fresh check is required after joining a failed worker or changing
the bound mount. The native pager probe asserts its fixture's APFS/local flags
but implements neither this installation gate nor mount acceptance.

Registration must durably bind the epoch/store to a synchronization-profile
identity covering the accepted library, base VFS, adapter policy version and
mount/persistence contract. Publish it with enrollment before any operation can
escape; every entry compares it with the installed profile. Missing, malformed
or mismatching identity is unknown history, never permission to backfill a
profile stamp over existing bytes. Publication owns its encoding, atomicity and
exclusion; boot/repair owns justified migration or epoch transition when the
profile changes. The fixed image remains format 4 and receipts version 1.
This registration records intended enrollment policy, not proof that no outside
reader recovered the store: exclusive access and trustworthy history remain
required. Every participating operation, including diagnostics, must use the
policy from enrollment onward. A successful entry barrier cannot retroactively
certify earlier accepted Bind, promotion or Arm under weaker or unknown persistence.

The required property is that SQLite and the synchronization descriptor address
the same main/journal object throughout their shared lifetime, in the excluded
directory. This does not require access to private unix-VFS descriptor fields.
Opening both by the same path is admissible only inside publication's established
exclusion window: check descriptor/path device and inode equality at each open,
retain the directory binding, and prevent replacement between those observations
and all later I/O. Check the main database's supported
[HAS_MOVED file control](https://www.sqlite.org/c3ref/c_fcntl_begin_atomic_write.html)
before each entry barrier; a moved or unavailable result refuses. It is not a
journal identity check, and repeated stat/HAS_MOVED checks cannot by themselves
exclude replacement between calls. Publication must prove the complete
path-to-object argument and exercise replacement and surviving-descriptor
controls, not present a second pathname open as standalone proof. Retain all
handles for the owned I/O lifetime; no same-main-inode descriptor may close
while SQLite holds locks. The experiment relies on owned paths and one
connection per process; runtime registration, descriptor identity/cleanup and
callback fencing remain publication's duties. The
allocation design must price the descriptor lifetimes, VFS bookkeeping, each
additional flush, the read snapshot and all playback/journal workspace. A
timeout cannot kill a flush into completion or release its owner.

The frozen pager fixture observes five direct F_FULLFSYNC calls during hot
playback (journal, directory, main, pre-delete main, post-delete directory),
then two for entry; cold entry has two. Its later revision-changing commit has
seven: journal and directory twice, main, pre-delete main, post-delete directory.
The installation directory probe above is additional and is not implemented by
that fixture. These are observed operation shapes, not peak counts for all
statements, spills, seals or cleanup. Retain the repeated journal-directory,
pre-delete and entry calls deliberately: elision would introduce per-file and
prior-path state into failure/cleanup handling. Keep fullfsync enabled as the
underlying policy even though checked direct calls can repeat its work. The
forwarder observes base xSync calls/flags, not Apple's internal syscall count;
upstream source cannot turn those into measured Apple F_FULLFSYNC totals.
Allocation must price both base and direct synchronization for the actual
statement profile, without inferring a latency bound from these counts.

### Barrier failure, retry and restart

For an ordinary enrolled-store entry, before validation and successful barriers,
only bounded reader preflight, owned recovery/validation I/O and its cleanup may
proceed. No accepted image,
begin snapshot, admission/capacity release, new application transaction, seal,
attachment or dependent native issue may proceed. This is a storage gate,
independent of native quiescence and of the current read's format result.
Authorized first publication remains the enrollment actor's separate procedure;
ordinary entry failure cannot invoke it as implicit initialization.

A failed, interrupted or lost-result barrier retains recovery pending and the
expected epoch/boot, all known records and all possibly outstanding obligations.
It does not promise unchanged files: playback may have partially restored the
main, or unlink may have succeeded before directory synchronization failed.
Even when a direct flush completed but its result was lost, treat that attempt
as uncertain. Permanently fence new work through the failed worker, retain any
known application COMMIT result and original/current-seal image pairs, and join
all its resources before another connection acts. Owned rollback/close may do
further cleanup I/O under the same policy; cleanup success cannot publish this
failed attempt. Preserve the remaining main/journal pair without hand deletion,
renaming, patching or restoring an old backup.

Each joined retry reopens under the same exclusion and full policy, repeats
complete reader validation and the recovery entry barrier even when no journal
is visible, and returns no partial snapshot. A valid image plus successful
barriers permits the existing resolver to compare its permitted image pairs and
attempt at most one new seal; it does not replay the original operation or
substitute the barrier for that seal. A known native COMMIT remains
authoritative; mismatching recovered state requires repair rather than
reclassification. A failed seal retains its own outcome and pair separately.
The immediate first resolution attempt and later explicit-recovery retry policy
remain as defined below. Ordinary selections neither retry nor queue themselves;
successful recovery requires a fresh selection after obligation discharge.

After process interruption a successor never trusts the predecessor's volatile
barrier status. It joins/excludes that predecessor and starts the whole entry
again. If the journal remains or reappears before any accepted later operation,
SQLite may repeat rollback under the enforced journal/main/directory ordering.
If unlink already completed, the entry barrier still completes before use.
The ordering argument is conditional on successful flushes persisting their
data and directory changes across failure: once deletion is durable, an old
hot journal cannot resurrect and roll back a later accepted commit. The
deliberate stale-journal replacement control shows that SQLite will in fact
replay such an older journal over a newer valid commit; SQLite's format/revision
checks alone are not freshness protection. Runtime/path exclusion and the
persistence premise are therefore indispensable.

Across power loss, successful calls in a live process establish neither that
premise nor historical freshness. Apple's documented F_FULLFSYNC requests a
device flush; the device and filesystem still have to honor it. The native
experiment records successful file/directory calls and process exits, with no
power cut, torn-sector or lost-device-cache measurement. Boot recovery must
establish the deployed persistence/freshness argument before using old
Partial/Waiter as no-attachment evidence, or use its separately verified
quiescence-based epoch transition. Unknown history, refused headers and absent
recovery data stay with that actor's bounded salvage/repair procedure. A barrier
failure supplies no reset authority and does not waive usable recovery when
flush capability or storage remains unavailable.

Pragma-only setup is rejected because it acts too late for recovery. A
post-read directory flush alone cannot enforce journal and main persistence
before playback/unlink, or expose a failed stronger flush hidden by a VFS
fallback. A bundled SQLite with an EXTRA default changes the deployment and
update burden, and still needs its actual VFS flush/failure contract verified;
it is not selected. WAL would change recovery, checkpoint and resource rules
without removing the need for the platform persistence premise. The chosen
policy retains the existing format and single-main/journal layout at the cost
of additional flushes and owned descriptors. No latency bound is inferred.

The rollback journal is part of the store. After the reader's strict preflight,
open the existing database read/write without CREATE and let SQLite recover an
interrupted transaction before validating the recovered format and reading the
image. Never delete or rename a hot journal to make an open succeed. SQLite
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
| Arm | Publish write kind and the original invocation's application binding on Full Active before the write can be issued. On a hit, atomically fill preparation with Cached and focus with Armed; there is no earlier cache commit before inspection or ready. Cold preparation/focus use their owned Arm transitions under the same binding. A committed-but-unreported Arm stays Armed and cancelled after resolution; its missing never-issued disposition remains a native-contract prerequisite. |
| Complete armed write | Replace Armed with the accounted-for completion disposition only with the native contract's certificate. Function return and storage sealing supply none. Resolution preserves Armed on no-commit or the accounted disposition on commit, with cancellation sticky in both cases. |
| Retire locally | Publish LocalRetired using the live joined no-attachment witness, or valid successor Partial/Waiter evidence in the permitted boot scope. Clear only that record's live admission role. |
| Retire with receipt | Publish the immutable complete-tuple receipt with its native retirement evidence and clear only its admission role. A hit stopping before focus Arm atomically fills preparation with Cached in this Receipt, leaving focus Absent and using NoNativeWork. A live no-send owner must instead retire locally. |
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
| Recovery or strict synchronization failed, or its completion is ambiguous | Recovery pending; retain obligations, claims and any known operation outcome. Re-enter through complete validation and successful barriers before classification or any new seal. A format refusal cannot hide this condition. |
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
through ordinary close. The [join evidence](custom-native-storage-join.md)
distinguishes that source fact from the measured Apple build. The candidate
accepts this observability limit; an unreported destructor error cannot trigger
a close-result recovery branch, and no runtime log-consumption mechanism is
established here.

A reported cleanup error or BUSY makes cancellation sticky and leaves join
pending. If COMMIT is known successful, its outcome stays committed while
publication is blocked; only an unknown outcome takes outcome classification.
Neither condition undoes a commit or justifies replaying the operation.
Retain ownership until both resource destruction and worker exclusion hold.

Separate [native join controls](custom-native-storage-join.md)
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
to release admission after power loss. The enforced synchronization boundary
is a prerequisite for that future argument, not a claim that a process-kill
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

The [temporary-storage experiment](custom-native-storage-commits.md)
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

The admission/receiver abstraction retains its atomic-commit premise and now
checks ticket-ordered history on first receipt as well as late command drain.
It is neither composed with the storage experiment nor
evidence of disk durability. Concrete storage tests add physical slot reuse,
two-peer provisional admission and before/after-image interruption checks.

The [typed receiver experiment](custom-native-storage-encoding.md#companion-receiver-model)
uses the receipt codec with two companion descriptor cells, one history cell
and an independently pending command. It exercises complete-tuple correlation,
semantic duplicates, immutable conflicts, first unattached receipts, retained
capacity refusal and successor isolation. It assumes the transaction's truthful
snapshot, stream identity and close/join premises; it does not test actual
callback delivery or provide a host record as receiver evidence. Allocation must
still price these bounded values, the in-flight decoded receipt and all storage
image pairs; the fixture's cell count is not a byte-allocation measurement.

The [cache transition experiment](custom-native-storage-encoding.md#cache-transition-model)
adds deterministic ownership traces over the fixed-image codec, with an
independently driven simulated native effect and both outcomes of interrupted
commits. It does not compose the SQLite writer or the complete seal machine;
joined/resolved publication is an input to this model. Its live cache, native
success, completion certificate and focus observation are separate facts. Those
facts still need actual host enforcement and native evidence before adoption.

The [recovered-state reader experiment](custom-native-storage-encoding.md#recovered-state-reader)
uses real owned-child hot journals and a matching SQLite source identity. It
separates cached page-size observation from recovery, checks recovered width
before the ceiling, admits in-bound partial extents for playback, preserves
reader preflight header refusals with journal-conditional salvage, and
contests the read snapshot with a cooperating process. Progress-handler
interruptions cover entry and completed playback followed by read failure;
they do not inject a kill or I/O failure inside playback. Its connection-default
synchronization cannot be upgraded to EXTRA retroactively by pragma setup.
Per-deployed-library source/order and coherence controls remain required.

The separate [native synchronization experiment](custom-native-storage-recovery-sync.md)
measures Apple's recovery sync flags and deletion requests, then adds checked
direct file/directory flushes at the VFS boundary. Owned hot journals, cold
opens, failed/lost-result flushes, process exits, format refusal and a later
commit exercise that policy; deliberate stale-journal replacement demonstrates
the rollback hazard. These controls use a minimal schema, and do not implement
the complete format reader, a resolution seal, the runtime/path lease or a
native-effect transition. No power-loss, hardware-cache or APFS metadata-
persistence witness is supplied. The source, syscall-return and cross-boot
acceptance boundaries remain distinct.

Whole-image SQLite replacement keeps the cross-record invariant inside one
transaction and bounds encoding work, at the cost of rewriting the fixed 8-KiB
image per transition. Normalized rows could reduce writes but introduce more schema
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
