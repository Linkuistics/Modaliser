# Declared input freeze receipts

This is k221's executable freeze writer and consumer. It checks declared inputs
before and after a run. It does not discover dependencies or admit native work.
k222 owns complete host/toolchain/guest enumeration; k223 owns startup branches,
observer responsibility, clock correspondence and completed launcher admission.

## Reproduce

From the repository root:

```sh
node --test docs/research/custom-permission-row-evidence/tools/freeze/freeze.test.mjs
node docs/research/custom-permission-row-evidence/tools/freeze/controls.mjs /tmp/new-freeze-controls
node docs/research/custom-permission-row-evidence/tools/freeze/controls.mjs --verify docs/research/custom-permission-row-evidence/tools/freeze-k221
```

Generation requires a new directory, preserves partial failures, and executes no
GUI or guest operation. The retained controls freeze the actual lifecycle,
archive and helper-composition source and receipt directories, the k203 root
receipt and the resolved Node executable. They verify that freeze before and
after revalidating the original lifecycle and composition instruments (which
also revalidate their predecessors). They compare named test outcomes on replay.
This selected corpus demonstrates consumption; it is not full dependency closure.
The external result root binds launcher status/stdout/stderr, plan, freeze
manifests, completion digest and both verification results without hashing itself.

## Interface

`createFreeze(planPath, newOutputDirectory)` returns `{path, sha256, publishedAtMs}` for the
external `completed.json`. The JSON plan is `{version:1, roots:[...],
exclusions:[...]}` with normalized absolute paths. Each root is one regular file
or a recursive directory. Inventories include empty directories, modes, file
lengths and SHA-256. Duplicate/overlapping roots and overlapping exclusions fail.
Output exclusions are exact paths/subtrees strictly inside a root and must be
absent or empty directories at freeze time. Existing input files cannot be
declared outputs. Creation within those predeclared subtrees is then permitted.
No implicit ignore/glob or extension filter exists.

The output directory must be new and outside every input root, including roots
named through ancestor aliases. The plan itself is bound and cannot be an
excluded output. The writer refuses symbolic links at input entries. Existing
ancestor aliases such as macOS `/tmp` are resolved and their mapping is pinned;
changing that mapping refuses. Link-aware toolchain enumeration remains k222's
responsibility: never drop a link silently to make a freeze pass.

The writer enumerates twice, checks equality, rechecks the plan, writes separate
before/after manifests and finally writes the completion receipt exclusively.
The returned publication timestamp is sampled after the receipt is written and
hashed; the caller must persist that entire external anchor. It cannot be placed
inside the receipt it times without circularity. Receipt mtime must not postdate
that publication, and startup must strictly follow publication.
A partial directory has no usable complete receipt. It cannot be overwritten by
retrying generation. Receipt files are write-once through this API; changed bytes
are detected on verification, not protected by a filesystem immutability flag.

`verifyFreeze(receiptPath, expectedSHA256, originalStartupEpochMs, publishedAtMs)` checks the
caller-anchored receipt, its manifest digests, plan and aliases, original input
inventory and freeze timing. The receipt digest, post-publication timestamp and actual original startup
time must be supplied independently by the consuming admission boundary. Passing
the current time on retry cannot establish that the earlier startup was timely.
The receipt directory admits only its three declared files. The reader never
rewrites it or joins later output to incomplete earlier evidence.

CLI forms and failure codes are documented by `freeze.mjs --help`. Failures emit
JSON, exit nonzero and preserve evidence. A successful consistency result always
includes `nativeAdmission:false` and `nativeQualification:false`.

## Limits

This is integrity checking against a trusted root, not authentication against an
actor who can replace that root and its trusted digest. The creator's wall clock
and caller's startup time are assumed trustworthy and comparable. Guest monotonic
clock correspondence and actual launcher completion require the later consumer.
Files must remain quiescent while enumerated and through the measured operation.
Two inventories and per-file metadata checks detect ordinary drift; they are not
an atomic filesystem snapshot and cannot detect a change restored between reads.
Changes in extended attributes, ACLs, resource forks or runtime-loaded resources
are outside this regular-file inventory and must be explicitly represented in
k222's signing/environment inputs. The unchanged live-state ADR still applies:
these are offline experiment receipts, not application crash recovery.
