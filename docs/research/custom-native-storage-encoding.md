# Native editor storage encoding experiment

This is retained evidence for the rejected crash-recovery proposal.
Its recovery prerequisites no longer bind the editor handoff; see
[Editor actions use live state](../adr/editor-actions-use-live-state.md).
Frozen reports record the earlier subjects and contract, not current acceptance.

The [fixed-format candidate](rejected-native-editor-storage.md#fixed-format)
replaces the proposed open-ended image encoding with sixteen fixed 512-byte
records in one 8192-byte BLOB. This experiment exercises that byte contract and
its exact singleton SQLite schema using temporary files. It is a design
instrument, not the production store, enrollment or an editor-focus result.

The fixed image keeps the existing complete-image commit interface while making
every field position and extent independent of input lengths. A closed JSON
image was the alternative: easier to inspect by hand, but needing object/depth,
duplicate-field and decoded-size policies for the entire store. Fixed positions
cost space for empty records and require a format change for new fields. The
bounded receipt remains JSON because the transaction already uses framed JSON.
The candidate is not yet adopted, so this reversible format choice does not
earn an ADR; the storage and recovery trade-off still needs its agreement point.

## Contract and source basis

The [codec](custom-native-storage-encoding-evidence/format_model.py) is the exact
experimental representation. Its `SCHEMA` declaration fixes the canonical SQL
serialization described by the spec's column table. It accepts no extra schema
objects or unknown record bytes. Socket-peer process evidence preserves eight
audit words and the birth stamp; the codec does not perform a kernel capture.
Application bindings have a separate type and byte domain. Preparation
and focus have separate cells so accounting for the latter cannot erase the
former. NotIssued and Accounted are stored dispositions, not certificates
created by reading them. Cached is separate preparation provenance for a skipped
write. The native quiescence work still owns actual completion predicates.

SQLite's [file format](https://www.sqlite.org/fileformat2.html#the_database_header)
places the page size in the fixed database header; the reader checks it in
preflight, triggers recovery, then checks the recovered page size and physical
envelope before applying the 1024-page ceiling. The fixture sets
4096-byte pages before creating its table. Its [STRICT table](https://www.sqlite.org/stricttables.html)
adds write-time type enforcement, while the reader separately validates schema,
row count, stored types, byte extents and checksum. SQLite's
[limits](https://www.sqlite.org/limits.html) support per-connection row, SQL and
expression bounds. These are not a complete native allocator cap. The format
allocation child retains SQLite workspace, journal and image-pair peak budgets.

The original [commit/seal experiment](custom-native-storage-commits.md) remains
an independent ownership abstraction using symbolic identities, JSON and opaque
detail. Its large fixture is useful for transaction spill controls. That
fixture is neither this schema nor an earlier deployed format. Its retained
report and executable subjects are unchanged; it was not rerun for this new
codec. Receiver history ordering is contested separately in the admission model;
the candidate tags do not discharge any model's assumed native witness.

Graph project discovery and coverage could not start because the CLI reported
an active incompatible generation. No project, generation, pagination or
coverage was established. Source fallback read the named storage model and
candidate/review artifacts; no other session was stopped and no claim about
the rest of the production repository follows.

## Host application binding

The effect metadata now records an original executor identity, capture ordinal
and captured PID, with canonical zero padding. It no longer pretends that an
application metadata read obtained the socket-peer audit token. The
[application-binding contract](rejected-native-editor-storage.md#application-bindings)
and [live capture rules](rejected-native-editor-transaction.md#application-capture-and-equality)
define this candidate. Database user version 4 and digest domain MDLSTR04 refuse
the earlier experimental layouts; receipt JSON remains version 1. No migration
or production store is introduced. The PID is retained only for the partial
cross-record consistency check: differing PIDs for one executor/ordinal refuse,
but reuse at the same PID is undetectable. It supplies no live comparison or
target lookup. Binding bytes are unchanged. Format 4 forbids the former standalone
Full Cached/Absent publication, while retaining Cached-only terminal receipts.
Versions 1, 2 and 3 refuse without changing their files.

Apple's [PID documentation](https://developer.apple.com/documentation/appkit/nsrunningapplication/processidentifier)
directs callers to compare application objects. Its
[class documentation](https://developer.apple.com/documentation/appkit/nsrunningapplication)
also states that the object survives exit and that time-varying properties follow
the main run loop. The inspected macOS SDK 26.5 `NSRunningApplication.h`
has SHA-256 `b7fa5d5b933aef2165268305c631c2e8c617ba55234f83250b37cd9db1899f5e`;
it additionally describes observable PID changes on automatic termination.
These are interface facts, not a native experiment proving the intended
Modaliser actor observes fresh state.

The design uses retained application equality plus an unchanged positive PID
and supported/running checks. An original executor assigns monotonically
increasing ordinals to captures; invalidation cannot recycle them. The same
physical application can receive a new binding after invalidation. This
conservative equality costs cache misses but never recreates live evidence from
a stored label. An invocation's old binding remains immutable even when the
one last capture entry changes. Executor identity and the allocator have Modaliser
process lifetime: Scheme engine replacement joins the runtime while the host
retains this owner and its ordinal counter. A successor process starts empty
under a new executor. Preparation reuse is keyed by the complete binding and
requires its valid capture; an equal object recaptured under another ordinal
cannot hit the old cache. Native effect retirement is a separate question.

Using PID/launch-date metadata as application identity was considered, but it would still
need a justified live identity comparison and would invite recovery to use an
unproved process key. Borrowing the socket-peer audit representation would need
a separately established application capture interface; no such capture is
supplied here. The chosen owner-scoped binding is sufficient for correlation
while the live reference exists, at the explicit cost that a successor cannot
use it to find the application or certify an armed effect. The native witness
design may require more durable data and a reviewed format revision. This is
a reversible candidate choice and earns no new ADR. The current trade-off and
rejected alternatives also bind in the storage and transaction specs.

`ApplicationCaptures` is a bounded executable mapping model, not an AppKit
adapter: an opaque `instance` equality label represents `isEqual`, and fixture
inputs state whether an observation is available, supported and running. Tests
use separate equivalent observations, unequal instances at one PID, a changed
PID, invalidation, termination, ordinal exhaustion and a new executor. The model
contains one retained entry and scalar ordinal; the process-owned allocator's
lifetime and executor immutability are premises, not tested host enforcement.
Old immutable values retained
by a test stand for invocation-owned bindings. It assumes truthful observations,
never loads storage as a live capture, and exercises no AX operation. It does
not itself model preparation success, caching, cancellation or uncertain commit
recovery; the separate cache model below now exercises those transitions through
this codec. The frozen retained
observation cannot change its supported/running flags: only the fresh input's
flags are tested. The live contract requires both sides; retained-side changes,
freshness and host ownership across engine reload remain runtime acceptance.
Exhausting a new ordinal clears the last entry and refuses capture while retaining
the exhausted counter and existing invocation bindings. This does not establish
a usable runtime recovery disposition for an exhausted owner.

## Cache transition model

The [cache model](custom-native-storage-encoding-evidence/cache_model.py) and
[deterministic traces](custom-native-storage-encoding-evidence/test_cache.py)
exercise the [cache transition contract](rejected-native-editor-storage.md#cached-preparation-transitions).
Each commit constructs a complete before/after Snapshot through the real fixed
codec; the trace chooses committed, known no-commit, or uncertain old/new outcome.
One pending operation holds the image pair and bars further mutations. Joined
resolution with an independently established seal publishes the selected image
at a new revision without invoking the original operation or restoring native
progress. This models the consumer of the existing resolution contract,
not a second SQLite writer or seal implementation.

NativeWorld keeps issued-but-uncertified work independently from stored cells.
An ordinary successful call return leaves that work pending. Separate environment
events supply Accounted completion or a successor's NotIssued certificate;
the original live owner can instead certify never-issued work only after
cancelling initiation and retaining knowledge that issue never ran. These
are explicit truthful-evidence premises, not a way to obtain a platform witness.
Seeding requires a positive preparation result, known committed Accounted state,
valid capture and no prior cancellation. This conservative single establishment
point is a policy choice, not a native-safety requirement: even known committed
accounting retry or resolved-new accounting after a storage fence cannot seed.
Four such cold interrupted selections cost four preparation requests and sixteen
durable commits after known no-commit retries, or twenty with one resolution seal
per selection, for stable and alternating applications alike. The traces assert
each committed operation count separately. Established reuse survives cancellation
and storage failure. A hit chooses live-only provenance; the next focus Arm or
terminal Receipt publishes Cached with no extra commit. Focus retains its own
Arm, certificate and positive observation.

The traces start at a fixture-supplied Full Active after admission, attachment
and offer. They do not derive those events, run a second same-peer queue, model
peer command drain or compose the companion receiver. Route/permit validation is
a supplied precondition; marker inspection consumes the terminal verdict after
bounded observation and models its consequence for reuse, not individual polls
or native correspondence. On the cold path, inspection requires successful known
Accounted publication while still live. Error preparation is accounted and retires
as native-error without consuming a marker verdict. Publication latency spends
the normative initiation budget but is not timed here. NativeWorld can
independently lose
target preparation without changing the host capture. The owner must then refuse
the hit, invalidate reuse, and permit cold preparation on a later explicit
selection. The marker's eventual visibility is an environment input, not a model
guarantee. Four persistently missing-marker selections from cold alternate cold
and hit refusal, costing two requests and twelve commits. The transaction's
Alternatives section compares this next-selection escape with same-invocation
cold fallback; those fallback costs are derived, not an executed runtime.

The cache traces do not import the admission/receiver or SQLite resolution models.
The receiver's history change and separate Quint verification are described below;
neither is credited as cache evidence. SQLite resolution subjects remain unchanged.
Same-boot freshness, exclusion, writer join and resolved seal success remain supplied premises.

| Trace family | Observable discriminator |
|---|---|
| Successful reuse | One cold preparation becomes durably Accounted; a later hit leaves Full Absent/Absent unchanged until atomic Cached/Armed publication, issues only focus, and retains Cached in its focus-observed Receipt. |
| Failed or late preparation | Return without certificate cannot account; error cannot seed or authorize focus; cancellation before known successful accounting permanently blocks seeding. |
| Invalidation and refusal | Capture change preserves committed Cached/Armed bytes and requires focus disposition. An unavailable capture at the next opening also clears reuse. Disposal drops capture/cache while preserving issued focus debt. Cold marker refusal retains established reuse; a subsequent hit/marker refusal invalidates it. A target-loss event with unchanged capture leads to a later explicit cold preparation, never a retry in the failed invocation. |
| Interrupted publication | Combined hit/Arm, cold-path focus Arm, focus accounting and receipt commits exercise old/new images. Pending ownership blocks retirement; a seal cannot replace join. Resolution never resumes initiation and retains independently established reuse. |
| Terminal storage | Known no-commit and uncertain old/new receipt/reclamation keep reuse, fence the invocation and hold capacity until its outcome is resolved. Disposal then clears the entry. |
| Historical outcome | Known no-commit and uncertain receipt-old retain a live positive focus observation for new guarded retirement. Fabrication and downgrade are separately refused. A successor uses executor-lost for an old pre-receipt image and replays any committed receipt unchanged. Unfocused hit retirement also checks both successor images. |
| Native authority | One control removes cancellation and reconstructs every live field from stored labels, then exercises the real issue path: original-executor authorization must refuse. A separate original-owner fixture supplies agreeing labels without a retained capture and must refuse at capture presence. |
| Prior work | Cancellation leaves issued preparation/focus pending, blocks another opening and cannot create NotIssued. Focus accounting/retirement preserves the earlier preparation cell. |
| Policy cost | Four stable completed focus selections request preparation once and commit 18 times; four alternating selections request it four times and commit 24 times. Interrupted workloads separately count requests, committed Arm/account/receipt/reclaim operations and successful seals. |

The transaction spec's
[Alternatives considered](rejected-native-editor-transaction.md#alternatives-considered)
derives separate Cached publication, combined publication, implicit Absent
preparation and always-preparing through cold/hit, pre-focus refusal and
successor/uncertainty paths. Only the chosen policy is executed here; alternative
counts follow their stated transition obligations. Equal recovery permission
does not establish native timing or prove an alternative implementation.

The interrupted cost traces carry four selections each through reclamation.
Stable cancellation after seeding costs one preparation and ten commits;
before seeding it costs four preparations and sixteen commits. Cancelling after
focus Arm but before issue costs one preparation and eighteen commits, including
NotIssued accounting. Stable no-commit receipt/reclamation still costs one
preparation and ten durable commits (failed attempts commit nothing); uncertain
old/new outcomes with one successful seal each cost fourteen. Alternating
captures cost four preparations with respectively sixteen, sixteen, twenty-four,
sixteen and twenty commits. These literal counts are checked against the
model's operation ledger; a mutation dropping seal cost must fail its assertion.

Format 4 uses MDLSTR04 with the same field extents and receipt fields. Cached-only
retirement retains NoNativeWork because this invocation armed no write. Its
terminal provenance neither describes the earlier preparer's debt nor authorizes
clearing it. Cached with a focus disposition retains NativeQuiescent and both
cells. Full Cached/Absent now refuses: the chosen path cannot produce it.

These are finite scripted traces, not exhaustive exploration. The fixture can
observe native debt and select crash outcomes because both are simulated.
Its positive focus observation precedes cancellation; pending confirmation and
late native-result classification remain unmodeled. It does not inject a SQLite
crash into a cache transition, implement repeated
uncertain seals, or establish fresh AppKit observations, native completion,
process exclusion, power-loss durability or keyboard delivery. It does not
measure preparation-loss frequency. Repeated/cold-tree cost, interruption,
persistence and actual completion still need runtime controls. Read validation,
allocation and the actual companion retain their separate requirements.

## Companion receiver model

The [receiver model](custom-native-storage-encoding-evidence/receiver_model.py)
and [receiver traces](custom-native-storage-encoding-evidence/test_receiver.py)
exercise the [transaction receiver table](rejected-native-editor-transaction.md#dialog-and-recovery-surface).
The codec now returns an immutable Receipt with a complete ReceiptTuple, version
and outcome. Its byte decoder takes no host Record, expected tuple or attachment
flag. Encoding takes that typed value. The separate host projection still
requires a valid durable Receipt-phase record; a LocalRetired record cannot
produce a wire receipt. The seven-field JSON bytes, format-4 store and digest
domain are unchanged.

The chosen interface keeps domain validation and semantic equality inside the
codec and admission inside the companion. Passing receiver state into parsing
would duplicate the transaction policy and couple unrelated owners. A generic
mapping would repeat type/domain/equality checks in consumers. The explicit
host projection makes the conversion visible without giving storage a receiver
policy. This is a reversible candidate interface, with no new ADR or production
adapter.

Companion contains exactly two optional Descriptor cells and one optional
Receipt history cell. Each descriptor owns its complete tuple, attachment and
retirement state, cancellation and any accepted receipt. A separate scalar
holds the original pending command key; a descriptor's navigated bit prevents
restarting its abstract command after settlement. Accepted begin cancels every
older descriptor and retires retained unstarted ones. A current descriptor can
attach while an old command drains, but its command cannot begin until that drain.
Receipt acceptance can set cancellation
and retain the receipt, but cannot clear that command. Only its exact settlement
event can release it. Six permutations of receipt arrival, command settlement
and a later waiter begin check both retained ownership and successor isolation.
These are deterministic finite traces, not exhaustive schedule exploration.

| Receiver case | Discriminator |
|---|---|
| Domain versus admission | All six defined outcomes decode without a receiver. A first unattached-retired receiver accepts only its table's four no-effect outcomes; focus-observed and native-error refuse without mutation. Assigned live tuples follow their separate row, with truthful host outcomes assumed. |
| Identical and conflicting values | Reordered/whitespace-padded JSON equals the entire retained typed receipt. Every defined retained outcome can be replayed. A different valid outcome refuses in both history and a command-draining descriptor, preserving the original value and precise refusal reason. |
| Complete original tuple | Peer, executor, request, activation and opening ticket each have a changed-field refusal against descriptor and history. A live dialog has its own independently supplied tuple. |
| Absent or successor state | An unknown receipt cannot create history. Permitted eviction makes a late old receipt refuse without changing the newer descriptor or command. A fresh replacement peer starts empty; rewriting the old peer address still cannot find the original tuple. |
| Bounded retention | The reachable unnamed command-draining descriptor plus named active descriptor refuses another begin without mutation. The separate two-named-unattached-retired case is a robustness input outside legal host waiter-replacement ordering; it also checks unnamed history preservation and asserts equality with the fixed mutation pre-state. An omitting snapshot can reclaim an inert cell; attached/command-owned cells remain. Unknown, duplicate, foreign, overlong and stale snapshots refuse before mutation. |
| History ordering | Late command completion and a first older receipt consume their own descriptor while retaining a newer receipt. A subsequent absent old replay refuses. Complete-tuple ownership and ticket ordering remain separate comparisons. |
| Dialog lifecycle | Retained old unstarted descriptors cannot attach after a newer begin; old attached descriptors cannot initiate commands. A current attachment may precede old drain, and an abstract command cannot restart after settlement. Each obligation has its own restoring mutation. |

The live-assigned row intentionally assumes truthful host outcomes rather than
checking attachment to validate success. The before-offer test injects all six
domain-valid outcomes into that row, including success on a never-attached tuple;
it tests this admission limit, not legal host production of those values. The
closed unattached-retired row has the explicit four-outcome restriction. Both
receiver instruments follow this distinction; it grants no native authority.

The first-old-receipt case exposed a gap in the earlier Quint receive transition.
Its ordinary prelude locally retires an old unattached host opening, promotes
the waiter, then stores and accepts the waiter's receipt. The companion still
holds the original inert descriptor. Injecting a first domain-valid old receipt
then overwrote the newer unacknowledged history. The initial final expectation
failed; retaining the newer ticket makes it pass. The host's LocalRetired record
cannot actually emit that input: this contests the receiver against an injected
value, rather than creating another legal host receipt path. The separate
[admission report](../specs/models/editor-admission-verification.json) retains all
earlier traces and controls, adds the named trace and its restoring mutation,
and repeats the two bounded simulations. A verbose trace diagnostic hit a Quint
recorder assertion and supplies no evidence; ordinary test output and the frozen
verifier supply the reported results.

The fixture assumes an already assigned, stream-bound opening ticket/tuple and
a truthful complete retained snapshot serialized with host storage and send
fences on host-reachable traces. The explicitly labelled two-retired-descriptor
robustness trace violates host replacement ordering, while still supplying a
well-formed known-tuple snapshot. Its transition/fixed-state equality establishes
receiver reachability under those inputs only. Evicted or superseded unattached
streams have already joined; the model has no socket,
timer or subscription and does not count real streams. It checks receiver cell
capacity separately from the earlier abstraction's stream bound. A command
settlement is an injected event, not a measured VSCode promise. No host phase,
native evidence or durable image enters receiver admission. Inbound byte bounds
precede decoding, but these cell counts do not price total allocations. The
application/caching, SQLite resolution and admission models remain separate
instruments; no composed production store/worker or native effect is established.
The transaction table is normative for both instruments. Quint supplies host
admission/promotion and send/delivery ordering absent from Python; Python supplies
the full typed receipt domain and exact refusal atomicity absent from Quint's
two-payload abstraction. They agree on the modelled supersession, attachment/drain,
one-shot navigation and history rules; neither establishes complete wire lifecycle.

## Recovered-state reader

The [reader controls](custom-native-storage-encoding-evidence/test_read_validation.py)
use Python 3.14.7 linked to Homebrew SQLite 3.53.4. The
[source record](custom-native-storage-encoding-evidence/reader_source.json) pins the
[official amalgamation](https://www.sqlite.org/2026/sqlite-amalgamation-3530400.zip),
its archive/source hashes and inspected ranges. Its source ID exactly matches
the running library. This is separate from Apple's native join library and is
not a proof that an independently rebuilt binary would be identical.

In that source, `page_size` returns cached B-tree metadata and has no NeedSchema
flag. Both `max_page_count` and `page_count` require schema loading; the former
can therefore recover before applying its ceiling. The read-only
`application_id` header pragma instead emits Transaction/ReadCookie operations
without requesting schema loading. The B-tree read reaches PagerSharedLock,
which checks and plays back a hot journal before returning page-one metadata.
BEGIN DEFERRED alone only changes autocommit state. These source distinctions
are exercised against the linked runtime, rather than inferred from pragma names.
SQLite's [rollback-locking contract](https://www.sqlite.org/lockingv3.html#hot_journals)
describes the recovery write, synchronization and journal-finalization effects.

The reader now keeps one explicit read transaction from that header read through
schema, shape, BLOB, digest and integrity validation. It checks recovered page
size and repeats the physical envelope before the ceiling. The ceiling pragma
can still load schema before its limit takes effect; connection limits and the
physical envelope precede that work. A 100-byte unbuffered header descriptor
stays open until the SQLite connection closes, avoiding stale buffered bytes and
the [POSIX close/lock hazard](https://www.sqlite.org/howtocorrupt.html#posix_advisory_locks_canceled_by_a_separate_thread_doing_close).
The same snapshot protects shape-before-copy against cooperating SQLite commits,
consistent with [SQLite read isolation](https://www.sqlite.org/isolation.html).
It adds no runtime lease or defense against direct file writes or replaced paths.

| Control | Observation and discriminator |
|---|---|
| Real hot journal | An owned child starts an immediate transaction, changes the revision/image and schema, requests cache_size=1 and forces spill, then kills only itself. The main bytes differ from the original and the journal has SQLite's magic, positive record count and original page width. Reading restores the original full byte image and complete obligation snapshot; the journal disappears. The report retains before/crashed/recovered and journal hashes and extents. |
| Cached observation | Connection limits, BEGIN and `page_size` leave the crashed main/journal unchanged. Separate controls then execute `application_id` or the legacy `max_page_count=1024`: both restore the original bytes before returning. This is executed evidence for both orders. |
| Checking too early | A real journal contains an original, valid 1-KiB database. After the child exits, the test simulates a torn current page-size field claiming 4 KiB and aligns the current extent. The old reader accepted it. The changed reader refuses specifically at recovered SQLite page size before the ceiling is even authorized. Moving both recovered checks ahead of the header read kills that assertion. This header edit is a fault injection, not a normal SQLite page-size-changing transaction. The separate intact 1-KiB control remains unchanged. |
| Reader preflight and extent | Invalid magic, wrong page size and invalid rollback header refuse unchanged; bypass controls recover because these journals contain original page one. Three guard mutations kill those refusals. An in-bound partial final page instead recovers ordinarily from a real hot journal. With no journal, a trailing partial page reaches the header read and then refuses unchanged at the recovered-envelope check. Reinstating early divisibility and omitting the recovered recheck each fail their named assertion. |
| Read coherence | A separate owned process attempts a valid new-revision commit after shape checking and just before BLOB execution. It gets BUSY while the reader returns the original snapshot; it commits once the read returns. Omitting the read transaction lets revision 8 replace the expected revision 7 and kills the snapshot assertion. A separate mutation closes the raw header descriptor during the read and lets the writer commit, also violating the snapshot assertion. This controls a cooperating rollback-mode writer, not runtime/path exclusion. |
| Limits | An authorizer observes all eight effective limits and disabled trusted schema at the first header read. A mutation omitting reader configuration fails that assertion. The authorizer cannot observe implicit schema initialization (SQLite bypasses it while init.busy). Ordering before stored-schema compilation rests on the pinned source and cached/recovered-format controls, not this limits assertion. |
| Interrupted read | SQLite progress-handler interruption at the header read is exercised before recovery and after completed playback. Both return SQLITE_INTERRUPT through reader refusal, return no snapshot, and allow a fresh complete read. The first leaves the hot bytes unchanged; the second has already restored the main image and finalized the journal. No kill or I/O fault inside playback is measured. |
| Initial extent | Zero bytes, a sub-page file and a file exceeding the 4-MiB ceiling refuse before SQLite opens them. These are bound checks, not total memory measurements. |

Reader preflight retains the size, magic, width and rollback-header guards to
constrain the input format before SQLite opens it. Extent divisibility is deferred
until playback: the pinned pager truncates to the journal's original extent
before restoring pages. This adds automatic recovery for the partial-page
fixture without broadening the initial byte bounds. It is not arbitrary damaged
file salvage. The post-read recheck now has a discriminator independent of page
size: a valid database with a trailing byte and no journal would otherwise pass.

The header repair cost belongs to `custom-native-storage-epochs-k83`, conditional
on adequate original journal coverage. The fixture changes user_version and
schema, so it journals page one; its three bypass successes do not promise header
repair without that page. The two measured interruption boundaries remain before
recovery and after completed playback. No process interruption inside playback
or power-loss torn write is measured, and those are not evidence of an
inadmissible post-interruption extent. After any failed read, retain the expected
epoch and obligations, join the reader, then retry complete validation under
exclusion or preserve the main/journal for the repair actor. No reset is granted.

The source also exposes a structural synchronization gap: synchronous and
journal_mode have NeedSchema, so their configuration or verifying reads can
recover before applying the setting. synchronous cannot be changed after BEGIN.
fullfsync is a flag pragma and can precede playback, but adds no directory sync
by itself. On this non-EXTRA-default path, recovery journal deletion lacks the
EXTRA directory barrier. A later EXTRA setting cannot cover an earlier recovery.
The storage spec separates the application-write settings from its host-enforced
recovery synchronization boundary, including possible journal resurrection after
power loss. The separate [native synchronization experiment](custom-native-storage-recovery-sync.md)
measures Apple's 3.51.0 VFS, adds checked direct file/directory flushes and a
recovery entry barrier, and contests failure, retry and cold opens. These Python
reader controls remain unchanged and implement none of that policy. Allocation
must consume the native design after its separate review and any integration;
neither experiment supplies a power-loss outcome. The source record includes the
pragma and authorizer branches separately from executed controls.

The durable reader requirement is recovered-format validation before stored
schema compilation or ceiling application, with current header observations and
no same-inode descriptor close while SQLite holds locks. The pragma sequence and
retained unbuffered descriptor are the verified instance. Acceptance requires
source/order and coherence controls on the actual deployed library and adapter;
Python's linked library is not a proxy for Apple's.

Allocation k91 retains journal admission and peak space, playback of advertised
original extents, schema/pager work before the ceiling, retained read-cache
lifetime and all original/current-seal image pairs. The new header rereads are
fixed requests and add one retained descriptor, not an input-sized collection.
Recovery may already have extended/written/synced the main file before its
recovered extent is checked. Neither final database size nor the passing reader
controls bound that peak work. Publication k87 retains every runtime/callback
and path-exclusion proof.

## Reproduce and evidence

Run from the repository root with Python 3.14, pytest, Ruff and uv (the verifier
runs Pyright through uvx against the same Python interpreter):

```sh
python3 docs/research/custom-native-storage-encoding-evidence/verify_format.py
```

The [verifier](custom-native-storage-encoding-evidence/verify_format.py) records
the exact Python and linked SQLite identities in its
[report](custom-native-storage-encoding-evidence/verification.json). It hashes
the named executable/configuration and pinned-source-record subjects before/after the run and
each private mutant. It also freezes the storage, transaction and window-parts specs, glossary,
model README and this research note, retaining their before/after digests in the report. It independently collects the case inventory, requires
every collected case to pass without skips/setup errors, and accepts a mutation
only at its named case, message and source assertion line. Wrong-line and
wrong-message probes must fail to match; a unit control also rejects a different
case and setup error. Mutants run only their named case, not the entire suite.

The completed run passes 374 cases and kills seventy-one mutations at their intended
assertions. The measured Python-linked SQLite build is separate from Apple's
library characterized by the [native join controls](custom-native-storage-join.md).
Ruff checks and formatting at 100 columns and strict Pyright also pass; the
report now records their exact commands, exit status and output. The
initial empty-image control failed when the decoder dropped capacity positions;
the retained controls below test material refusals rather than that placeholder.

| Surface | Cases and discriminators |
|---|---|
| Fixed slots | Hand-packed literal records cover every phase, both roles where valid, no-issue/accounted preparation and focus, Cached preparation through Armed, discharged Full and Receipt, and local/receipt dispositions. Standalone Full Cached/Absent now refuses. Cached focus, Waiter/Partial/LocalRetired cache and success without completed focus refuse. Decode then encode preserves exact bytes. Empty positions and all sixteen occupied positions are retained. |
| Field validity | Unknown tags, zero identities, missing/wrong activation, peer byte length/UTF-8/control characters, nonzero padding, PID/birth domains, unsafe tickets, wrong phase/role and impossible effect/receipt combinations refuse. Maximum process fields, safe ticket endpoint and a 103-byte multibyte address pass. |
| Application binding | Hand-packed canonical bindings round-trip; owner mismatch, invalid ordinal/PID, every unused byte and conflicting PIDs for one executor/ordinal refuse. An isolated ordinal-only difference checks the preparation/focus same-binding guard by exact reason and mutation. Executor/PID differences remain general refusal controls. Independent executor namespaces and maximum fields pass. Version 1 refuses without changing the file. |
| Digest domain | An independently calculated OpenSSL SHA-256 literal vector pins MDLSTR04 plus the epoch, boot, big-endian revision and image preimage. A mutation restoring MDLSTR03 fails at the vector assertion; version-gate evidence remains separate. Versions 1, 2 and 3 refuse without changing their files. This is not an adversarial authentication guarantee. |
| Capture mapping | Equal live observations reuse one binding. A different application at the same PID, changed PID, explicit invalidation, fresh unavailable/unsupported/terminated observations and a newly constructed successor cannot reuse its live authority. Retained-side flag changes and host enforcement of allocator lifetime across engine replacement are unmodeled. Ordinal exhaustion refuses without wrapping. These are abstract input controls, not AppKit measurements. |
| Input before decode | Wrong image extents refuse before the first record parser is called. A mutant bypassing that check reaches a deliberately failing parser. This controls call order, not Python or native heap totals. |
| Cross-record state | Same-peer Active + Waiter, Receipt + Waiter, and an old peer Receipt + foreign Partial round-trip. Duplicate opening keys, per-peer tickets/activations, conflicting peer bindings, multiple live roles, foreign Waiter, duplicate peer Receipt and same-peer live Active plus Receipt refuse. |
| Database | Real temporary files round-trip complete records and final valid revisions. Extra table/index/trigger/column, a weakened CHECK with still-valid data, missing singleton, changed metadata/digest, bad revision and oversized BLOB refuse. Missing open leaves the file absent. |
| Page format | VACUUM creates a valid 1-KiB-page database. SQLite allocates/frees scratch pages until its byte size independently passes the 4-KiB extent test; integrity remains valid and the scratch table is gone. It refuses without changing bytes. Disabling both page-size observations makes that case fail at the intended acceptance assertion, rather than at an unrelated extent/schema check. |
| Receipts | The seven-field JSON projection round-trips against a separately stated expected value. Reordered and whitespace-padded duplicates pass; a different valid outcome for a retained receipt refuses specifically as an immutable conflict. Foreign tuple/ticket, invalid fields, duplicates, nesting, arrays, bad UTF-8, unsafe integers, noncanonical identity and inadmissible first unattached receipt refuse. Native process evidence never enters the projection. |
| Mutations | The ten earlier controls remain: reserved padding, NotIssued focus success, input extent, page size, schema, duplicate receipt fields, valid Active + Waiter, retained outcome, semantic receipt equality and local Waiter retirement. Nine binding controls additionally contest unused bytes, original executor, application equality, PID changes, invalidation, one ordinal naming two PIDs, independent executor namespaces, old-format admission and ordinal reuse after invalidation. Two further controls contest the digest domain and preparation/focus same-binding guard, each at its report's named assertion. |

Format-model mutations contest Cached as focus, Cached counted as a write,
refusal of valid cached focus and admission of standalone Full Cached/Absent.
Separate cache-model mutations contest seeding on error/before commit/after
cancellation, recapture, pending-write fencing, continuation after uncertainty,
seal without join, replay during resolution, cache reconstruction, issue from
Cached, accounting from return and fabricated focus observation. Added controls
contest unnecessary invalidation, stale-hit recovery, observation loss and
fabrication during storage failure, outcome downgrade, successor executor
authorization, missing live capture and omitted seal cost. Each mutant runs in
copied subjects and must fail at its named case, assertion line and message;
wrong-line and wrong-message counter-controls remain mandatory.

The original stored-label mutation still tests cache emptiness only. It now
uses the Armed case because pre-focus hits have no durable Cached cell.
The new successor-authorization control deliberately bypasses cancellation and
fills the live fields from stored values, including a fake wrapper derived from
the stored PID. Removing only the original-executor guard then issues simulated
focus and fails the intended native-authorization assertion. The separate
capture-presence mutation operates with matching original executor and bindings,
so executor and cancellation guards cannot mask it. These are bounded isolated
controls of those guards, not evidence that a stored label can produce a real
AppKit capture or that every native-authorization condition is covered.

All earlier k93, k96/k100 and k97 case/control identities are retained, except
the unknown-version fixture advances from user_version=4 to =5. Their changed
policy meanings are explicit:
- The k97 Full Cached/Absent case keeps its ID and now asserts refusal; other
  Cached byte/receipt controls remain positive.
- The legacy cache-publication trace IDs now cover combined focus Arm; its
  separate arm-focus case uses the cold Accounted path. Cancellation/uncertainty
  still cannot erase debt or resume native work.
- The control named uncertainty-keeps-live-cache now contests sticky initiation
  fencing. Its report entry carries a `current_obligation` annotation. Clearing
  established reuse is no longer a policy requirement; new
  controls require retaining it and invalidate stale marker hits independently.
- The legacy successor Absent parameter has Full Absent/Absent throughout; it
  checks retirement without inventing unpublished Cached provenance. Its report
  annotation names that obligation and points to Armed for durable Cached coverage.
- The reclamation/cache-loss case retains its capacity fence, first checks that
  uncertainty preserves reuse, then disposes the owner to justify the cold restart.

These preserve the original safety obligations while replacing the separate
publication and blanket cache-clearing policy. Named case/control comparison
uses the preceding committed report; equal totals alone would not establish it.
The receiver update retains all earlier case/control identities. The immutable
conflict case now tests Companion history, and the first-unattached case builds
an actual companion descriptor rather than borrowing LocalRetired. Their report
annotations state that changed seam. The private receiver mutations
contest first-outcome admission, absent/foreign tuple acceptance, successor
mutation, manufactured command settlement, draining conflicts, history ordering,
retained capacity, atomic refusal and stale opening tickets. The existing
byte-equality mutation remains a codec control; no receiver policy returns to it.
The capacity mutation initially corrupted its own setup, so an unknown-retains
refusal masked the intended capacity failure and a later assertion failed
instead. The verifier rejected that attribution. Its isolated control now starts
from the fixed two-descriptor/one-history robustness state; the unmutated
transition trace asserts equality with that exact fixture. This is not host
admission reachability. The reachable unnamed-drain/named-active refusal has a
separate Python case and mutation and a Quint trace. A dedicated Python
`late-first-receipt-overwrites-history` control contests first-receipt finalization
independently of the retained late-drain control. Lifecycle repairs add isolated
supersession, early-attachment and repeated-command controls. Existing identities
remain, with the revised attachment and robustness-case obligations annotated
in the report.

The codec's schema control runs against conforming data, and the page control
runs against an intact wrong-format database. Neither earns its result from a
corrupt fixture. The tests operate only on temporary storage and their own
headless Python subprocesses; no user application or socket is contacted.

## Remaining boundary

The candidate now represents skipped preparation with deferred publication,
a stale-hit escape, separate invalidation/seeding/fencing rules, and truthful
historical focus outcomes. The k104 review is integrated with corrected transition
roll-ups, explicit cold marker ordering, priced conservative seeding, and annotated
legacy report identities. Stop-then-late-observation and pending confirmation
remain explicit normative prerequisites for k62/k57, not cases decided by these
traces. The checks above do not approve runtime adoption.
Application bindings and tags supply no successor live preparation or native
witness. Reuse survives cancellation/storage interruption but is invalidated by
capture change, disposal and hit/marker absence. Simulated request/commit counts
supply no native latency, preparation-loss frequency or persistence measurement.

The receipt codec and companion fixture now have separate typed inputs. Admission
is specified only by the transaction table; the fixture supplies no host phase as
a receiver. The application/cache/receipt design has its integrated reviews;
the reader review is integrated; the native recovery synchronization candidate
has separate call-order/failure evidence and requires its review before
allocation. The separate instruments
do not establish that every transaction path is representable or correctly composed.

The recovered-state reader controls above establish the pinned pragma order and
a coherent read snapshot. Reader preflight admits in-bound partial final pages
for playback; header refusal retains a controlled repair cost only where adequate
original journal data exists. Boot/repair design must distinguish absent coverage.
This codec supplies no runtime lease, path-replacement defense or general
foreign-writer admission policy. The native synchronization experiment covers
owned process exits between recovery callbacks, not interruption inside a flush
or power loss. Journal/resource bounds, deployed-reader composition, historical
freshness and platform persistence remain separate evidence obligations.

The hashed field-case IDs identify exact fixture bytes, not semantic field names.
General refusal cases establish rejection, not which individual guard caused it;
two Armed cells, for example, fail the preparation prerequisite first. Only the
named mutation controls establish their recorded assertion attribution (and the
valid-outcome conflict control checks its specific receiver refusal reason). This is
a visible limitation of the bounded fixture suite, not exhaustive branch or
state enumeration. LocalRetired LiveNoAttachment now has explicit accepted
Waiter controls both with and without learned activation.

This slice models cache-dependent expected-image commits over the codec, but
does not implement the actual SQLite commit/seal writer over that format, inject
device failures or interruption inside playback, bound peak rollback-journal bytes or total
SQLite/Python/Swift allocations, or test an actual native adapter. The input
limits and smaller image do not establish those properties. Original/current-
seal copies and native schema/pager workspace remain allocation work.

First-use authority, all-marker loss, runtime registration, callback/lease and
path-replacement exclusion, initial publication and interrupted enrollment stay
with publication. Boot rollover and damaged-store repair keep their separate
owner. Native quiescence and workbench command drain remain unproved by these
tags; the actual companion and keyboard acceptance are still outstanding. No
production bridge, installation, implementation plan or custom-editor waiver
is introduced.
