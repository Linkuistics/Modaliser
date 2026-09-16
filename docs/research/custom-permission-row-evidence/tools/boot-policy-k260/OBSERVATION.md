# Golden boot-policy observation

The stopped golden's System and associated Preboot return zero blessed file and
folder IDs in the installed `bless` informational interface. This does **not**
mean the golden has no boot snapshot. The exact tool source only queries the
snapshot root after resolving a nonempty blessed path; that branch is not
reached here. Boot selection remains unresolved, with a concrete different
interface identified below. Neither full environment consumer is delivered.

## Actual observation

`final-observation/` contains sixteen completed command journals. Commands 10
and 12 are plain `bless --info PATH`; 11 and 13 are `bless --info PATH --plist`,
for the mounted System and same-container Preboot respectively. All exit zero.
Both plain results report no blessed System file/folder, and both plist results
contain two zero Directory IDs with empty paths. The System plist names
`disk10s2` in `Preboot Volumes`, matching the queried Preboot device. Device
numbers and temporary mount paths are observation-local, not stable identity.

The probe chooses its Preboot candidate by same-container membership and volume
name (or role if exposed). The retained System `bless` plist independently
confirms that association for this actual run; this diagnostic is not a general
adversarial topology consumer. System UUID remains
`71F6118B-C902-457B-93E5-A59D21027111`. The original snapshot's separate k258
identity is not promoted into selected-boot evidence.

`before.json` and `after.json` match the complete original k258 golden inventory:
50,000,000,000 disk bytes, configuration and NVRAM, arm64 and 1024×768. Direct
source/tool digests in `inputs-before.json` and `inputs-after.json` agree. The
read-only attachment was detached (command 14), and the final Tart query reports
the original golden stopped (command 15). No VM, guest, app or native driver ran.

## Version-matched explanation

The installed binary identifies itself as `bless-331.100.3` (command 1). Apple
publishes that tag at revision `87117e9ad2d7d44f7e3e004e1fe7e553cf9be1ae`.
The adjacent unmodified Apple source files retain their license headers.

- [handleInfo.c](https://github.com/apple-oss-distributions/bless/blob/87117e9ad2d7d44f7e3e004e1fe7e553cf9be1ae/handleInfo.c#L576)
  separates plist serialization from plain APFS reporting. The snapshot lookup
  at line 696 is reached only through a nonempty blessed path and a resolved,
  mounted volume. Missing snapshot output therefore does not describe the
  result of a snapshot-root query.
- [BLHandleAPFSBlessData.c](https://github.com/apple-oss-distributions/bless/blob/87117e9ad2d7d44f7e3e004e1fe7e553cf9be1ae/libbless/APFS/BLHandleAPFSBlessData.c#L136)
  implements `BLGetAPFSSnapshotBlessData` using `APFSIOC_SNAP_LOOKUP` with
  `SNAP_LOOKUP_ROOT`. A nonzero returned transaction ID selects the UUID for
  reporting. This is the next concrete getter to investigate, not an interface
  exercised by this observation. Do not substitute the neighboring snapshot
  creation or root-setting operations; they mutate state.
- [bless.c](https://github.com/apple-oss-distributions/bless/blob/87117e9ad2d7d44f7e3e004e1fe7e553cf9be1ae/bless.c#L149)
  reads the optional `--info` argument from the immediately following non-option.
  The path must precede `--plist` in this command form.

Even a successful direct snapshot-root getter would identify a volume's root
snapshot, not by itself reconcile the VM's selected volume and boot policy.
Apple documents that [auxiliary storage](https://developer.apple.com/documentation/virtualization/vzmacauxiliarystorage)
holds guest boot-loader data and must accompany the main disk when moving a VM.
The retained NVRAM bytes bind that input but are not a decoded policy observation.
The successor must establish the actual selection relationship without host boot
state substitution. No claim is made that the missing evidence is impossible to
obtain, or that the exact native subject is unavailable.

## Reproduction and evidence limits

From the repository root, after consuming the original k258 request unchanged:

```sh
node docs/research/custom-permission-row-evidence/tools/golden-snapshot/capture.mjs --verify docs/research/custom-permission-row-evidence/tools/golden-snapshot-k258/request.json
node docs/research/custom-permission-row-evidence/tools/boot-policy-observation/probe.mjs /private/tmp/new-boot-policy-observation
```

The destination must not exist and its parent must be canonical. Each explicitly
journalled command has a 60-second timeout and 16 MiB output bound. Internal
plist conversions use the existing helper, without separate command journals or
that timeout; this is not a fully bounded tool-execution consumer. The probe streams the
whole disk twice, records direct input digests, keeps failed attempts and uses
the existing ownership-before-persistence attachment helper. Its zero exit means
completed diagnostic observation only. It is not a reusable trusted receipt
consumer, nor a missing/changed/late/unenumerated full-environment test suite.

The source and explicit direct inputs were fixed throughout the completed run.
The input list does not cover transitive tool/runtime dependencies or full
filesystem metadata. Before/after equality assumes quiescence and cannot detect
changes restored between reads. No assertion excludes VM activity between the
two stopped queries. Command environment fields record overrides, not the full
inherited environment. Output manifests exclude themselves and are integrity
records, not authenticated attestations. Ordinary receipt bytes do not replace
the live source subjects named in their input maps.

`SHA256SUMS` binds the retained evidence files (excluding itself) and the probe
source. From this directory, `shasum -a 256 -c SHA256SUMS` checks those bytes;
it does not re-observe native state or implement an environment gate.

`observation/` and `attempt-probe.mjs` preserve an incomplete first attempt. Its
plist arguments incorrectly placed the mount path after `--plist`; exit 255
and the error are retained. Its owned detach succeeded. It has no after-audit
or completion and must never be consumed as unchanged-input evidence. The
corrected run uses a fresh output directory. A single fresh reviewer identified
that failure paths skip the after-audit; this is retained as a diagnostic limit,
not presented as successful verification. A failed detach also remains a refusal;
abrupt termination can prevent cleanup. No second review ran.

## Predecessor verification

The exact qualified k257 runtime-sys replay exited zero; its complete parsed
result matches `runtime-sys-generation-k257-final/result.json`, including all
12 tree/cache outcomes, five pre-native refusal outcomes and every identity.
`runtime-replay.stdout` and stderr retain the result. The exact k258 replay also
exited zero and matches every original observed identity; `snapshot-replay.*`
retains it. The unchanged snapshot consumer's 41 tests pass with zero failures,
cancellations or skips (`snapshot-tests.tap`). Original anchors and consuming
times were not rewritten. These checks do not supply either complete gate.

## Original-condition handoff

`custom-native-permission-boot-policy-environment-k261` retains **every** original
k259/k255/k253 and earlier environment condition. This observation closes only
the bounded k260 documentation/diagnostic task; k259 and all environment ancestors
remain live. The required selected boot policy, actual guest cohort, full
source/build/dependency/toolchain and loader/rpath/shared-cache/dynamic resources,
both build receipts, rejected source, instrument, six bootstrap files, complete
protocol/prelude/tools, prepared resources, metadata transformations, exact
two-size-field signing comparison, signature trust, guest runtime-sys/deployment
and completed freezes remain mandatory. Both full consumers and their rejecting
controls remain required. k223 owns startup wiring; k193/k197 retain their
criteria and all original setup/start/slot caps. No admission, native infeasibility,
permission waiver, crash recovery or host delivery follows from this observation.
