# Helper launcher prerequisite

The complete environment consumer needs the repaired guest launcher owned by
`custom-native-permission-helper-capture-k218`. That work was ordered after the
consumer that needs to freeze its output. k248 moves the existing repair before
the remaining environment work, preserving its key and full repair contract.
It does not implement the repair or complete the environment.

## Reproduce the concrete defect

From the repository root:

```sh
node docs/research/custom-permission-row-evidence/tools/helper-prerequisite/diagnose.mjs --verify docs/research/custom-permission-row-evidence/tools/helper-prerequisite-k248
```

To retain an independent run, supply a new directory instead of `--verify` and
its argument. Use `--help` for the interface and exit codes. `result.json` is the
external evidence anchor and must be preserved separately; this assumes a trusted
root, not authentication against replacement of all evidence. Verification
compares every named observation and every before/after subject digest.

The diagnostic extracts the exact capture callback from frozen
[`helper.mjs`](../helper.mjs), requiring unique boundary anchors. It runs that
callback with inert `spawnSync`, path joining and journal functions. It invokes
the actual `capture` method from both the original controller and
[`composition/settings-helper.mjs`](../composition/settings-helper.mjs).
Neither controller's complete semantic operation nor the full launcher runs.
No process, screenshot, file capture, app or guest is launched by the callback.

The first assertion required successful capture to return without an error; it
failed specifically with `ReferenceError: operation is not defined`. The retained
diagnostic now checks that exact failure, rather than claiming successful capture.
Each callback issues exactly one inert capture command and records entry/return.

| Controlled input | Observation |
| --- | --- |
| Capture status 0, 1 or null | The original callback throws `operation is not defined` after the command returns. |
| Same callback through either controller | The controller journals `capture-failed` with `evidenceComplete:false`; the launcher's outer flag remains true. |
| Remove only the stray native-classification line in memory | A successful callback returns its filename; failed capture now reports `screen capture failed`, but the outer flag remains true. |
| Additionally mark the outer flag in the failed-capture branch | The controller continues to catch the failure and the outer flag becomes false. |

The altered fragments are sensitivity controls held only in memory. They are
not a copied launcher, a deployable repair, or evidence that subsequent semantic
steps and native-prefix classification remain correct. Those are k218's existing
whole-launcher requirements. In particular, these diagnostics do not establish
permission, PNG validity, screenshot cost, prompt exposure or native feasibility.

## Exact missing subject and ordering

The retained launcher still imports `./settings-helper.mjs`, the original
controller. The [k213 composition contract](../composition/COMPOSITION.md#controller-repair-and-consumer-interface)
requires the complete-ancestry controller in the adapted launcher and expressly
assigns capture repair to k218. Freezing the historical launcher or supplying
the corrected controller beside it does not satisfy that contract.

The tree now orders these existing obligations:

1. k248: this reproducible diagnostic and prerequisite-order correction.
2. k218: copy and repair the real guest launcher, consume k213's controller,
   exercise successful/failed capture and subsequent semantic/native behavior
   through inert executable seams, and retain its actual checked output.
3. k249: consume that output in the complete preparation/readiness environment.
4. k223 retains startup-recipe wiring; k216/k217 retain their readiness and full
   execution composition. k217 still consumes the same k218 output.

k218 was moved, not copied or marked complete. Its previous consumers continue
to refer to its stable handle. k247 retains its entire original charter and no
environment ancestor closes. k193/k197 receive this concrete missing prepared
subject; it establishes current non-admission, not an immutable native no-go,
spent slot or impossible setup budget. The repair remains authorized live work.

## Remaining original conditions

All rows of the [two-stage environment boundary](../../../custom-native-permission-environment-boundaries.md)
remain obligatory for k249:

| Original condition | Retained obligation |
| --- | --- |
| Complete source/build/dependency/toolchain, rejected copy, actual instrument, both receipts and six bootstrap files | Consume exact historical subjects and full closure; this diagnostic supplies no build or resource inventory. |
| Loader/runtime/dynamic resources, rpaths, shared caches and opaque commands | Resolve intended guest resources without host substitution. |
| Golden bytes, OS/build/architecture/display and intended boot cohort | Revalidate preparation identity and separately verify actual booted identity. |
| Code, companion, fixtures, profile, helper, monitor and runtime-sys | Consume k246/k244/k242 and predecessors, actual repaired k218 launcher, native SettingsAX and k220 monitor, and actual runtime-sys generation rules/inputs. |
| Metadata, links, resolved targets, signing normalization and trust | Preserve exact two-size-field comparison; verify deployment transformations and actual guest trust independently. |
| Protocol, common prelude, tools and full-consumer controls | Freeze the complete actual set and reject missing/changed/late/unenumerated inputs through both consuming stages. |
| Before/after digests, completed external anchors and guest freezes | The narrow diagnostic binds only its explicitly listed subjects. Complete preparation/readiness intervals remain required. |
| Setup/start/slot caps, no guest and native non-admission | No allocation or reservation here; k193/k197 retain original consequences and evidence distinctions. |

The prepared profile leaves `update.mode` unspecified; `runtime.mjs` is a fixture
script, not runtime-sys evidence. Offline copy metadata is not guest upload or
extraction metadata. No application persistence or crash recovery is introduced.

The separate exact k246 replay command remains the one in
[FIXTURES.md](../prepared-fixtures/FIXTURES.md#reproduce). Diagnostic replay does
not silently stand in for that full prepared-input/predecessor revalidation.
