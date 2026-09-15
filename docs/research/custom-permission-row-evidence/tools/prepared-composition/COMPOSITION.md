# Prepared resource composition

This consumer checks the actual prepared k242 instrument, k244 Code, k246
fixtures/profile/companion and k250 helper/observers together. It invokes each
unchanged resource verifier on both sides of the composition check. Each keeps
its own original external anchor and consuming time. A new combined completion
does not renew an old request or authorize driver admission.

This is a usable preparation increment. Full environment preparation and guest
readiness remain with k251's successor. Guest Node, loader/shared-cache/system
commands, historical build closure, golden boot-cohort reconciliation, signing
trust, deployment transformations, runtime-sys generation and actual guest
freezes remain required. No guest or native slot is created. The static profile
still leaves `update.mode` absent; `runtime.mjs` remains a fixture script.

## Reproduce

From the repository root, using the retained Node 26.8.2 executable:

```sh
node --test docs/research/custom-permission-row-evidence/tools/prepared-composition/check.test.mjs
node docs/research/custom-permission-row-evidence/tools/prepared-composition/controls.mjs --verify docs/research/custom-permission-row-evidence/tools/composed-k252
```

The runner replays the exact k250 command, including k218/k213/k220, and the
separate exact k246 command, including k244/k242 and their predecessors. Each
predecessor command has a twenty-minute bound; existing resource/metadata reader
bounds remain unchanged. A failed command retains its complete launcher record
and refuses. Replay compares named outcomes and identities, not only totals.

For independent evidence, replace `--verify` and its argument with a new output
directory outside this source directory. Existing output refuses. The actual
prepared payloads and composition receipts remain at their exact scratch paths.
Retained JSON cannot replace a missing payload or recreate it under an old anchor.
`result.json` is the external output manifest and excludes itself; keep it as a
trusted anchor separately from the files it binds. Inputs must remain quiescent.
This is integrity checking, not authentication against replacement of every anchor.

## Direct interface

`createComposition(specPath, newScratchDirectory)` returns
`{path, sha256, publishedAtMs}`. `verifyComposition(anchor, originalStartupMs)`
checks completion strictly before the original consuming start. The spec is:

```json
{
  "version": 1,
  "resources": {
    "observers": {"anchor": {"path": "/absolute/observers/completed.json", "sha256": "64 lowercase hex digits", "publishedAtMs": 1}, "originalStartupMs": 2},
    "fixtures": {"anchor": {"path": "/absolute/fixtures/completed.json", "sha256": "64 lowercase hex digits", "publishedAtMs": 1}, "originalStartupMs": 2},
    "code": {"anchor": {"path": "/absolute/code/completed.json", "sha256": "64 lowercase hex digits", "publishedAtMs": 1}, "originalStartupMs": 2},
    "instrument": {"anchor": {"path": "/absolute/instrument/completed.json", "sha256": "64 lowercase hex digits", "publishedAtMs": 1}, "originalStartupMs": 2}
  }
}
```

Those schematic paths/digests/times are not runnable evidence. Use the unchanged
requests in `observers-k250/request.json`, `fixtures-k246/request.json`,
`code-k244/request.json` and `prepared-k242/retained-request.json`. The controls
compose exactly those four, then compose a new owned observer copy with the same
remaining three resources. The API also supports independently prepared resources
that pass their original verifiers; it does not assert that every spec names the
k250 scratch path. The outer trusted spec chooses the resource instances.

```sh
node docs/research/custom-permission-row-evidence/tools/prepared-composition/check.mjs create /tmp/resources.json /tmp/new-composition
node docs/research/custom-permission-row-evidence/tools/prepared-composition/check.mjs verify docs/research/custom-permission-row-evidence/tools/composed-k252/retained-request.json
```

CLIs emit structured refusals: 0 is bounded consistency, 1 refusal, 2 usage.
Exclusive creation preserves partial failure evidence. Verification invokes only
the existing read-only metadata, plist and signature inspection tools; no helper,
monitor, app or guest executes.

## What is bound

The k234 metadata freeze binds the exact spec, this whole source directory, all
four verifier directories, their shared preparation/signing helper directories,
metadata-reader build receipt and all four resource completion receipts, with
empty exclusions. Each resource verifier independently requires and consumes its
original input and prepared-output freezes. The combined check records each
identity, repeats all four verifiers, and requires identical identities. Native
inspection command receipts retain their original identities through those
resource checks; variable fresh command times are not compared as identities.

Composition output membership/bytes are externally bound. Receipt-scaffolding
metadata is outside this identity, as with the predecessor resource contracts;
the payload metadata stays bound by their existing freezes. Sequential checks
require quiescent inputs and cannot detect a change restored between reads.
The direct before/after input maps name this source's four files and the four
retained request files. Transitive resource subjects are checked by their freezes,
not represented as if the small direct hash map covered the entire environment.

Controls exercise the combined consumer with an old helper substitution, missing
monitor, added observer, executable-mode change, every missing resource request,
extra/substituted requests, late resource and composition completion, changed
external digest, added composition output and overwrite refusal. Only freshly
prepared observer bytes are mutated. Code/instrument/fixture payload mutation
controls remain in the separately replayed original consumers. The final original
and owned-observer compositions must both pass again after restoration.

## Original-condition crosswalk

| Inherited requirement | Evidence here / remaining work |
| --- | --- |
| Source/build/dependency/toolchain, copied rejected source, actual instrument, both receipts, six bootstrap files | Original chains replay unchanged; complete historical build closure remains. |
| Code/companion/fixtures/profile/helper/monitor | Four real prepared resources composed here; guest deployment metadata and runtime availability remain. |
| Guest Node/loader/rpaths/shared cache/system commands, opaque/dynamic inputs | Unresolved; host inspection executables are not guest resources. |
| Golden bytes, OS/build/architecture/display and boot cohort | Original golden replay remains in predecessor chain; selected boot-cohort reconciliation remains. |
| Exact two-size-field normalization and signing trust | Original instrument verifier consumes unchanged comparison; guest signing/trust remains. |
| Runtime-sys rules, generation and actual completed guest freezes | Remain required; fixture scripts and synthetic controls do not supply them. |
| Metadata, links/resolved targets, protocol/tools/common prelude, exclusions | Prepared-resource and composition roots bound here; complete environment and guest transformations remain. |
| Missing/changed/late/unenumerated full-consumer controls | Actual composed prepared-resource controls here; both full environment consumers still required. |
| Before/after digests, completed external anchors, immutable runnable receipts | Retained for this bounded composition; original intervals preserved independently. |
| Concrete missing subjects/capped setup, k193/k197 | No native infeasibility inferred. Full resource investigation remains; no allowance spent. |

No environment ancestor closes. k223 still owns startup-recipe wiring. A helper
semantic completion with `evidenceComplete:false` still lacks complete evidence;
this preparation check never promotes completion/exit status to native evidence.
The application remains live-state-only, with no crash recovery.

## Bounded review

One fresh read-only review inspected the composition, its controls and transitive
verifier/metadata imports and found no actionable defect under this bounded
contract. It ran the two schema/chronology tests but did not run the full resource
controls. The retained executable receipts supply that separate evidence. No
second reviewer was commissioned. Development compositions predate final source
bytes and cannot replace the retained composition.
