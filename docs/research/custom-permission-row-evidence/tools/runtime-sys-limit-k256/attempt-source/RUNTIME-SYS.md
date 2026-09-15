# Runtime-sys generation and consumption

This increment runs the original `SysSync.swift` against the **actual k252
prepared instrument's Scheme bundle**, and checks the generated tree in full.
It fills a generated-resource gap: `runtime.mjs` is a fixture script and says
nothing about Modaliser's `sys/` mirror.

The native source is unchanged and must match every occurrence in the k203
instrumented source map and both original candidate maps. A small harness is
appended in the same Swift file to expose the private fingerprint/README values
without reimplementing Swift's date-to-string conversion. Only this Foundation
program runs, in exclusively owned scratch. The Modaliser executable, Code,
Settings helper, monitor and guests are never launched.

## Reproduce

From the repository root with the retained Node 26.8.2 executable:

```sh
node --test docs/research/custom-permission-row-evidence/tools/runtime-sys/check.test.mjs
node docs/research/custom-permission-row-evidence/tools/runtime-sys/controls.mjs --verify docs/research/custom-permission-row-evidence/tools/runtime-sys-k254
```

For independent evidence, replace `--verify` and its argument with a new receipt
directory. Existing receipt directories refuse. The generator writes its payload
and metadata freezes under a new `/private/tmp/k254-runtime-sys-*` directory;
`request.json` names that exact payload and its original consuming time. Missing
payloads cannot be replaced by copied JSON or recreated under an old anchor.
Verification creates another independent scratch sys tree for mutation controls.
It does not modify the retained sys tree, source, bundle or original receipts.

The original composition replay is separate:

```sh
node docs/research/custom-permission-row-evidence/tools/prepared-composition/controls.mjs --verify docs/research/custom-permission-row-evidence/tools/composed-k252
```

The runtime-sys collector and its verifier each invoke the actual k252 composition
consumer once; that consumer checks all four resources on both sides internally.
They retain the original composition and instrument requests unchanged. The new
interval covers runtime-sys; it does not renew any earlier consuming time.

## What the checker establishes

`checkTree(bundle, sys, contract)` reads every directory and regular file, including
empty directories and dotfiles. It requires exact Scheme membership and bytes,
exact generated README and fingerprint, and no extra sys-root entry. It repeats
both inventories. The contract comes from the source-exact native harness in the
retained runner; a caller-supplied object alone is not generation provenance.
Inputs must stay quiescent: two reads cannot detect a mutation restored between
them. Paths must be canonical and have no symlink ancestors. Links and special
files anywhere in either tree refuse. This is conservative support for the actual
link-free Scheme subject, not a general replacement for k224 link resolution.
The bounds are 20,000 entries and 64 MiB per regular file; no truncation passes.

The consumer deliberately does more than call `SysSync.sync`. That function's
fingerprint uses **bundle relative paths and mtimes**, not copied-file contents.
When its cached fingerprint matches and `sys/scheme` exists, a damaged copy can
remain unchanged while sync returns success. The native cached-path control
exercises that condition, and the independent tree consumer must reject it.
Additional controls remove/change/add actual files, add an empty directory,
substitute a link, change/remove README and fingerprint, and add a sys-root
entry. Every mutation is restored and the complete tree must pass again.
The unit controls also cover a literal `__proto__` filename.

The harness derives the fingerprint from the bundle it is actually given.
A guest bundle whose deployment changed mtimes needs a contract derived there;
the host fingerprint cannot be substituted. The whole environment readiness
consumer still must bind that deployed bundle and the guest execution evidence.
`SchemeEngine.swift` calls sync only for its production-bundle path and can fall
back to the bundle on failure. This standalone harness does not demonstrate that
runtime branch, effective search paths, initial existing sys state or guest boot.

## Provenance and limits

The input metadata freeze completes before generation. It covers the exact
source/tool directories, historical maps, original resource requests, generated
concatenated source, executable, build receipt, compiler, SDK settings, dependency
scan and actual bundle. The final freeze additionally covers the generated config
(including its ownership marker) and complete sys tree. Both use unchanged k234
with empty exclusions and independently derived mandatory roots. Native reader
identity is checked before verification. The outer completion's integer chronology
must precede its original consuming start; its digest is an external anchor.

`before.json` and `after.json` are direct source/map/request hashes, not a claim
that a small map covers all transitive inputs. `commands.json` retains compiler,
scan, generation and cached-control launcher results. Source, binary, scan and
compiler digests are in the payload's `build.json`. The dependency scan is retained
as evidence, **not full toolchain closure**; additional compiler/linker/Foundation/
loader/runtime and historical inputs remain with the full environment work.
Compilation precedes the new input freeze, so this is not attestation of every
compiler read. Native metadata freezes bind their declared roots only.

The tree comparison is byte/membership identity. Its separate k234 freeze checks
metadata for the host-generated subject; neither establishes the guest's copy
metadata, xattrs, ACLs, owner, link transformations, signature trust or completed
guest freezes. The host compiler and runtime are not guest runtime resources.
No native qualification, permission behavior, slot or setup/start allowance is
established or spent.

Receipt scaffolding is externally byte/structure bound, not metadata frozen.
The outer request must be kept as a trusted anchor (for example in VCS); this is
integrity checking, not authentication against replacement of all anchors.
`result.json` is a derived report, excluded from its own receipt inventory along
with the external request; the verifier recomputes results rather than trusting it.

## Original-condition crosswalk

| Requirement | Result here / remaining obligation |
| --- | --- |
| Actual prepared resources and original intervals | Original k252/k242 requests consumed unchanged; full environment still required. |
| Runtime-sys rules and inputs | Original source, real bundle, native generation contract and complete copied tree consumed here. Guest generation and effective runtime branch remain. |
| Sources, both receipts, instrument, bootstrap | k252 chain retained; SysSync occurrences in all three source maps additionally checked. Full historical build closure remains. |
| Guest Node and loader/runtime/dynamic resources | Retained guest.mjs uses Code with ELECTRON_RUN_AS_NODE=1. Absence of standalone Node paths is not a missing-subject finding. Actual guest runtime compatibility/resolution remains. |
| Golden and intended/booted cohort | Original replay retained; boot snapshot reconciliation and real boot evidence remain. |
| Metadata, links, signing normalization/trust | k234 checks declared host roots. Full guest transformations, exact signing comparison and trust remain. |
| Protocol, common prelude/tools, startup | Complete environment enumeration remains; k223 retains startup wiring. |
| Missing/changed/late/unenumerated consuming controls | Runtime-tree controls and immutable freezes here; both full environment consumers remain required. |
| k193/k197 and original caps | No native infeasibility inferred, no guest or reservation. All original criteria remain. |

k255 retains every original k253 condition. This usable generator/consumer closes
only k254; no environment ancestor closes. The application remains live-state-only,
without crash recovery. The accepted permission criterion is unchanged.

## Review reconciliation

The single fresh review identified a missing independent mandatory-root check
when accepting a newly submitted outer completion. The consumer now derives roots
and executable/config locations itself and requires the exact metadata reader.
That is additional validation even though replacing all trusted anchors is outside
the integrity claim. Local validation also found the plain-object `__proto__`
inventory omission and insufficient integer chronology validation; both were
corrected. No second reviewer was commissioned. Development scratch runs are not
retained evidence; the interrupted initial run produced no completed receipt.
