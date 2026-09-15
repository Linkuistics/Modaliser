# custom-native-permission-resource-metadata-k232

## Goal
Freeze extended attributes, ACLs, resource forks and ownership/flags alongside
unchanged k224 link/file topology, with a real consumer and retained controls.

## Done when
Implement an offline read-only native metadata reader and a consumer that covers
every enumerated file/directory/link and resolved link target. Freeze the reader,
Node and implementations; refuse exclusions and missing roots. Exercise actual
scratch-file xattrs, ACLs, resource forks, symlinks, owner/mode/flags, missing and
changed bytes, late receipts and omitted evidence through the consumer. Retain
completed build/test receipts, named replay results and before/after input checks.
Freeze the actual retained resource archives without claiming expanded deployment
or signature trust. Revalidate predecessors. No guest allocation or native admission.

## Context
Consume tools/link-freeze/LINK-FREEZE.md, signing-identity/SIGNING.md and the
k231 parent brief; preserve all predecessor bytes.

## Implementation plan
Use a small C reader compiled against the installed macOS SDK to read no-follow
xattrs and extended ACLs; hexadecimal output preserves arbitrary attribute names
and binary data. Read errors or explicit size caps refuse. A Node wrapper composes
k224, independently derives metadata paths from verified topology, and compares
metadata before/after consumption under an external publication anchor. All
implementation roots and exact aliases are mandatory; full dependency discovery
belongs to the successor. Keep empty exclusions for this bounded interface.

1. Write consumer controls using temporary files and a stub reader; demonstrate
   missing metadata detection, then implement the C reader and Node consumer.
2. Verify same-byte xattr/ACL/resource-fork and link-target mutations refuse,
   plus omitted roots/evidence and publication-time failures.
3. Build/freeze the final reader, run controls over frozen tool inputs and actual
   retained archives, publish replayable outputs and document exact limits.
4. Apply one bounded adversarial review; retire and commit this child, preserving
   every full-environment condition in k233.

## Decisions (running log)

The first regression fails against an unchanged k224-only wrapper: ordinary
bytes match while changed xattrs go undetected. The metadata wrapper makes that
consumer refusal pass. macOS acl_get_link_np returns ENOENT for an absent ACL
even on an existing directory; Apple's filesec source explains the ambiguity.
Use successful lstatx_np plus filesec_query_property before retrieving a present
ACL. Missing path/read failures remain distinct and fail closed.

The native reader includes XATTR_SHOWCOMPRESSION and no-follow semantics; names
and values are hex framed and values become length/digest records in receipts.
Resource forks use the same actual native extended-attribute read. Explicit
16 MiB per-value/32 MiB total bounds refuse, never truncate. ACL text retains
ordered entries; account-name rendering can cause conservative revalidation
refusal. This is filesystem metadata integrity, not signature trust.


All 31 initial controls passed. One fresh-context review of read.c, check.mjs and
check.test.mjs found no concrete contract violation. The actual complete scan
input attempt at /tmp/metadata-k232-development refused the compiler's metadata
above 16 MiB. Preserve that concrete reader limit; do not infer full toolchain
metadata or native infeasibility. Keep compiler/header byte/topology freezing in
unchanged k224 and apply the metadata consumer to the actual archive resources
and direct reader/control tools. k233 must handle/reconcile large compiler
metadata for full environment closure. Add an oversized scratch-resource-fork
refusal control and retain the actual limit diagnostic.


The actual compiler diagnostic identifies com.apple.ResourceFork as 47,514,278
bytes. It is retained as an explicit refusal alongside the separately valid
compiler/header byte/topology freeze. The final selected resource receipt binds
the four unchanged history archives and checks Code package version 1.137.0.
A fresh final freeze follows all source/documentation edits; development runs
are not represented as final immutable measurements. No native slot is reserved.


Final generation and separate replay both pass all 32 named controls from
`tools/metadata-k232`, including the actual archive identities and Code 1.137.0.
Build/source inputs, file/link topology, selected resource metadata and output
receipts revalidate unchanged. The compiler metadata refusal replays exactly.
No native admission, signature trust, deployed identity or full environment
closure is inferred. Graph metadata for final changed/new files is stale or
untracked; direct final source and executable replay supply their evidence.
