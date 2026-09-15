# Permission experiment environment boundaries

The row experiment has two environment checks. Before allocating a guest,
identify and freeze the exact prepared inputs and implement their consuming
checks. During that guest's bounded setup, verify its actual installation and
runtime against those inputs. Complete both before starting the native test
driver. A prepared deployment subject and an observed guest installation are
different evidence.

This reconciles the existing protocol's ordering; it does not grant admission,
withdraw an acceptance criterion, or establish complete dependency closure.

## Why the distinction is required

The [row protocol's Common setup and immutable start section](../specs/native-permission-row-entry.md#common-setup-and-immutable-start)
installs and signs the candidate during setup, records process starts and then
requires completed guest freezes, runtime-sys collection and compiled/deployed
checks before driver admission. Preparation reserves a slot; driver admission
consumes its measurement attempt. Setup failure still spends the reserved slot.

The execution charter in `custom-native-permission-entry-control-k183`, under
`Immutable admission and evidence`, is explicit: source/build/control identities
are checked before any guest starts; deployed identities and completed guest
freezes are additionally checked before driver admission.

The protocol's earlier requirement for checked build and deployed identity
before any guest starts, and the environment descendants' “COMPLETE
pre-allocation” wording, must distinguish the prepared deployment subject from
the actual installation in a future guest. Read literally as the latter, that
would require the result of setup before setup can begin. The explicit setup and
readiness sequence supplies the intended ordering. Frozen predecessor documents
and receipts remain unchanged; this clarification accompanies their consumption.

## Required evidence at each boundary

| Subject | Before allocation: preparation and checker | Before driver admission: actual guest setup |
| --- | --- | --- |
| Source/build/control identity | Consume both original build receipts, all recorded and additional required build/toolchain inputs, copied rejected source, actual instrument and six unchanged bootstrap files. | Verify the installed subject corresponds to the prepared identity; no substitution or rebuild under an old identity. |
| Loader and runtime resources | Resolve and freeze the complete required resources for the intended guest filesystem and loader context, including rpaths, shared caches, opaque commands and dynamic inputs. Host paths cannot substitute guest identity. | Bind actual guest loader/runtime evidence to the prepared set. An unexplained read or identity mismatch fails setup. |
| Golden and OS cohort | Revalidate exact golden bytes, OS build/architecture/display and reconcile the intended boot cohort before allocation. Base-volume metadata alone is insufficient for a claim about the selected boot snapshot. | Check the booted guest against that already reconciled cohort. Booting a guest is not a way to discover missing pre-allocation identity. |
| Bundles and signing | Prepare the actual instrument deployment subject and expanded resources; bind signing inputs and the exact two-size-field comparison. Keep signature comparison separate from signature trust. | Verify actual bundle/signature trust and compiled/deployed identity after the permitted installation/signing step. |
| Code, companion, fixtures, profile, helper, monitor, runtime-sys | Enumerate exact prepared resources, including retained Code 1.137.0 and the inputs and rules that generate runtime-sys. Declare expected transformations and output exclusions. | Consume complete deployed and generated inputs before readiness, including actual runtime-sys. Fail unexpected transformations or unenumerated inputs. |
| Metadata and topology | Freeze required xattrs, ACLs, resource forks, links and resolved targets. A selected archive inventory is not complete resource closure. | Check deployed metadata against the declared transformation contract; do not treat host archive metadata as deployed metadata. |
| Protocol, tools, source and common prelude | Freeze the whole actual input set and implement consumers with missing/changed/late/unenumerated-input controls. | Bind the same frozen recipe and tools, all completed launchers and guest freezes to the original readiness interval. |
| Timing and anchors | Require completed external anchors and before/after digests, with explicit exclusions and no self-reference. | Await every setup operation and freeze; keep setup, measurement and cleanup evidence separate. A later receipt cannot repair an earlier admission. |

Every row remains obligatory. Implementing the guest-facing consumer offline
does not require allocating a guest. Its synthetic positive and rejecting
controls establish checker behavior only. The real guest evidence is produced
by the already authorized native leaves after their separate preparation gates
pass. A missing prerequisite refuses at its own boundary, without a replacement
guest, extra start, extended cap or accepted partial result.

## What the retained inventories establish

On 2026-09-16 the exact [k238 replay command](custom-permission-row-evidence/tools/load-inventory/LOADS.md#reproduce)
exited zero and revalidated 41 named load controls, including its k236 predecessor
chain. The returned `completeEnvironment`, `nativeAdmission`,
`signatureTrustVerified` and `instrumentDeployed` fields were all false.

The [load inventory](custom-permission-row-evidence/tools/load-inventory/LOADS.md)
contains unresolved declarations, not a failed search for system libraries.
The [source inventory](custom-permission-row-evidence/tools/source-inventory/SOURCE.md)
checks recorded source maps, not every historical compiler read.
The [golden inventory](custom-permission-row-evidence/tools/golden-inventory/GOLDEN.md)
checks exact image bytes and a read-only base OS observation, not the booted
cohort. The instrument self-pair is not a deployed bundle check.

These are useful partial inputs to the full consumer. None establishes an
unavailable exact subject, an impossible capped recipe or native behavioral
infeasibility. Their success cannot open a native gate. Their unresolved work
must be investigated rather than converted into a negative result.

## Remaining implementation

`custom-native-permission-environment-resolution-k239` retains complete resource
enumeration and consuming implementation. Its successor must compose the
retained tools into the actual environment check, perform the remaining resource
investigation, and exercise mutations through that consumer. A schema, declaration
parser or additional selected-file inventory alone does not complete it.

`custom-native-permission-startup-freeze-k215` retains the shared environment and
startup obligations. `custom-native-permission-startup-recipe-k223` consumes
the environment checks in the existing startup recipe and readiness gates.
k193 and k197 continue to receive precise non-admission while prerequisites are
missing. This clarification creates no guest or reservation and closes no
environment ancestor. It adds no application persistence or crash recovery.

## Bounded review reconciliation

One fresh review identified the derived phase ambiguity and the protocol's early
deployed-identity wording. Both are actionable documentation issues reconciled
by the explicit setup/readiness contract above. Its third finding—that incomplete
inventories are not evidence of impossibility—is retained as the evidence limit.
No acceptance change or human scope decision was required, and no second review
was commissioned.
