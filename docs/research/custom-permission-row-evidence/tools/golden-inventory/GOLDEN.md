# Read-only golden inventory

This k228 increment identifies the existing local macOS golden by streaming every
byte of `disk.img`, `config.json` and `nvram.bin`, and reads the mounted OS volume's
version/build without starting a VM. It checks exact directory membership, file
mode/owner, arm64/raw configuration and display. It consumes unchanged k224/k221
tool freezes and revalidates k226, including its lifecycle/composition predecessors.
Every result keeps `completeEnvironment`, `nativeAdmission` and
`nativeQualification` false. k229 retains complete environment closure.

## Reproduce

From the repository root:

```sh
node --test docs/research/custom-permission-row-evidence/tools/golden-inventory/check.test.mjs
node docs/research/custom-permission-row-evidence/tools/golden-inventory/capture.mjs --verify docs/research/custom-permission-row-evidence/tools/golden-k228/verification-request.json
```

The retained request supplies the external anchor and original consuming startup
time. Revalidation reads the full disk twice, reruns each named synthetic test,
and revalidates k226. It never attaches a disk or starts a guest. Do not substitute
a retry's current time or rewrite retained inputs. Changed tools, original image
bytes, membership or receipt bytes refuse. Disk reads can take several minutes.

For an independently authorized new offline inventory, use an unused directory:

```sh
node docs/research/custom-permission-row-evidence/tools/golden-inventory/capture.mjs /Users/antony/.tart/vms/testanyware-golden-macos-tahoe /tmp/new-golden-capture
```

Save stdout's `{path, sha256, publishedAtMs}` outside that output directory; after
publication, create a verification request `{anchor, originalStartupMs}`. Creation
is exclusive. Partial failures remain as evidence. A successful capture does not
authorize any native permission slot. `check.mjs --help` documents the direct
consumer, and `capture.mjs --help` the collector and full replay. JSON refusals
exit 1; usage exits 2; bounded consistency exits 0.

## What the consumer checks

The collector requires a canonical local `vms/<name>` directory and explicitly
sets each Tart command's `TART_HOME` to that directory's grandparent. The reader
requires the same binding. This follows the installed Tart 2.32.1
[local-name resolver](https://github.com/cirruslabs/tart/blob/2.32.1/Sources/tart/VMStorageLocal.swift)
and [configuration](https://github.com/cirruslabs/tart/blob/2.32.1/Sources/tart/Config.swift).
A matching basename or display cannot substitute another stopped VM. Tart's
ordinary query updates directory access time and may initialize its cache/tmp
directories; those are outside the golden file-content claim.

The native command sequence is stopped-state query, read-only image attachment,
mounted-volume information, SystemVersion conversion, owned detach, and final
stopped-state query. The full disk/config/NVRAM inventories bracket attachment.
`hdiutil` uses `-readonly -nobrowse -noautoopen -noautofsck`, according to its
installed manual. Exactly one mounted SystemVersion candidate is required.
The volume must belong to that attachment and diskutil must explicitly report
`Writable=false`, `WritableMedia=false`, `WritableVolume=false`, plus `VolumeUUID`.
Missing fields refuse; the collector never retries by making a writable mount.

Each synchronous launcher retains argv, executable, relevant environment override,
start/end, status, signal, stdout and stderr. The reader validates the command
sequence, status/signal and path/volume/OS associations. It is not a scheduling
or timestamp-cadence checker. The owned attachment identity is acquired in memory
before any receipt write, so a failed write still takes the detach path. Unknown
ownership or failed detach remains a cleanup limit; no guessed device is detached.
An abrupt process kill can prevent finally cleanup; raw attachment receipts are
then the cleanup evidence, never a completed observation.

The external completed receipt binds every output, tool-freeze anchor, before/
after inventory and observation. The k224 freeze contains this whole tool directory,
unchanged link/file freeze implementations, resolved Node and the four native CLI
executables. Exclusions are explicitly empty; the reader independently requires
all tool roots. The large disk uses streaming hashes outside k221's in-memory
file reader. Consumer validation rehashes current golden files and rechecks tool
and output inventories. Output receipts never hash themselves.

## Evidence boundaries and review

The observed SystemVersion belongs to the mounted base OS volume. It is not an
attestation of which sealed snapshot would boot, a measurement from a running
guest, or proof that no VM started between the two stopped observations. The
source must remain quiescent; sequential before/after hashes cannot detect
changes restored between observations. Trusted external anchors are assumed
authentic. A party replacing all anchors can replace evidence; synthetic fixtures
remain labelled synthetic and cannot grant native admission.

The initial development refusal is preserved at `/tmp/golden-k228-development`
and copied into the retained root's `development-refusal` directory. It used
incorrect ReadOnly field names; the actual diskutil output reported all three
Writable fields false. Its cleanup succeeded. Its historical tool freeze predates
the correction and is not represented as revalidating against current source.

One fresh reviewer found two actionable defects: receipt I/O before ownership
assignment, and basename-only stopped-state binding. Regression controls first
reproduced both failures, then passed through the corrected ownership helper and
consumer. The corrections are covered by those executable seams; no second
review was commissioned. Controls also reject missing/changed/added files,
aliases, omitted implementation roots, late receipts, missing/writable media
evidence, unrelated volumes, OS paths, missing build, failed detach and incomplete
launchers. All control subjects are synthetic; the actual image is only read.

## Original environment conditions still owned by k229

| k222/k225 requirement | Evidence here / remaining work |
| --- | --- |
| Golden disk identity and OS/build/architecture/display before allocation | Full golden file-content digests and read-only base OS observation here; boot-cohort reconciliation remains explicit. |
| Host/build/dependency/toolchain and linker/runtime/dynamic resources | Only this collector's direct tool bytes here; complete transitive closure remains k229. |
| Copied rejected source, actual instrument, both builds and six bootstrap files | k226 is revalidated; complete source/build reconstruction remains k229. |
| Code archive/resources, guest app/companion/fixtures/profile/helper/monitor/runtime-sys | k229; hashing the base OS image does not enumerate later installed inputs. |
| Signature-tail/two-size-field normalization | k229; no signing normalization occurs here. |
| xattrs, ACLs and resource forks | Disk bytes include internal image bytes, but host file metadata beyond mode/owner is not inventoried here; k229 retains full metadata closure. |
| Protocol, source/prelude/tools, exclusions and external anchors | This bounded tool closure is frozen here; complete protocol/environment scope remains k229. |
| Missing/changed/late/unenumerated consumer controls | Exercised for golden and tool inputs here; k229 retains full-environment controls. |
| Concrete subject/setup limits to k193/k197 | No native infeasibility is inferred from this split or development instrument refusal. All native slots remain unreserved. |

k223 still owns startup recipe admission. No ancestor closes, application
persistence is added, or crash-recovery requirement is revived by this inventory.
