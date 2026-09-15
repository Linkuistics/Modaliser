# Static native load inventory

k238 inventories the static load commands of the five exact retained binaries:
rejected compiled/reference deployment, original repaired compiled/reference
deployment, and the actual k203 instrument. Every command has its ordinal,
offset, command code, size and digest. Library loads retain original order,
duplicate declarations, raw name bytes and packed versions. Loader, run-path,
environment and identity strings are distinguished. Remaining commands are
explicitly opaque, with their complete bytes bound by the binary freeze.

**This is declaration evidence, not dependency resolution.** Every library and
loader dependency is marked `not-resolved`. No install name is opened, no rpath
is expanded, and no absent loose file is classified as a missing system library.
Shared-cache mappings, actual guest resolution, transitive/dynamic loads and
build inputs remain separate obligations. Opaque commands may carry additional
dependencies outside this parser's supported set. Even a binary with no parsed
dependencies cannot establish closure. All environment, native admission,
qualification and signature-trust flags remain false.

## Reproduce

From the repository root:

```sh
node --test docs/research/custom-permission-row-evidence/tools/load-inventory/binary.test.mjs docs/research/custom-permission-row-evidence/tools/load-inventory/check.test.mjs
node docs/research/custom-permission-row-evidence/tools/load-inventory/controls.mjs --verify docs/research/custom-permission-row-evidence/tools/loads-k238
```

Create independent evidence in an unused directory:

```sh
node docs/research/custom-permission-row-evidence/tools/load-inventory/controls.mjs /tmp/new-load-controls
```

The runner replays k236 and all its unchanged predecessors, including k234/k232,
k230/k226/k224/k221 and k228's complete golden-byte/base-OS check. Each launcher
has a ten-minute cap and retained command, cwd, start/end, exit/signal, stdout,
stderr and error. Golden replay reads the large disk twice and can take minutes.
Predecessors own their separate intervals; replay does not merge them into one
full-environment interval. A timeout or missing exact input refuses without a
compensating guest or a claim about native feasibility.

The root retains every named test outcome, before/after consuming results, exact
specification and original startup request. Replay checks each outcome and output
hash, then repeats the consumer and output inventory. Creation is exclusive and
preserves partial failures. `result.json` is an external trusted output manifest
which excludes itself; retain it in VCS. It is not authentication against an actor
replacing all external anchors. A retry must not replace the original startup time.
Never modify frozen predecessors to make this increment pass.

## Consuming interface

`createLoadFreeze(specPath, newOutputDirectory)` returns the external anchor
`{path, sha256, publishedAtMs}`. `verifyLoadFreeze(anchor, originalStartupMs)`
verifies completed publication before startup, unchanged output membership and
k224/k221, independently reads the complete declared corpus, requires all aliases,
resolved files and implementation roots in topology, and verifies k224 again.
Missing or changed bytes, omitted binary/provenance/spec/tool/alias roots,
late publication and added declarations refuse through this interface.

The exact version-1 specification is:

```json
{
  "version": 1,
  "binaries": [{"name": "rejected", "path": "/absolute/binary", "sha256": "64 lowercase hex digits"}],
  "provenance": ["/absolute/original-receipt.json"]
}
```

Unknown spec/binary fields refuse. Paths must be normalized absolute paths;
names are unique lowercase slugs. Limits are 128 binaries, 128 provenance paths
and 256 MiB per input, plus inherited k224/k221 limits. No output exclusions are
permitted. The tool directory, unchanged link/file freeze directories and resolved
Node executable and `/usr/bin/mkfifo` fixture tool are mandatory roots. Inputs
must resolve to regular files before any read. Quiescent inputs are required: sequential
digests cannot detect a mutation restored between observations. The file/topology
freeze covers bytes, links and modes; it does not check ownership or full metadata.

Both CLIs expose `--help`, JSON refusals and exit codes 0 (bounded consistency),
1 (refusal), 2 (usage). The direct consuming command is:

```sh
node docs/research/custom-permission-row-evidence/tools/load-inventory/check.mjs verify docs/research/custom-permission-row-evidence/tools/loads-k238/request.json
```

## Parser boundary

The parser accepts thin little-endian arm64 executable, dylib, loader and bundle
headers. It checks table extent/count, command alignment/size, bounded string
offsets, termination and UTF-8 validity. Names also retain hexadecimal bytes.
It handles strong, weak, reexport, lazy and upward dylib declarations, dyld,
rpaths, dyld environment strings and library/loader identities. It retains
opaque commands rather than silently treating them as dependency-free.

Field layouts are checked against Apple's versioned
[Mach-O header](https://github.com/apple-oss-distributions/xnu/blob/xnu-12377.1.9/EXTERNAL_HEADERS/mach-o/loader.h).
The parser is not a platform loader, general Mach-O validator or signature
verifier. It does not change the existing two-size-field normalization; k230
continues to check that independently through predecessor replay.

## Original k222 conditions

| Condition | Evidence and remaining obligation |
| --- | --- |
| Host/build/dependency/toolchain | k236's recorded-source check replays; exact historical compiler/environment reads remain unproved. |
| Copied rejected source, actual instrument, both receipts, six bootstrap files | Predecessor source/reference checks replay. This inventory binds the five retained binary identities and source/reference provenance. It neither rebuilds nor deploys them. |
| Linker/runtime/dynamic inputs | Static command declarations here. Loader resolution, shared caches, transitive/dynamic reads and linker inputs remain k239. |
| Guest bundle/Code/companion/fixture/profile/helper/monitor/runtime-sys | Retained archive checks and Code 1.137.0 replay unchanged; complete expanded/deployed inputs remain k239. |
| Golden bytes, OS/build/architecture/display | k228 replays through k236; base OS evidence is not boot-cohort attestation. Reconciliation remains k239. |
| Signing normalization and trust | k230 replays unchanged. Actual instrument bundle/deployment and signature trust remain k239. |
| xattrs/ACLs/resource forks | k234 declared-root metadata replays separately. This byte/topology slice does not establish complete environment or deployment metadata. |
| Protocol/common source/prelude/tools, exclusions and aliases | This consumer's declared reads and complete direct tool directories are frozen without exclusions. Full protocol and environment enumeration remain k239. |
| Missing/changed/late/unenumerated reads | Executable controls through this bounded consumer; complete-environment consumer controls remain k239. |
| Before/after digests and external completion anchors | Retained for this interval and separately by predecessors. Full environment and startup intervals remain k239/k223. |
| Subject/setup limits and k193/k197 | All native gates stay closed. Unresolved declarations are an evidence gap, not a measured missing runtime, impossible setup or native negative. |

k239 retains EVERY original k237/k235/k233/k231/k229/k227/k225/k222 condition.
k223 retains startup-recipe work. No ancestor closes, no guest is allocated and
no slot is reserved. Application live-state/no-crash-recovery scope is unchanged.

## Bounded review

The one fresh reviewer reproduced an ownership-only mutation passing the inherited
byte/topology freeze. The earlier ownership guarantee was removed from this
document; ownership stays with the separate metadata obligation. No predecessor
was changed. No other concrete parser/root-binding defect was reported.
An additional FIFO control reproduced a blocking read before input-kind checking;
the consumer now rejects nonregular resolved inputs before reading. Its timeout
control then passed. Both corrections are covered directly; no second reviewer
was commissioned.
The development root `/tmp/load-k238-development-l91jvt` predates final tool and
document bytes; only `loads-k238` is the retained revalidating controls root.
