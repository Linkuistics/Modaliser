# Large resource-fork metadata

k234 resolves k232's concrete Clang resource-fork refusal with a separate native
reader and consuming freeze. It reads the complete 47,514,278-byte fork and checks
its native SHA-256 against an independent Node read of `..namedfork/rsrc`:
`f5692f26bba95c3f06798cad0a3a849885ea2b24f646404409eb74ad4cccb4c9`.
The actual compiler, its scanned headers, SDK settings and four retained archives
are included in the declared metadata roots. **This is bounded filesystem
metadata evidence, not complete toolchain or environment closure.**

The old `resource-metadata` directory and `metadata-k232` receipt are unchanged.
Their reader still correctly refuses this fork at its original limit. The new
reader/checker are derived copies so the historical experiment stays replayable;
changing the frozen predecessor to share newly factored code would invalidate it.

## Reproduce

From the repository root:

```sh
node docs/research/custom-permission-row-evidence/tools/large-metadata/controls.mjs --verify docs/research/custom-permission-row-evidence/tools/large-metadata-k234
```

Create independent evidence in an unused directory:

```sh
node docs/research/custom-permission-row-evidence/tools/large-metadata/controls.mjs /tmp/new-large-metadata-controls
```

The runner replays k232 and its unchanged signing/reference/link/file/lifecycle/
composition predecessors, builds only this read-only C reader, and checks every
named scratch test. The compiler and SDK are resolved using `xcrun`; `build.json`
pins the compiler version, exact flags, source/header scan, SDK settings and reader
bytes. Header and compiler ordinary bytes are checked before and after the build.
The post-build byte/topology freeze and metadata freeze cover the control interval.
They do not establish compiler metadata at an earlier build instant or completeness
of linker, runtime, dynamic resources, environment variables or system state.

The retained root carries exact launcher commands, start/end times, exit/signal,
stdout/stderr, before/after verification, original startup and external publication
anchors, full root specifications and an output inventory. `result.json` is the
external trusted output manifest, excluding itself. Retain that trust separately;
this is not authentication against replacing the manifest and all anchors.
Revalidation compares every named outcome and output hash, not just counts.
It reconstructs required archive/tool/build roots and compiler-scan inputs, binds
the retained scan in the metadata freeze, and checks the metadata anchor before
invoking the recorded compiler reader. One bounded review identified the missing
root reconstruction and earlier reader invocation; both received these corrections
and regression controls. No second review was commissioned.
Creation is exclusive, leaves partial failures visible and never reuses a root.
The development root `/tmp/large-metadata-k234-development` predates this document
and is not the final frozen-source receipt.

All four archive byte identities remain pinned to their original history manifest.
Code's package is read directly from the retained archive and must be 1.137.0.
No archive is expanded, no candidate application runs and no guest is allocated.

## Reader and consuming interface

The JSON specification and asynchronous interface retain k232's shape:

```json
{"version":1,"roots":["/absolute/input/file-or-directory"],"exclusions":[]}
```

`createMetadataFreeze(specPath, newOutputDirectory, readerPath)` returns
`{path, sha256, publishedAtMs}`. `verifyMetadataFreeze(anchor, originalStartupMs)`
requires the original interval, completed publication before startup, unchanged
receipt membership, declared roots and resolved targets. It independently derives
the metadata paths from verified k224 topology and compares two metadata reads
with file/topology checks around them. Source, spec, reader, Node and complete
link/file-freeze implementation directories are mandatory roots. Exclusions are
explicitly refused; output trees must be outside the selected input roots.

The native protocol and completed metadata receipt are version 2. Each attribute
is `{nameHex, bytes, sha256}`. Names and ACL text remain hexadecimal; attribute
values are hashed only after a complete successful native read. The checker rejects
old protocol responses, extra fields, invalid/duplicate/NUL names, invalid lengths,
malformed digests and aggregate excess. SHA-256 comparisons rely on collision
resistance and the exact frozen reader bytes.

Direct consuming CLI:

```sh
node docs/research/custom-permission-row-evidence/tools/large-metadata/check.mjs verify docs/research/custom-permission-row-evidence/tools/large-metadata-k234/request.json
```

Both CLIs document creation with `--help`. Exit 0 means bounded consistency,
1 means refusal and 2 means usage. Every returned consistency result keeps
`completeEnvironment`, `nativeAdmission`, `nativeQualification` and
`signatureTrustVerified` false.

## Bounds and native semantics

The reader permits at most 64 MiB per attribute value and 128 MiB aggregate value
bytes per path; the name list and ACL text are each limited to 16 MiB. It allocates
one full value at a time, hashes it and releases it. Clang's fork fits without
increasing the consumer's 72 MiB stdout cap. A reader subprocess has a 30-second
consumer timeout. A nonzero exit, signal, stderr, malformed/truncated output or
timeout is refusal, even when partial JSON was printed.

The native digest uses `CC_SHA256`, with a value length bounded below `CC_LONG`'s
range. Apple's [CommonDigest interface](https://github.com/apple-oss-distributions/CommonCrypto/blob/main/include/CommonDigest.h)
and the installed SDK 27.0 header establish that call. The build pins that header.
The unchanged no-follow `lstatx_np`, filesec ACL presence query and
`XATTR_NOFOLLOW | XATTR_SHOWCOMPRESSION` behavior retain the
[k232 native boundary](../resource-metadata/METADATA.md#native-boundary).

Mode, owner, BSD flags, ordered ACL text, all exposed xattrs and resource forks
are covered for the declared paths. Recorded links and resolved targets are
separate subjects. Ancestor aliases bind their reached targets, not unrelated
sibling contents. Ordinary ancestor directories, mount identity, account databases,
signature trust and transitive resource discovery remain outside this boundary.
Before/after stat comparisons reject observed changes in identity, size, mode,
owner, flags, mtime and ctime. Quiescent inputs are required: a mutation restored
between observations can evade sequential comparisons. Metadata preservation
here means detecting differences; it does not define deployment transformations.

## Controls and handoff

The large-fork regression first failed through the old consumer at 17 MiB and
64 MiB. Through the new consumer both sizes match independently computed full
length/digest and a last-byte-only fork mutation refuses while ordinary bytes stay
identical. The controls also exercise the 64 MiB + 1 refusal through the consumer,
empty attribute hashing, native digest protocol rejection, xattrs, ACLs, flags,
links/targets, omitted roots/metadata, added directory members, missing/changed
files, late publication, output membership and external anchor checks. The actual
compiler fork has an independent before/after comparison alongside its consuming
freeze. Only disposable test-owned inputs are mutated.

Every original environment condition remains explicit:

| Original condition | Evidence here / remaining owner |
| --- | --- |
| Host/build/dependency/toolchain and linker/runtime/dynamic resources | Full declared compiler-fork metadata now consumes; compiler/header scan and SDK settings are frozen. Complete enumeration and build/environment closure remain k235. |
| Copied rejected source, repaired instrument, both receipts, six bootstrap files | k232 replay consumes unchanged k230/k226 evidence. Complete source/build reconstruction remains k235. |
| Guest bundle/Code/companion/fixture/profile/helper/monitor/runtime-sys | Original four archives, host archive metadata and Code 1.137.0 remain bound. Expanded/deployed inputs remain k235. |
| Golden bytes and OS/build/architecture/display | No new golden observation here. k235 must revalidate k228 and reconcile its base-OS versus boot-cohort limit before admission. |
| Reference availability and exact two-size-field signing normalization | Unchanged predecessor replay; actual deployed instrument identity and signature trust remain k235. |
| xattrs/ACLs/resource forks | Complete native metadata for declared filesystem roots within explicit caps. Complete environment selection and deployment transformations remain k235. |
| Protocol/common source/prelude/tools, links and exclusions | Direct implementation/compiler roots and resolved targets here, no exclusions. Complete protocol and environment roots remain k235. |
| Missing/changed/late/unenumerated dependencies | Executable rejecting controls at this metadata consumer. Actual full-environment controls remain k235. |
| Before/after digests and completed external anchors | Retained for this bounded control interval. k235 owns full environment; k223 owns startup/recipe admission. |
| Concrete setup limits and non-admission to k193/k197 | This resolves the declared k232 compiler-size refusal for this new reader only. Greater sizes and all unproved environment conditions still refuse. No compensating native attempt and no slot reservation. |

k233 remains a live node through **custom-native-permission-environment-completion-k235**.
No ancestor closes, no native behavior is classified as infeasible, and no
application persistence or crash recovery is introduced.
