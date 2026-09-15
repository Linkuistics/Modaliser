# Read-only System snapshot evidence

This tool consumes the original k228 golden request, reads the stopped image's
System volume-group and snapshot list, mounts its single named snapshot read-only,
and compares the snapshot's SystemVersion with the base volume and original OS
observation. It binds complete disk/config/NVRAM bytes before and after, plus
command arguments, executable identities, tool freezes and output membership.
Every raw command and before/after journal must agree with its embedded record;
hashing a contradictory journal does not make it acceptable evidence.
It unmounts its snapshot before detaching its owned image. No VM or app runs.

## Reproduce

From the repository root:

```sh
node --test docs/research/custom-permission-row-evidence/tools/golden-snapshot/receipt.test.mjs
node docs/research/custom-permission-row-evidence/tools/golden-snapshot/capture.mjs --verify docs/research/custom-permission-row-evidence/tools/golden-snapshot-k258/request.json
```

Verification reads all original golden bytes twice and consumes the original
k228 anchor/time; it never mounts a volume or starts a guest. The complete
synthetic suite includes the command-observation controls. Its success establishes
consumer behavior only. The retained native result and exact command receipts
are documented outside this frozen source directory in golden-snapshot-k258/.

For a new observation, pass `create ORIGINAL_GOLDEN_REQUEST NEW_OUTPUT_DIRECTORY`
to capture.mjs. Creation requires a new directory with a canonical parent and
retains failures. Save stdout's external anchor outside that directory. After
publication save `{anchor,originalStartupMs}` there; never renew old consuming
times. Examples and structured exit codes are in `--help`.

The implementation is bounded to one snapshot, one matching System/Data volume
group and the current raw golden's physical store in partition 2. Additional
snapshots or a different topology refuse, rather than being silently omitted.
Each native command has 60 seconds and 16 MiB of output; the full disk uses
streaming hashes. Receipt traversal has 20,000 entries, depth 32 and 64 MiB per
file. Complete System contents are bound by the image bytes, not enumerated as
runtime dependencies. Host tool bytes are frozen; full toolchain/runtime and
metadata closure remain outside this slice.

## What this does not establish

A mounted snapshot, even a sole one, is not selected boot policy. The result
always retains `bootSelectionVerified:false`, `guestBootVerified:false`,
`completeEnvironment:false`, `nativeAdmission:false` and zero guest slots.
The System, Data and snapshot UUIDs are observations, not invented boot identity.
Matching SystemVersion is not signature trust. Apple's
[signed system volume description](https://support.apple.com/guide/security/secd698747c9/web)
places integrity checking in the boot chain; this tool performs no such check.

The installed mount_apfs(8) manual supplies the read-only `-s NAME BASE DEST`
interface. The collector uses `/sbin/mount` output to identify the actual mount;
`diskutil info` does not expose this manually mounted snapshot in the observed
host environment. Its exact snapshot-name/device/path join and read-only flags
are required. The mount parser is a deliberately narrow host-tool compatibility
boundary, not a general filesystem parser. Unrecognized output refuses.

Evidence assumes quiescent inputs and trusted external anchors. Two reads cannot
detect a change restored between them, or prove no VM started between stopped
observations. No authentication against replacement of every anchor is supplied.
Abrupt termination can prevent finally cleanup; partial command receipts retain
ownership information and never become completion. A failed cleanup refuses.

## Original environment crosswalk

| Original condition | Evidence here / remaining owner |
| --- | --- |
| Golden bytes, OS/build/architecture/display | Original k228 request plus fresh whole-image before/after reads and base/snapshot OS join. |
| Intended boot cohort before allocation | Snapshot and group evidence only; selected boot policy still requires reconciliation by k259. |
| Complete source/build/dependency/toolchain; both receipts, rejected source, instrument and six bootstrap files | Existing predecessors remain binding; full enumeration/consumption remains k259. |
| Guest loader/rpath/shared-cache/system commands, Code embedded Node, opaque and dynamic inputs | k259; host paths and tools cannot replace guest identity. |
| Prepared bundles/Code/companion/fixtures/profile/helper/monitor; actual runtime-sys rules and inputs | Original k252 and qualified k257 replays retained separately; this slice changes neither. |
| Signing normalization and trust; metadata and topology | Exact original comparison remains unchanged; guest trust/deployment and full metadata remain k259. |
| Both full preparation/readiness consumers, guest deployment/boot/runtime-sys/completed freezes | k259; synthetic snapshot controls cannot supply actual guest evidence or either complete gate. |
| Missing/changed/late/unenumerated controls, before/after, exclusions, completed anchors | Implemented for this bounded snapshot consumer only; full-consumer controls remain k259. |
| Full protocol/common prelude/tools and original-condition reconciliation | k259 with k223 owning startup wiring. |
| Concrete missing subjects/capped setup to k193/k197 | No native infeasibility inferred; every original criterion/cap remains and no slot is spent. |

Every k255/k253 environment condition remains binding. No environment ancestor
closes. The application remains live-state-only, without crash recovery.
