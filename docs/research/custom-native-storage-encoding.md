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
created by reading them. The native quiescence work still owns those predicates.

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
define this candidate. Database user version 2 and digest domain MDLSTR02 refuse
the earlier experimental layout; receipt JSON remains version 1. No migration
or production store is introduced. The PID is retained only for the partial
cross-record consistency check: differing PIDs for one executor/ordinal refuse,
but reuse at the same PID is undetectable. It supplies no live comparison or
target lookup. Version 2's bytes are unchanged by this clarification.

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
not model preparation success, caching, cancellation or uncertain commit recovery;
those transitions remain a separate producer's obligations. The frozen retained
observation cannot change its supported/running flags: only the fresh input's
flags are tested. The live contract requires both sides; retained-side changes,
freshness and host ownership across engine reload remain runtime acceptance.
Exhausting a new ordinal clears the last entry and refuses capture while retaining
the exhausted counter and existing invocation bindings. This does not establish
a usable runtime recovery disposition for an exhausted owner.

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

The completed run passes 169 cases and kills twenty-one mutations at their intended
assertions. The measured Python-linked SQLite build is separate from Apple's
library characterized by the [native join controls](custom-native-storage-join.md).
Ruff checks and formatting at 100 columns and strict Pyright also pass; the
report now records their exact commands, exit status and output. The
initial empty-image control failed when the decoder dropped capacity positions;
the retained controls below test material refusals rather than that placeholder.

| Surface | Cases and discriminators |
|---|---|
| Fixed slots | Hand-packed literal records cover every phase, both roles where valid, no-issue/accounted preparation and focus, and local/receipt dispositions. Decode then encode preserves exact bytes. Empty positions and all sixteen occupied positions are retained. |
| Field validity | Unknown tags, zero identities, missing/wrong activation, peer byte length/UTF-8/control characters, nonzero padding, PID/birth domains, unsafe tickets, wrong phase/role and impossible effect/receipt combinations refuse. Maximum process fields, safe ticket endpoint and a 103-byte multibyte address pass. |
| Application binding | Hand-packed canonical bindings round-trip; owner mismatch, invalid ordinal/PID, every unused byte and conflicting PIDs for one executor/ordinal refuse. An isolated ordinal-only difference checks the preparation/focus same-binding guard by exact reason and mutation. Executor/PID differences remain general refusal controls. Independent executor namespaces and maximum fields pass. Version 1 refuses without changing the file. |
| Digest domain | An independently calculated OpenSSL SHA-256 literal vector pins MDLSTR02 plus the epoch, boot, big-endian revision and image preimage. A mutation restoring MDLSTR01 fails at the vector assertion; version-gate evidence remains separate. This is not an adversarial authentication guarantee. |
| Capture mapping | Equal live observations reuse one binding. A different application at the same PID, changed PID, explicit invalidation, fresh unavailable/unsupported/terminated observations and a newly constructed successor cannot reuse its live authority. Retained-side flag changes and host enforcement of allocator lifetime across engine replacement are unmodeled. Ordinal exhaustion refuses without wrapping. These are abstract input controls, not AppKit measurements. |
| Input before decode | Wrong image extents refuse before the first record parser is called. A mutant bypassing that check reaches a deliberately failing parser. This controls call order, not Python or native heap totals. |
| Cross-record state | Same-peer Active + Waiter, Receipt + Waiter, and an old peer Receipt + foreign Partial round-trip. Duplicate opening keys, per-peer tickets/activations, conflicting peer bindings, multiple live roles, foreign Waiter, duplicate peer Receipt and same-peer live Active plus Receipt refuse. |
| Database | Real temporary files round-trip complete records and final valid revisions. Extra table/index/trigger/column, a weakened CHECK with still-valid data, missing singleton, changed metadata/digest, bad revision and oversized BLOB refuse. Missing open leaves the file absent. |
| Page format | VACUUM creates a valid 1-KiB-page database. SQLite allocates/frees scratch pages until its byte size independently passes the 4-KiB extent test; integrity remains valid and the scratch table is gone. It refuses without changing bytes. Disabling both page-size observations makes that case fail at the intended acceptance assertion, rather than at an unrelated extent/schema check. |
| Receipts | The seven-field JSON projection round-trips against a separately stated expected value. Reordered and whitespace-padded duplicates pass; a different valid outcome for a retained receipt refuses specifically as an immutable conflict. Foreign tuple/ticket, invalid fields, duplicates, nesting, arrays, bad UTF-8, unsafe integers, noncanonical identity and inadmissible first unattached receipt refuse. Native process evidence never enters the projection. |
| Mutations | The ten earlier controls remain: reserved padding, NotIssued focus success, input extent, page size, schema, duplicate receipt fields, valid Active + Waiter, retained outcome, semantic receipt equality and local Waiter retirement. Nine binding controls additionally contest unused bytes, original executor, application equality, PID changes, invalidation, one ordinal naming two PIDs, independent executor namespaces, old-format admission and ordinal reuse after invalidation. Two further controls contest the digest domain and preparation/focus same-binding guard, each at its report's named assertion. |

The codec's schema control runs against conforming data, and the page control
runs against an intact wrong-format database. Neither earns its result from a
corrupt fixture. The tests operate only on temporary storage and their own
headless Python subprocesses; no user application or socket is contacted.

## Remaining boundary

The format does not yet represent a preparation-cache hit: the transaction skips
that write while the codec requires Accounted preparation before focus. The
application binding records neither successful preparation nor a native witness;
it cannot repair that transition gap by itself. The single capture/cache entry
also loses reuse on unavailable or unsupported observations and when alternating
between live Code processes. Repeated cold preparation costs remain for cache
design and runtime measurement; the codec supplies no AX write count or latency.
The receipt experiment borrows a host Record/phase to represent a companion
receiver; only the transaction receiver table defines admissibility. A reviewed
semantics redesign must reconcile these gaps before allocation consumes the
format. The current codec is evidence for its stated byte rules, not evidence
that every transaction path is representable.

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

This slice does not implement commit/seal transitions over the new codec, inject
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
