# Qualified host runtime-sys generation

k257 supplies a separate bounded metadata reader and completes k254's host
runtime-sys generation seam. The metadata creation and independent replay pass
all 47 named controls; the runtime creation and separate process replay agree on
all 12 tree outcomes, five pre-native CLI refusals and full resource identities.
Production `Sources/Modaliser/SysSync.swift` is unchanged and matches every
occurrence in the three historical source maps. No guest or application ran.

## Reproduce

From the repository root, retaining the original absolute live resource paths:

```sh
node docs/research/custom-permission-row-evidence/tools/compiler-metadata/controls.mjs --verify docs/research/custom-permission-row-evidence/tools/compiler-metadata-k257
node docs/research/custom-permission-row-evidence/tools/runtime-sys-generation/controls.mjs --verify docs/research/custom-permission-row-evidence/tools/runtime-sys-generation-k257-final
node docs/research/custom-permission-row-evidence/tools/prepared-composition/controls.mjs --verify docs/research/custom-permission-row-evidence/tools/composed-k252
node --test docs/research/custom-permission-row-evidence/tools/runtime-sys-generation/check.test.mjs docs/research/custom-permission-row-evidence/tools/runtime-sys-generation/harness.test.mjs
shasum -a 256 -c docs/research/custom-permission-row-evidence/tools/runtime-sys-limit-k256/SHA256SUMS
```

These use original external anchors and consuming times. Do not renew them or
relocate receipts to make a failed replay pass. New generations require new
output directories. The retained first attempt is incomplete and is never a
verification subject. Replay requires the original live resources; this does not
add crash recovery or make the artifact relocatable.

## Evidence

| Boundary | Observation |
| --- | --- |
| Concrete compiler fork | New native reader hashes all 68,978,124 bytes, matching independent SHA-256 `22e388fd64a70b1750993d66954d350fd5cff0e6c47b3604fe13af1e705f4a11`. |
| Explicit metadata bounds | 128 MiB per value, 256 MiB aggregate per path, 16 MiB each for names and ACL text. Native and consuming scratch controls reject 128 MiB + 1. The 128 MiB positive and last-byte mutation controls pass. |
| Historical boundary | Original reader/consumer/artifacts remain byte-identical. The regression first fails at the old 64 MiB cap; the old k256 checksum manifest passes. |
| Reader provenance | Retained native build commands, flags, version, scanned header/source/SDK inputs, dependency byte/topology freeze, metadata freeze and before/after checks. Both named-outcome runs pass. |
| Native runtime generation | Compile unchanged SysSync plus the evidence harness; generate from the actual k252/k242 prepared Scheme bundle into an exclusively owned temporary config. The original source maps and requests remain binding. |
| Tree membership and contents | 102 bundle entries and 105 sys entries, including all directories, regular bytes, README and fingerprint. Two complete inventories agree. |
| Cached corruption | Native cached sync returns success while corrupted bytes remain; the independent tree consumer rejects them. All mutation cases restore and recheck the original tree. |
| Tree refusals | Missing/changed/added file, added empty directory, link, changed/missing README and fingerprint, extra sys-root membership. Original generation and final restored tree pass. |
| Outer request refusals | Omitted executable root, substituted executable, late completion, noninteger original time and extra field each exit 1 with zero native commands. |
| Two generation freezes | Complete input freeze precedes generation; complete final freeze precedes outer publication and the retained consuming time. Both are rechecked in the separate replay. |
| Independent replay | `generation-replay.stdout` equals `generation-create.stdout` as complete parsed objects, including every named outcome and identity. |

`compiler-metadata-k257/` and `runtime-sys-generation-k257-final/` are the
original retained control outputs. The exact generation command journal is in
that final runtime directory. This directory holds launcher stdout/stderr,
regressions and byte-checked documentary copies of the runtime build/freezes.
`runtime-receipt-copy-identities.json` maps those copies to their original
subjects. Copies preserve ordinary bytes only, not the original metadata or
anchor locations. The original absolute paths remain the consuming subjects.
External manifests/anchors require separately retained trust; they are not
cryptographic authentication against replacement of all evidence.

## Harness repair and excluded attempts

The first runtime attempt completed generation but failed its native cache call:
Foundation converted the now-existing `/private/tmp/...` config to `/tmp/...`,
failing the harness's string ownership comparison. The small native regression
reproduced `OwnedScratchRequired` with that first executable. The repaired harness
uses [POSIX realpath](https://developer.apple.com/library/archive/documentation/System/Conceptual/ManPages_iPhoneOS/man3/realpath.3.html)
for its parent and existing config; cached use passes and parent/final symlink
aliases refuse. Production SysSync remains unchanged. `harness-red.tap` and
`harness-green.tap` record the focused control.

`first-generation-refusal.json` retains the failed command journal; the first
harness/control source copies accompany it. The partial output
`runtime-sys-generation-k257/` has no outer completion and is excluded. The final
run uses a fresh directory and fresh freezes after every edit. Preliminary
regression launches that stopped or timed out before main are also excluded;
they are not native behavior or feasibility evidence. One bounded source review
found no substantive issues in the reader/binding delta; the later canonical-path
repair is covered by its executable regression and the full native replay.

## Remaining environment contract

This closes the source-exact **host** generation seam only. A compiler scan is
not complete compiler/linker/Foundation/loader/dynamic-resource closure, and its
post-build metadata freeze cannot establish metadata at an earlier build instant.
Sequential metadata observations require quiescent subjects; restored-between-read
mutations can evade them. A host-generated fingerprint does not establish the
future guest's bundle mtimes, generation result, effective production branch or
existing sys state.

k255 retains **every** original k253 condition, including both original build
receipts, copied rejected source, actual instrument, six bootstrap files, complete
source/build/dependency/toolchain and runtime closure, protocol/prelude/tools,
helper/controller/SettingsAX/monitor ancestry, Code/companion/fixtures/profile,
actual guest runtime-sys inputs/rules/metadata and generation, intended guest
Node/loader/rpath/shared-cache/system-command/dynamic resources without host
substitution, golden bytes/OS/build/architecture/display and reconciled boot
cohort, exact two-size-field signing normalization and trust, actual deployment,
booted-cohort and completed guest freezes, both complete preparation/readiness
consumers and their missing/changed/late/unenumerated controls, before/after
digests, exclusions, external anchors and original-condition crosswalk.

The retained guest launcher uses Code with `ELECTRON_RUN_AS_NODE=1`; absence of a
standalone Node path is not an unavailable-runtime finding. k223 retains startup
wiring. k193/k197 retain all permission criteria and setup/start/slot caps. No
allocation, reservation, admission or native infeasibility follows from this
increment, and no environment ancestor closes. Live-state scope and no crash
recovery remain unchanged.

## Original composition replay

The exact original k252 command above exited zero. All 17 named outcomes match
the retained original result, both predecessor chains exited zero, and the final
checks of original resource identities passed. composition-replay.stdout and
composition-replay/ retain the result, exact predecessor command journals and
before/after resource records. Their absolute scratch payloads remain the actual
subjects; these byte copies do not relocate their anchors. Original consuming
times and every non-admission field remain unchanged.

SHA256SUMS in this directory covers all new source/control/validation files and
the unchanged production SysSync source as ordinary bytes. The original k256
manifest remains separately runnable and unchanged.
