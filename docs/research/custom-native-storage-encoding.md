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
objects or unknown record bytes. Process evidence preserves eight audit words
and the birth stamp; the codec does not perform a kernel capture. Preparation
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

The completed run passes 125 cases and kills ten mutations at their intended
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
| Input before decode | Wrong image extents refuse before the first record parser is called. A mutant bypassing that check reaches a deliberately failing parser. This controls call order, not Python or native heap totals. |
| Cross-record state | Same-peer Active + Waiter, Receipt + Waiter, and an old peer Receipt + foreign Partial round-trip. Duplicate opening keys, per-peer tickets/activations, conflicting peer bindings, multiple live roles, foreign Waiter, duplicate peer Receipt and same-peer live Active plus Receipt refuse. |
| Database | Real temporary files round-trip complete records and final valid revisions. Extra table/index/trigger/column, a weakened CHECK with still-valid data, missing singleton, changed metadata/digest, bad revision and oversized BLOB refuse. Missing open leaves the file absent. |
| Page format | VACUUM creates a valid 1-KiB-page database. SQLite allocates/frees scratch pages until its byte size independently passes the 4-KiB extent test; integrity remains valid and the scratch table is gone. It refuses without changing bytes. Disabling both page-size observations makes that case fail at the intended acceptance assertion, rather than at an unrelated extent/schema check. |
| Receipts | The seven-field JSON projection round-trips against a separately stated expected value. Reordered and whitespace-padded duplicates pass; a different valid outcome for a retained receipt refuses specifically as an immutable conflict. Foreign tuple/ticket, invalid fields, duplicates, nesting, arrays, bad UTF-8, unsafe integers, noncanonical identity and inadmissible first unattached receipt refuse. Native process evidence never enters the projection. |
| Mutations | Ignoring reserved padding, crediting NotIssued focus as success, bypassing input extent, bypassing page-size checks, ignoring extra schema, accepting duplicate receipt fields, rejecting valid Active + Waiter, ignoring retained outcome, comparing receipt bytes and rejecting locally retired Waiter each fail at the exact assertion recorded in the report. |

The codec's schema control runs against conforming data, and the page control
runs against an intact wrong-format database. Neither earns its result from a
corrupt fixture. The tests operate only on temporary storage and their own
headless Python subprocesses; no user application or socket is contacted.

## Remaining boundary

The format does not yet represent a preparation-cache hit: the transaction skips
that write while the codec requires Accounted preparation before focus. The
application metadata capture also lacks a canonical mapping into the effect
cell's audit words. Neither can be repaired by fabricating native evidence.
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
