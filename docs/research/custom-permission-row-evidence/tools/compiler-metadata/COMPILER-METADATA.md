# Bounded compiler metadata reader

A separately identified derivative of k234's native reader and consumer. All
original k234/k256 artifacts remain unchanged. This pair permits 128 MiB per
xattr value and 256 MiB aggregate values per path, with unchanged 16 MiB
name-list and ACL-text bounds. It reads one complete bounded value at a time
and hashes every byte. The version-2 digest protocol is unchanged; source,
executable and consuming anchors identify this separate implementation.

The actual Swift compiler fork is 68,978,124 bytes. The controls compare the
native digest with an independent full named-fork read and freeze the Swift
compiler along with Clang, all scanned headers, SDK settings, reader sources,
Node, unchanged link/file-freeze implementations, tools and retained archives.
Build commands, dependency scan and before/after input digests are retained.
Compilation precedes the metadata freeze: this is not historical build
metadata or full linker/runtime/dynamic-resource closure. Quiescent subjects
are required; changes restored between observations may evade the checks.

## Commands

From the repository root:

```sh
node docs/research/custom-permission-row-evidence/tools/compiler-metadata/controls.mjs docs/research/custom-permission-row-evidence/tools/compiler-metadata-k257
node docs/research/custom-permission-row-evidence/tools/compiler-metadata/controls.mjs --verify docs/research/custom-permission-row-evidence/tools/compiler-metadata-k257
```

Creation requires an unused output directory; partial failures are preserved.
Verification checks every retained output and named outcome against the original
external anchors/times, then repeats the native comparisons and scratch controls.
Only scratch subjects are mutated. The exact k234 predecessor is revalidated.
The controls include the actual Swift fork, 68,978,124-byte and 128 MiB scratch
positives, last-byte corruption, 128 MiB + 1 rejection in reader and consumer,
malformed digest and aggregate-limit responses, missing roots, replaced reader,
links, metadata-only mutations and chronology. Protocol substitutes only test
validation; they are not native observations.

Exit 0 means bounded consistency, 1 refusal, 2 usage. Native reader stderr,
signal, timeout or nonzero exit refuses even with partial JSON. The consumer
retains its 30-second reader timeout and 72 MiB output cap; values are digests.
No app, guest or native slot is used, and no environment or trust gate opens.
All original k253 conditions remain with k255; startup wiring remains k223.
See ../runtime-sys-generation/RUNTIME-SYS.md for the consuming generation seam.
