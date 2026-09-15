# Recorded build source reconstruction

This k236 check reconstructs the logical `during` source maps of the rejected,
original repaired and actual k203 instrument builds. It checks every original
`before` file against the current source tree, compares complete membership in
the historical scan scope, and materializes every changed or added source in a
new sparse `copies/<build>/` tree. This includes the exact SchemeEngine library
registration insertion. Unchanged files stay at their original paths and are all
included in the byte/topology freeze. The completed receipt maps every logical
build path to either an original file or its reconstructed copy.

This is **recorded source availability**, not compilation reproduction, a claim
that historical maps recorded every compiler read, or complete environment
closure. All success results keep `completeEnvironment`, `nativeAdmission`,
`nativeQualification` and `signatureTrustVerified` false. No candidate executable
runs, no build injects into the working tree, no guest is allocated and no native
slot is reserved.

## Reproduce

From the repository root:

```sh
node --test docs/research/custom-permission-row-evidence/tools/source-inventory/check.test.mjs
node docs/research/custom-permission-row-evidence/tools/source-inventory/controls.mjs --verify docs/research/custom-permission-row-evidence/tools/source-k236
```

Generate independent evidence in an unused directory:

```sh
node docs/research/custom-permission-row-evidence/tools/source-inventory/controls.mjs /tmp/new-source-controls
```

The runner revalidates k234's metadata/Code/archive results and unchanged
k232/k230/k226/k224/k221/lifecycle/composition predecessors, then k228's full golden
image result. It records exact commands, working directory, start/end times,
exit/signal, stdout/stderr and errors. It freezes source inputs before testing,
checks them before/after the controls, and stores each named test outcome. Replay
compares individual outcomes and all retained output hashes. Predecessor commands
have a ten-minute launcher cap; a timeout refuses with its diagnostics. Golden
replay reads the complete 50 GB image twice and may take several minutes.

Creation is exclusive; partial failure is retained. Do not overwrite a retained
root, change its original startup time, or use a different build under the old
identity. `result.json` is an externally trusted output manifest excluding itself;
retain it and the SHA-256 returned at creation separately. This assumes trusted
external anchors, not authentication against replacing all anchors and evidence.
The source consumer's anchor and original consuming time are in `request.json`.

## Interface and source boundary

`createSourceFreeze(specPath, newDirectory)` returns the external
`{path, sha256, publishedAtMs}` anchor. `verifySourceFreeze(anchor,
originalStartupMs)` consumes it. The version-1 specification has an absolute
`repo` and a nonempty `builds` array. Each build has a unique `name`, an absolute
`receipt`, and a `replacements` object mapping logical relative build paths to
absolute retained source files. An optional `engine` has `path`, `marker` and
`insertion`; the marker must occur exactly once and the exact reconstructed
bytes must equal the recorded digest. Instrument builds additionally name their
absolute `before` and `during` map files and require a successful build receipt.
Optional `provenance` paths bind additional raw inputs. The actual runner requires
the instrument replacement map and both original build recipes there.
The retained actual `spec.json` is the concrete three-build example.

The scan matches the historical recipes: recursively enumerate regular files in
`Sources` and `.build/checkouts`, and include `Package.swift`, `Package.resolved`
and `.build/workspace-state.json`. Entries named `.git` and `.build` inside those
scans are explicitly excluded as in the original builders. Other special entries refuse. Source symlinks were absent from the historical
regular-file maps: this checker records their containing directories separately
and freezes those whole directories through k224, including every link and
resolved target. These directories can conservatively include siblings outside
the historical source map. Cycles, dangling targets and unsupported target types
refuse. Retained replacement files and ancestor aliases also use k224 topology. All before-map keys must survive in the during map;
all changed/added entries require exactly one replacement or engine mapping.
Removed originals and excess mappings refuse.

The consumer re-enumerates source reads independently from the stored inventory,
requires every original alias and direct implementation root in verified k224
topology, verifies all copied bytes, and checks k224 again. The entire copies tree
is frozen, so extra copies refuse. This tool directory, unchanged link/file-freeze
implementations and resolved Node executable are mandatory roots. Freeze output
exclusions are empty; output trees must remain outside selected input roots.
Sequential comparison requires quiescent inputs and cannot detect a mutation
restored between observations. New copy metadata is not evidence of historical
or deployed metadata; this increment deliberately claims bytes/topology only.

Both CLIs provide `--help`, JSON data/errors and exit 0 for bounded consistency,
1 for refusal, and 2 for usage. Direct verification is:

```sh
node docs/research/custom-permission-row-evidence/tools/source-inventory/check.mjs verify docs/research/custom-permission-row-evidence/tools/source-k236/request.json
```

## Original k222 conditions and remaining environment work

| Original condition | Evidence here / remaining obligation |
| --- | --- |
| Exact host/build/dependency/toolchain inputs | Every recorded before/during source/dependency file is checked. Historical unrecorded reads, actual toolchain/environment reconstruction remain open. |
| Copied rejected source, actual instrument, both receipts, six bootstrap files | Reconstructed changed/added rejected source is copied; complete logical maps of all three builds are checked. Six bootstrap files are unchanged members. k226 predecessor binds actual binary/reference identities. This is not a rebuilt instrument or deployed bundle identity. |
| Linker/runtime/dynamic resources | Remain open; source maps are not a dependency discovery mechanism. |
| Guest bundle/Code/companion/fixture/profile/helper/monitor/runtime-sys | k234 retains original archive bytes and Code 1.137.0. Expanded/deployed resources remain open. |
| Golden bytes and OS/build/architecture/display | k228 replay revalidates exact bytes and base OS 26.5/25F71, arm64, 1024x768. Boot-cohort reconciliation remains open. |
| Exact two-size-field signing normalization and signature trust | k230 replays unchanged through k234. Actual instrument bundle/deployed identity and signing trust remain open. |
| xattrs/ACLs/resource forks | k234's declared-root metadata replay remains valid. Source copies here preserve byte identity only; complete environment metadata and deployment transformations remain open. |
| Protocol/common source/prelude/tools, explicit exclusions and aliases | Source scan boundaries and direct tools are bound here. Complete protocol, common prelude and transitive environment selection remain open. |
| Missing/changed/late/unenumerated dependencies through actual consumer | Covered for this source consumer, including omitted original alias/tool roots. Full-environment rejecting controls remain open. |
| Before/after digests and external completed anchors | Retained for this source control interval and its predecessors. The full environment and k223 startup interval remain separate obligations. |
| Concrete missing subjects/capped setup limits; non-admission to k193/k197 | Source-consistency failure refuses; successful source checks grant no native admission. No compensating attempt or native infeasibility is inferred. |

The consuming child of k235 retains every original environment completion
criterion. k223 retains startup-recipe ownership. This adds no application
persistence or crash recovery, and closes no ancestor environment node.

## Development and bounded review

The first actual development run at `/tmp/source-k236-development` revalidated
both predecessors and then refused KeychainAccess's linked EnumTests.swift
under `Lib/TestHost-MacCatalyst/KeychainAccessTests-MacCatalyst`. Its historical
builder skipped symlinks; the source-map comparison remains faithful to that
scope, while the added directory topology freeze binds those omitted links. A
synthetic external-link target change now refuses through the consumer. This is
an instrument correction, not a native feasibility result.

One bounded reviewer identified the raw instrument replacement-map omission.
A formatting-only provenance mutation reproduced acceptance before correction
and refusal after explicit provenance freezing. The correction also freezes
both original build recipes. Other source/tool alias omission controls remain
executable. No second in-session reviewer was commissioned.

`/tmp/source-k236-development-2` exercised all actual source maps after the
link correction. It predates the final runner/document bytes and is not the
final revalidating receipt. Use the retained `tools/source-k236` root above.
