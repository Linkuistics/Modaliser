# Prepared permission instrument bundle

k242 materializes the actual k203 executable in an offline Modaliser bundle,
using the retained history resource recipe. It consumes the entire resulting
tree with k234's metadata checker, native local signature verification and the
unchanged k230 two-size-field executable comparison. This replaces the missing
prepared bundle subject; it does not establish an installation in a guest.

All complete-environment, native-admission, native-qualification, guest-trust
and deployed-instrument flags remain false. k241 retains the full environment
consumer and both original admission boundaries. No guest or slot is allocated.

## Reproduce

From the repository root:

```sh
node --test docs/research/custom-permission-row-evidence/tools/prepared-instrument/check.test.mjs
node docs/research/custom-permission-row-evidence/tools/prepared-instrument/controls.mjs --verify docs/research/custom-permission-row-evidence/tools/prepared-k242
```

For independent evidence, use a new directory:

```sh
node docs/research/custom-permission-row-evidence/tools/prepared-instrument/controls.mjs /tmp/new-prepared-controls
```

The runner replays k238 and its unchanged predecessor chain, including full
golden-byte revalidation. It creates scratch copies for mutation controls and a
separate untouched prepared subject. Replay verifies the retained subject and
repeats each named control on new copies. It compares individual outcomes and
actual bundle identity, not just totals. Each child launcher has a ten-minute
cap; each direct preparation command has a one-minute cap. Partial failures and
scratch subjects are preserved, with no compensating guest.

The retained `result.json` is the external output manifest, excluding itself.
`retained-request.json` carries the prepared completion anchor and original
consuming start. `retained-receipts/` copies its immutable receipt files into the
repository; the complete payload stays at the exact scratch path named by the
request. Losing that payload refuses; the receipt copies cannot replace it.
Preserve the external manifest separately. This assumes trusted anchors and
quiescent inputs, not authentication against an actor replacing all evidence.

## Actual transformations

The three input archives and k203 executable are checked against fixed historical
SHA-256 values before any extraction. Their complete bytes and metadata, the
history recipe/manifest, instrument result, native tools, comparator and tool
source are frozen before preparation and rechecked afterward. The metadata reader
and its implementation are bound by the unchanged k234 consumer.

The recipe follows history `procedure/actions.jsonl` records 5, 6 and 20:

1. Expand the retained Modaliser ZIP with `ditto`, and the current-resource tar
   into a separate directory. Keep that intermediate tree as evidence too.
2. Replace only `Modaliser_Modaliser.bundle`, `LispKitLibraries`, the companion
   resource directory and `Info.plist`, using the retained archives and original
   `cp -R`/tar operations. The companion is the retained k159 package.
3. Copy the exact k203 executable into `Contents/MacOS/Modaliser`, set executable
   permission and apply the original recursive owner-write permission.
4. Apply the original `codesign --force --deep --sign -` and `xattr -cr` steps
   only to this scratch bundle. No candidate is installed, registered or launched.

Copy/extraction are transformations: host archive metadata is not claimed to be
deployed metadata. In particular, the historical `xattr -cr` deliberately clears
bundle attributes, including any exposed resource fork; the original archives
retain their separately frozen metadata. The complete prepared tree's actual
mode, owner, flags, ACLs, xattrs, links and targets are then frozen with no output
exclusions. A later deployment must check its own declared transformations.

Creation is exclusive and restricted to canonical system scratch directories,
including `/tmp` aliases. It cannot prepare under `/Applications`, including
through a symlinked parent. All native commands retain argv, cwd, the explicit
`PATH`/`LANG` environment, start/end, status/signal, stdout/stderr and errors.
Direct tool freezing is not transitive host-runtime or historical build closure.

## Consuming interface and signing boundary

`prepare(newScratchDirectory)` returns `{path, sha256, publishedAtMs}`.
`verifyPrepared(anchor, originalStartupMs)` requires completed publication before
that original start, consumes the original-input and full prepared-tree metadata
freezes, checks mandatory roots and every output, checks the original input
hashes, runs native inspection and repeats the freezes. Never substitute a retry's
time. The native tool and reader bytes are validated before invocation.

The bundle identifier must be `dev.antony.Modaliser`, with executable `Modaliser`.
The checker records the actual ad hoc designated requirement. Native
`codesign --verify --deep --strict` checks local code/resource seal integrity;
[Apple TN2206](https://developer.apple.com/library/archive/technotes/tn2206/)
distinguishes this from policy assessment. An ad hoc requirement is tied to that
version of the code, as described by
[Apple TN3127](https://developer.apple.com/documentation/technotes/tn3127-inside-code-signing-requirements).
No certificate trust, Gatekeeper acceptance, TCC association or guest acceptance
is inferred. No permission is granted by the tool.

k230 compares every executable prefix byte except its exact two size fields,
excluding only the trailing signature payload. No comparator or predecessor is
modified. Its returned `deployed` field is the comparator's second-file label;
here that file is a **prepared offline copy**, not a guest observation.

Both CLIs provide `--help`, JSON results/refusals, exit 0 for bounded consistency,
1 for refusal and 2 for usage. Direct consumption uses:

```sh
node docs/research/custom-permission-row-evidence/tools/prepared-instrument/prepare.mjs verify docs/research/custom-permission-row-evidence/tools/prepared-k242/retained-request.json
```

## Controls and evidence limits

The actual consumer is challenged with changed/missing/added bundle resources,
mode changes, signature-tail and executable-prefix mutations, an undeclared late
root, completion at the original start, and replaced completion bytes. Restoring
receipt bytes does not repair publication after its original bound. Tests never
mutate a retained subject during replay; a separately prepared subject supplies
the final positive control. Pure path and anchor controls cover scratch aliasing,
installed-app locations, missing completion and replacement external digest.

The initial development root `/tmp/modaliser-k242-development` preserves the
incorrect bundle-ID refusal after successful signing and strict verification.
It predates final source and is not a revalidating receipt. Its independent k230
comparison matched 23,502,848 prefix bytes. Only the retained controls root above
names the final tool bytes and untouched subject.

`tools/prepared-k242-development` preserves the later complete predecessor replay
and raw native refusal caused by the checker's missing support for `codesign`'s
`# designated` implicit-requirement display. Native strict verification passed;
the display parser now accepts and retains that exact form. A unit regression
covers it, and output membership separately verifies that the controls manifest
excludes only `result.json`, not an unexpected `completed.json` beside it.

One bounded reviewer found unrestricted output placement and `/tmp` alias
inconsistency. Both were actionable and received direct path regression controls.
No further consumer bypass was reported under the stated trusted-anchor and
quiescent-filesystem assumptions; no second reviewer was commissioned.

## Original condition crosswalk

| Original k222 condition | This increment and remaining obligation |
| --- | --- |
| Host/build/dependency/toolchain | Direct preparation inputs frozen; full historical/build/toolchain closure remains k241. |
| Copied rejected source, actual instrument, both receipts, six bootstrap files | k238 predecessor replay retains the source/reference checks. Actual k203 prepared bundle here; no rebuild or guest deployment. |
| Linker/runtime/dynamic resources | Still k241, including guest loader/rpath/shared-cache resolution, opaque commands and dynamic reads. |
| Guest bundle/Code/companion/fixture/profile/helper/monitor/runtime-sys | Prepared instrument bundle and its companion resources here. Code 1.137.0 and all other expanded/prepared inputs, generation rules and guest consuming checks remain k241. |
| Golden bytes/OS/build/architecture/display | Predecessor replay; intended boot-cohort reconciliation and booted guest checks remain k241. |
| Signing normalization/trust | Actual prepared instrument compared with unchanged k230; local ad hoc seal verified. Guest signature trust and deployment identity remain k241. |
| Metadata/topology | Complete prepared tree and declared direct-input metadata through unchanged k234. Full environment and deployment transformations remain k241. |
| Protocol/common source/prelude/tools/exclusions | Exact original resource recipe plus direct tools here. Full common protocol/prelude/environment closure remains k241. |
| Missing/changed/late/unenumerated consumer controls | Actual prepared-bundle consumer here; full preparation/readiness consumer controls remain k241. |
| Before/after digests, external completed anchors | Bound this preparation and control interval. Original native readiness wiring remains k223. |
| Concrete missing subjects/setup limits, k193/k197 | Successful offline preparation grants no admission and proves no native feasibility. All unproved prerequisites continue to refuse, without an extra guest/start/slot. |

This is a complete prepared-bundle slice, not completion of k241 or any ancestor.
The full consumer must use both boundaries in
[the environment clarification](../../../custom-native-permission-environment-boundaries.md).
Application live-state/no-crash-recovery scope is unchanged.
