# Native editor storage encoding experiment

The [fixed-format candidate](../specs/vscode-native-editor-storage.md#fixed-format)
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
places the page size in the fixed database header; the reader checks it before
applying the 1024-page ceiling, then rechecks through SQLite. The fixture sets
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
codec. No Quint ownership transition changed. In particular, the candidate
tags do not discharge any model's assumed native witness.

Graph project discovery and coverage could not start because the CLI reported
an active incompatible generation. No project, generation, pagination or
coverage was established. Source fallback read the named storage model and
candidate/review artifacts; no other session was stopped and no claim about
the rest of the production repository follows.

## Host application binding

The effect metadata now records an original executor identity, capture ordinal
and captured PID, with canonical zero padding. It no longer pretends that an
application metadata read obtained the socket-peer audit token. The
[application-binding contract](../specs/vscode-native-editor-storage.md#application-bindings)
and [live capture rules](../specs/vscode-native-editor-transaction.md#application-capture-and-equality)
define this candidate. Database user version 3 and digest domain MDLSTR03 refuse
the earlier experimental layouts; receipt JSON remains version 1. No migration
or production store is introduced. The PID is retained only for the partial
cross-record consistency check: differing PIDs for one executor/ordinal refuse,
but reuse at the same PID is undetectable. It supplies no live comparison or
target lookup. The binding's bytes are unchanged; version 3 adds Cached and its
allowed combinations rather than reinterpreting version 2.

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
exercise the [cache transition contract](../specs/vscode-native-editor-storage.md#cached-preparation-transitions).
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
Cache publication requires a positive preparation result and known durable
Accounted state, valid capture and no cancellation. Cached never passes through
Arm or accounting. Focus has its own Arm, certificate and positive observation.

The traces start at a fixture-supplied Full Active after admission, attachment
and offer. They do not derive those events, model peer command drain or compose
the companion's receiver. The retained admission/receiver and SQLite resolution
models are unchanged and their reports are not rerun or credited as cache
evidence. Same-boot freshness, exclusion, writer join and resolved seal success
are supplied premises. No trace turns them into deployed lifetime guarantees.

| Trace family | Observable discriminator |
|---|---|
| Successful reuse | A cold preparation issues once and becomes durably Accounted; a later invocation publishes Cached, issues only focus, and retains Cached in its focus-observed Receipt. |
| Failed or late preparation | Return without certificate cannot account; Accounted with an error result cannot seed or authorize focus; cancellation before issue or before successful completion leaves the cache empty. |
| Invalidation | Unavailable, unsupported, terminated or changed application observations cancel while preserving durable Cached bytes; an equal recapture with a fresh ordinal takes cold preparation. |
| Interrupted publication | Cache, focus Arm, focus accounting and receipt commits each exercise both old and new images. Pending ownership blocks retirement, a seal cannot replace join, and resolution never resumes a cancelled invocation. |
| Accounting uncertainty | Even a real successful preparation with a completion certificate cannot seed through uncertain storage. Failed focus accounting preserves Armed and the Accounted certificate; it cannot become NotIssued. |
| Recovery | A successor starts without capture/cache, preserves the original tuple and Cached cell, requires a certificate for Armed focus, and replays an existing immutable receipt rather than changing its outcome. Both interrupted-cache images and the reclaimed-slot boundary have traces. |
| Prior work | Cancellation leaves issued preparation/focus pending, blocks a new opening, and cannot retire or convert it to NotIssued. Completing focus preserves the earlier preparation cell. |
| Policy cost | Four uninterrupted equal-capture selections generate one simulated preparation request; four alternating selections generate four. Capture invalidation, cancellation and storage uncertainty remove reuse, but their request costs are not counted by this trace. Counts describe model requests, not actual AX calls, time or filesystem writes. |

The cache alternatives belong to the transaction spec's
[Alternatives considered](../specs/vscode-native-editor-transaction.md#alternatives-considered).
Separate Cached publication is the current experiment, with no established
recovery benefit over the proposed zero-extra-commit shapes. The uninterrupted
request counts above do not price cancellation or uncertain reclamation. A
target-preparation-loss event with unchanged capture is absent, and the model
currently downgrades an observed focus to cancelled after a no-commit receipt.
Those policy and outcome gaps require redesigned traces before consumption.
The format adds no bytes or receipt fields;
it changes the accepted state domain, so user version and digest domain advance.
Cache-only retirement uses NoNativeWork because this invocation armed no write;
it neither describes the earlier preparer's work nor authorizes clearing that
work. Any prior uncertified effect continues to own admission independently.

These are finite scripted traces, not exhaustive exploration. The fixture can
observe native debt and choose crash outcomes because both are simulated.
It does not inject a real SQLite crash into a cache transition, implement
repeated uncertain seals, or establish fresh AppKit observations, physical
native completion, process exclusion, power-loss durability or keyboard delivery.
The runtime still owes stable/alternating/cold-tree cost, interruption,
preparation persistence and actual completion controls. The receipt receiver,
read validation and allocation producers retain their separate requirements.

## Reproduce and evidence

Run from the repository root with Python 3.14, pytest, Ruff and uv (the verifier
runs Pyright through uvx against the same Python interpreter):

```sh
python3 docs/research/custom-native-storage-encoding-evidence/verify_format.py
```

The [verifier](custom-native-storage-encoding-evidence/verify_format.py) records
the exact Python and linked SQLite identities in its
[report](custom-native-storage-encoding-evidence/verification.json). It hashes
the codec, tests, verifier and type-check configuration before/after the run and
each private mutant. It independently collects the case inventory, requires
every collected case to pass without skips/setup errors, and accepts a mutation
only at its named case, message and source assertion line. Wrong-line and
wrong-message probes must fail to match; a unit control also rejects a different
case and setup error. Mutants run only their named case, not the entire suite.

The completed run passes 234 cases and kills thirty-six mutations at their intended
assertions. The measured Python-linked SQLite build is separate from Apple's
library characterized by the [native join controls](custom-native-storage-join.md).
Ruff checks and formatting at 100 columns and strict Pyright also pass; the
report now records their exact commands, exit status and output. The
initial empty-image control failed when the decoder dropped capacity positions;
the retained controls below test material refusals rather than that placeholder.

| Surface | Cases and discriminators |
|---|---|
| Fixed slots | Hand-packed literal records cover every phase, both roles where valid, no-issue/accounted preparation and focus, Cached preparation through Full/Armed/Receipt, and local/receipt dispositions. Cached focus, Waiter/Partial/LocalRetired cache and success without completed focus refuse. Decode then encode preserves exact bytes. Empty positions and all sixteen occupied positions are retained. |
| Field validity | Unknown tags, zero identities, missing/wrong activation, peer byte length/UTF-8/control characters, nonzero padding, PID/birth domains, unsafe tickets, wrong phase/role and impossible effect/receipt combinations refuse. Maximum process fields, safe ticket endpoint and a 103-byte multibyte address pass. |
| Application binding | Hand-packed canonical bindings round-trip; owner mismatch, invalid ordinal/PID, every unused byte and conflicting PIDs for one executor/ordinal refuse. An isolated ordinal-only difference checks the preparation/focus same-binding guard by exact reason and mutation. Executor/PID differences remain general refusal controls. Independent executor namespaces and maximum fields pass. Version 1 refuses without changing the file. |
| Digest domain | An independently calculated OpenSSL SHA-256 literal vector pins MDLSTR03 plus the epoch, boot, big-endian revision and image preimage. A mutation restoring MDLSTR02 fails at the vector assertion; version-gate evidence remains separate. Both versions 1 and 2 refuse without changing their files. This is not an adversarial authentication guarantee. |
| Capture mapping | Equal live observations reuse one binding. A different application at the same PID, changed PID, explicit invalidation, fresh unavailable/unsupported/terminated observations and a newly constructed successor cannot reuse its live authority. Retained-side flag changes and host enforcement of allocator lifetime across engine replacement are unmodeled. Ordinal exhaustion refuses without wrapping. These are abstract input controls, not AppKit measurements. |
| Input before decode | Wrong image extents refuse before the first record parser is called. A mutant bypassing that check reaches a deliberately failing parser. This controls call order, not Python or native heap totals. |
| Cross-record state | Same-peer Active + Waiter, Receipt + Waiter, and an old peer Receipt + foreign Partial round-trip. Duplicate opening keys, per-peer tickets/activations, conflicting peer bindings, multiple live roles, foreign Waiter, duplicate peer Receipt and same-peer live Active plus Receipt refuse. |
| Database | Real temporary files round-trip complete records and final valid revisions. Extra table/index/trigger/column, a weakened CHECK with still-valid data, missing singleton, changed metadata/digest, bad revision and oversized BLOB refuse. Missing open leaves the file absent. |
| Page format | VACUUM creates a valid 1-KiB-page database. SQLite allocates/frees scratch pages until its byte size independently passes the 4-KiB extent test; integrity remains valid and the scratch table is gone. It refuses without changing bytes. Disabling both page-size observations makes that case fail at the intended acceptance assertion, rather than at an unrelated extent/schema check. |
| Receipts | The seven-field JSON projection round-trips against a separately stated expected value. Reordered and whitespace-padded duplicates pass; a different valid outcome for a retained receipt refuses specifically as an immutable conflict. Foreign tuple/ticket, invalid fields, duplicates, nesting, arrays, bad UTF-8, unsafe integers, noncanonical identity and inadmissible first unattached receipt refuse. Native process evidence never enters the projection. |
| Mutations | The ten earlier controls remain: reserved padding, NotIssued focus success, input extent, page size, schema, duplicate receipt fields, valid Active + Waiter, retained outcome, semantic receipt equality and local Waiter retirement. Nine binding controls additionally contest unused bytes, original executor, application equality, PID changes, invalidation, one ordinal naming two PIDs, independent executor namespaces, old-format admission and ordinal reuse after invalidation. Two further controls contest the digest domain and preparation/focus same-binding guard, each at its report's named assertion. |

Format-model mutations contest Cached as focus, Cached counted as a write and
refusal of valid cached focus. Separate cache-model mutations contest
seeding on error/before commit/after cancellation,
reuse after recapture, missing pending-write fencing, uncertainty retaining live
reuse, sealing without join, replay during resolution, successor cache
reconstruction, issue from Cached, accounting from call return and fabricated
focus observation. Each mutation runs in copied subjects and must fail at its
named assertion, with wrong-line and wrong-message counter-controls.

The successor-reconstruction mutation isolates cache emptiness only. The native
work refusal also encounters sticky cancellation before executor and live-capture
checks; it does not isolate the executor-authority guard. No retained mutation
contests reconstructing all live authority from stored fields. That is an evidence
gap requiring a discriminating control, not a demonstrated successor escape.

The codec's schema control runs against conforming data, and the page control
runs against an intact wrong-format database. Neither earns its result from a
corrupt fixture. The tests operate only on temporary storage and their own
headless Python subprocesses; no user application or socket is contacted.

## Remaining boundary

Cached now represents the skipped preparation path, with the deterministic
ownership traces above. Review identified cache-publication, stale-hit escape,
invalidation and receipt-outcome gaps; their redesign and review must precede
consumption. The application binding and tag record neither a successor's live preparation
success nor a native witness. The single capture/cache entry loses reuse on
unavailable/unsupported observations, alternating Code processes, cancellation
and storage uncertainty. Real repeated/cold preparation costs and persistence
remain runtime measurements; simulated request counts supply no AX latency.
The receipt experiment borrows a host Record/phase to represent a companion
receiver; only the transaction receiver table defines admissibility. A reviewed
receiver design must reconcile that remaining seam before allocation consumes
the complete semantics subtree. The codec and scripted cache paths do not
establish that every transaction path is representable.

The reader's second page_size observation is not a measured post-recovery check.
Recovery-trigger ordering needs a hot-journal instrument before downstream use.
The preflight also refuses any main-file extent not divisible by 4096 before
SQLite can recover a partial page; even a recoverable final page takes the
separate repair path. That availability cost remains for the boot/repair design
to resolve. Shape checking and BLOB fetching use separate autocommit statements
under the stated sole-owner/no-foreign-writer premise; this codec does not itself
exclude or safely characterize concurrent foreign writes.

The hashed field-case IDs identify exact fixture bytes, not semantic field names.
General refusal cases establish rejection, not which individual guard caused it;
two Armed cells, for example, fail the preparation prerequisite first. Only the
named mutation controls establish their recorded assertion attribution (and the
new valid-outcome conflict control checks its specific refusal reason). This is
a visible limitation of the bounded fixture suite, not exhaustive branch or
state enumeration. LocalRetired LiveNoAttachment now has explicit accepted
Waiter controls both with and without learned activation.

This slice models cache-dependent expected-image commits over the codec, but
does not implement the actual SQLite commit/seal writer over that format, inject
hot-journal or device failures, bound peak rollback-journal bytes or total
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
