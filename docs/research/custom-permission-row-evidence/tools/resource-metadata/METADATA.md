# Metadata-aware resource freeze

k232 adds a consuming macOS metadata inventory to unchanged k224/k221 link and
file freezes. It covers every declared file, recursive directory and symbolic
link, plus the resolved target of each recorded link. It records full POSIX mode,
UID/GID, BSD flags, ordered ACL text and every exposed extended attribute's raw
name, length and SHA-256. Resource forks and compression attributes are included.
A selected filesystem corpus is **not full environment closure**. Every result
keeps complete environment, signature trust and native admission false.

## Reproduce

From the repository root:

```sh
node docs/research/custom-permission-row-evidence/tools/resource-metadata/controls.mjs --verify docs/research/custom-permission-row-evidence/tools/metadata-k232
```

To create a separate receipt, use an unused directory:

```sh
node docs/research/custom-permission-row-evidence/tools/resource-metadata/controls.mjs /tmp/new-metadata-controls
```

The runner revalidates k230 and its reference/freeze/lifecycle/composition
predecessors before its own interval. It builds only `read.c`, with the resolved
Clang and SDK, C11 and warnings as errors. It records all compiler-scan header
inputs and before/after digests, with a separate unchanged k224 byte/topology
freeze; this is not a complete compiler/linker/runtime closure or a compiler
metadata freeze. The built reader and every direct implementation directory, Node,
control mutation tools and archive reader are frozen before controls run.

The actual corpus is the four archives named by the unchanged history procedure's
`setup-archives.json`: Modaliser, Code, current application resources and companion.
Their expected original hashes are pinned in the runner. Code's package.json is
read directly from the archive and must identify version 1.137.0. No archive is
extracted, no candidate is signed or executed and no guest is allocated. This
establishes retained archive identity and **host archive metadata**, not the
metadata or signing trust of a future expanded/deployed bundle.

The root retains commands, start/end times, exit status, signal, stdout/stderr,
build inputs, before/after consumer results and every named test outcome.
`result.json` is an externally trusted output manifest, excluding itself.
Revalidation checks output hashes and each test's name/result, not matching totals.
Write-once creation preserves partial failures; do not overwrite an old root or
replace the original startup time with a retry's current time. The development
root `/tmp/metadata-k232-development` retains the initial compiler-metadata
refusal. `/tmp/metadata-k232-archives-development` predates final source and
documentation; neither is represented as a current revalidating receipt.

The actual Clang executable has a 47,514,278-byte `com.apple.ResourceFork`,
exceeding the reader's 16 MiB per-value cap. The final runner retains and replays
that exact refusal in `compiler-metadata-limit.*`; it does not truncate, omit the
attribute and claim success, or infer that native permission behavior is
infeasible. Compiler **bytes** remain frozen separately, while compiler metadata
is explicitly incomplete. k233 must handle or reconcile this concrete instrument
limit before claiming full toolchain metadata or allowing downstream admission.

## Direct interface

`createMetadataFreeze(specPath, newOutputDirectory, readerPath)` is asynchronous
and returns `{path, sha256, publishedAtMs}`. Its version-1 specification is:

```json
{"version":1,"roots":["/absolute/input/file-or-directory"],"exclusions":[]}
```

Roots and the reader must be normalized absolute paths. k224 rejects overlapping
resolved roots, cycles, dangling links and unsupported filesystem types.
The wrapper explicitly refuses all exclusions; callers must select input roots
that do not include output trees. It adds the specification, native reader,
Node and complete metadata/link-freeze/freeze implementation directories as roots.
Store the returned anchor outside the receipt it identifies.

`verifyMetadataFreeze(anchor, originalStartupMs)` checks publication timing,
exact receipt membership and k224's file/topology evidence before running the
reader. It independently requires every original declared path and resolved
root, derives metadata paths from verified topology, compares every metadata
record, and repeats file/topology and metadata checks. Omitted metadata, reader
or aliases cannot be rescued by a self-consistent smaller inner freeze.

The CLI exposes the same consumer:

```sh
node docs/research/custom-permission-row-evidence/tools/resource-metadata/check.mjs verify docs/research/custom-permission-row-evidence/tools/metadata-k232/request.json
```

`--help` documents creation and usage. Exit 0 means bounded consistency, 1 means
refusal and 2 means usage. A nonzero native reader, signal, timeout, malformed
output or stderr refuses; a printed partial JSON result is never success.
The reader accepts one absolute path and has no write operation.

## Native boundary

The reader uses no-follow `lstatx_np`, queries ACL presence, then retrieves a
present ACL. The initial `acl_get_link_np` implementation refused existing files
without ACLs because absent-property and absent-file cases both returned ENOENT.
The explicit filesec presence query distinguishes them after a successful stat;
other errors remain refusals. This choice follows Apple's
[filesec implementation](https://github.com/apple-oss-distributions/Libc/blob/main/gen/filesec.c)
and [statx implementation](https://github.com/apple-oss-distributions/Libc/blob/main/sys/statx_np.c),
checked against the installed SDK 27.0 headers retained by the build.

`listxattr`/`getxattr` use `XATTR_NOFOLLOW | XATTR_SHOWCOMPRESSION` from Apple's
[xattr interface](https://github.com/apple-oss-distributions/xnu/blob/main/bsd/sys/xattr.h).
Names and values are hexadecimal framed, so newline names and binary values are
unambiguous. The full values are read before the consumer hashes them. Each list
or value is limited to 16 MiB and aggregate values to 32 MiB per path; exceeding
these limits refuses without truncation. Native calls and stdout acquisition have
a 30-second per-path launcher limit; timeout is failure, not partial evidence.

A stat comparison rejects identity/size/mode/owner/flags/mtime/ctime changes during
a native read. Sequential before/after checks require quiescent inputs and cannot
detect a mutation restored between observations. ACL text includes ordered entries
and native name rendering; account-name changes can conservatively refuse replay.
The caller trusts the reader's built bytes and the external anchors. This is not
an authentication scheme against replacing the reader and all trusted anchors.

As in k224, an ancestor alias binds its reached target's metadata but not unrelated
sibling contents. An explicitly declared directory or final directory-link target
is recursive. Ordinary non-link ancestor directories, mount identity, external
account databases, code-signing trust and transitive runtime dependencies are
outside this filesystem-only boundary. Preserving metadata is not deciding which
metadata a deployment operation intentionally transforms.

## Controls and remaining work

The first test failed against a k224-only wrapper: ordinary file bytes were equal,
but an xattr-only mutation was accepted. It passes through the metadata consumer.
The 32-case suite also checks real scratch resource forks, ACL add/remove, file flags,
empty/removed/newline-name xattrs, directory metadata/membership, link-own and
resolved-target metadata, ancestor aliases, byte/mode/missing inputs, publication,
receipt membership, exclusions and omission attacks. UID/GID comparison is checked
with fabricated receipt values; no privileged ownership mutation is attempted.
All mutation targets are disposable test-owned files. One bounded fresh-context
review of the native reader, consumer and initial 31 tests found no concrete
violation of this stated contract. The added oversized-resource-fork control
checks the existing refusal boundary; no second reviewer was commissioned.

**custom-native-permission-resource-closure-k233** retains every original k222
condition, explicitly reconciled here:

| Original condition | Evidence here / remaining owner |
| --- | --- |
| Host/build/dependency/toolchain and linker/runtime/dynamic inputs | Reader compiler-scan byte/topology freeze is retained; compiler resource-fork metadata refuses at 16 MiB. Full closure and resolution of that instrument limit remain k233. |
| Copied rejected source, repaired instrument, both builds, six bootstrap files | k230 replay consumes unchanged k226; source/build reconstruction remains k233. |
| Guest bundle/Code/companion/fixture/profile/helper/monitor/runtime-sys | Four retained archives and Code package identity here; complete expanded/deployed resources remain k233. |
| Golden identity and OS/build/architecture/display | k228 replay during k231 passed 28 controls and exact golden bytes; base OS 26.5/25F71, arm64, 1024x768. k233 must revalidate and reconcile boot-cohort limitations. |
| References and exact signing normalization | k230 replay passes; actual instrument deployment and bundle signature trust remain k233. |
| xattrs/ACLs/resource forks | Reader and consuming metadata closure for declared filesystem roots here; complete environment selection and deployment transformations remain k233. |
| Protocol/source/prelude/tools, links and exclusions | Complete direct roots here, exclusions empty; full protocol/common prelude/environment enumeration remains k233. |
| Missing/changed/late/unenumerated inputs | Runnable controls at this metadata consumer; full-environment controls remain k233. |
| Before/after digests and external completed anchors | Retained for this bounded interval; k233 owns full environment and k223 startup recipe admission. |
| Concrete subject/setup limit and k193/k197 non-admission | The compiler metadata cap is a concrete instrument refusal, carried to k233 and k193/k197. It does not establish native behavioral infeasibility or permit a compensating guest. All gates stay closed; no slot is reserved. |

No ancestor closes and no application persistence/crash-recovery requirement is
introduced by these offline experiment artifacts.
