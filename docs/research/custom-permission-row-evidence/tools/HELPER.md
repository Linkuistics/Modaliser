# Settings semantic helper

This is k204's offline helper slice of k192, repaired by k207 after k206 review. k205 consumes it in the complete
monitor/recorder/admission instrument. No guest has been allocated and background
row replacement is unproved. The native acceptance contract is unchanged.

## Reproduce

From the repository root, with Node and the macOS Swift SDK installed:

```sh
node docs/research/custom-permission-row-evidence/tools/check-helper.mjs /tmp/new-helper-receipts
node docs/research/custom-permission-row-evidence/tools/check-helper.mjs --verify /tmp/new-helper-receipts
node docs/research/custom-permission-row-evidence/tools/helper.mjs --help
```

The checker runs synthetic controller controls, checks the retained native pane
snapshot, compiles SettingsAX, and invokes only its non-GUI clock branch. It also checks native-prefix
classification and runs an installed-identity mutant retained as source and a
unified patch; the exact failing control must be `wrong installed identity`. It
records exact source and original helper/snapshot digests before and after,
compiler version, SDK path, command results and binary hash. It does not inventory
the SDK or Node installation; k205 owns the complete transitive freeze. Use a
fresh output directory for every run. Verify assumes the retained result root
is authentic; hashes establish integrity, not authenticity.

`history/PermissionStimulus.swift` is the unchanged pre-adaptation copy. Its
checkbox guards and stale-element behavior are visible there. The new controller
preserves 2 seconds/100 whole-tree snapshots for checkbox postconditions and 1,200 nodes/depth
24 for discovery. Stale descendants now reject a complete enumeration, since
skipping one cannot establish absence. Every snapshot journals its start, completion and duration. These are more
expensive than the historical single AXValue reads; k205 must qualify actual
helper/capture/identity and snapshot costs within the unchanged cadence and
15-second operation cap. No offline test establishes native timing. Expected
selection, sheet appearance/dismissal and new-row publication have bounded
read-only polling (at most 100 snapshots and the remaining semantic budget);
changed prompts, identity and incomplete trees fail immediately. Checkbox reads
also retain their separate two-second cap after declared prompt handling;
mutations never retry. Fifteen seconds bounds each semantic operation. A returned
native clock sample conservatively anchors the controller clock; native requests
carry the same absolute uptime deadline across subprocess launches. Deadline
expiry stops new work and does not cancel or complete an entered native call.

The transport uses only the native SDK (AppKit, ApplicationServices, Security,
CryptoKit, Foundation). JS imports are Node builtins, the local controller and native-receipt classifier.
Native API documentation links live beside the calls in SettingsAX.swift.
The guest launcher also requires `/usr/sbin/screencapture`; it records captures
before row removal and prompt handling. Capture failure is journaled and marks
the CLI result `evidenceComplete=false`, but does not interrupt a declared
mutation sequence. Exit zero means sequence completion, not evidence admission.
Even `evidenceComplete=true` only establishes successful capture commands; k205
must verify Screen Recording for the responsible process and inspect the PNG
content. No screenshot validity follows from exit status alone. All native stdout/stderr goes directly
to exclusive receipt files, including an unreturned call's completed prefix.

## Semantic contract

The guest-only `helper.mjs` accepts a mode, frozen configuration and new output
directory. Configuration binds Code and Settings PIDs, compiled native executable,
installed bundle path/identifier/designated requirement/SHA-256, and:

- `rowRole`: the observed enclosing selectable AXRow or AXColumn.
- `parentRoles`: observed immediate parent roles for pane buttons; the retained
  binding is `["AXGroup", "AXScrollArea"]`. The supplied roles are honored.
- `confirmation`: boolean declaring Remove confirmation.
- `later`: boolean declaring the advisory following a checkbox press. It applies
  to off/on and add only when add must enable the new row; an already-on new row
  has no enabling press or Later action. Remove rejects `later=true` before work.
  These are fixed branch semantics; a differently placed advisory fails.
- `pickerTitle`, `confirmationTitle`, `laterTitle`: exact exposed sheet titles,
  required when the corresponding sheet is used.

These are operation-specific inputs. Synthetic titles in the controls are
invented fixture values, never bindings inferred for macOS. k205 must carry the
actual observed role/label/identifier/parent tree into preflight and check
measurement against that operation's frozen branch. A checkbox advisory does
not authorize an unrelated row-cycle prompt.

Row identity requires an enclosing selectable element exposing
`file:///Applications/Modaliser.app`, containing the unique `Modaliser_Toggle`.
The installed bundle must separately match all identity fields. The picker must
expose selectable Applications and exact app URL elements; selection is only
AXSelected when explicitly settable, with readback. Selection does not require
AXEnabled: all 37 retained AXRows report false. Enabled remains mandatory for
press targets. Picker identity considers AXRow/AXColumn elements, allowing a
nonselectable child to repeat the URL without creating a second candidate.
Boolean checkbox AXValue is normalized to 0/1; other unknown values fail. Press is only an advertised
AXPress on an enabled control. No identifier is fabricated for Add/Remove.

The retained history journal line 384 establishes Add/Remove AXButtons with
AXPress under AXGroup/AXScrollArea, with Remove disabled and all 37 rows reporting enabled=false. It does **not** establish
row URL, AXSelected exposure, picker URL/selection or background focus retention.
A guest without those required observations must refuse; the helper has no
name-only, coordinate, key, pointer or activation fallback. Its synthetic passing
cycle demonstrates executable behavior for supported exposure, not that Settings
actually exposes it. The first feasibility slot may therefore fail this exposure
contract; it must not be used to develop a fallback.

Removal rediscovers and validates the enabled checkbox, captures the screen,
selects its row, invokes Remove once and the declared confirmation once, then
requires complete absence. Addition first checks absence, invokes Add once,
selects Applications and the exact bundle, checks selection before Open, then
rediscovers and enables the new row if necessary. All saved AX references die
with their native request. Native mutation additionally rechecks target fields,
parents, installed identity, selected row before Remove and selected URL before
Open. A race after the last native check remains observable only at postcondition;
these separate AX calls cannot make Settings atomic.

## Handoff limits

k205 owns independent continuous lifecycle/window evidence, full process start
identities, phase admission, reservation/re-entry, frozen semantic comparison,
snapshot compression/digests, start/end schedules and strict/causal witness
qualification. Before/after PID checks here cannot replace that monitor. The CLI
is an internal helper, not a measurement admission entrypoint. Its new output
folder prevents overwriting a receipt; it is not the fixed-slot reservation gate.
The consumer must refuse invoking mutations again under a new output name.

An unreturned AX call remains occupied even if the launcher is interrupted;
archived prefixes and native return records must be distinguished. Each returned
mutation subprocess is classified in the journal and result as refused before
entry, entered without return, returned error, returned success, or returned
success followed by process failure; malformed prefixes remain indeterminate.
An AX error, including cannotComplete, does not prove that no effect occurred.
The native-entry marker follows exposure validation and precedes the actual AX
call. If the helper itself never returns, only its direct native prefix exists;
k205 must classify it without fabricating a completed helper result. File paths in
receipts are references for the consuming immutable recorder, not a claim that
all runtime inputs have already been frozen. No native qualification follows
from these controls or this build. The following k206 obligations remain with k205 before native admission:

- Extract the pure native stale-target, complete parent-chain, selected-row
  Remove, reappearance Add and picker Open guards and execute shared positive
  and rejecting fixtures against them. The controller checks an observed parent
  prefix; Swift rechecks the full captured chain. Compiling Swift and testing
  the JS controller do not cover those native guards.
- Record responsible-process AX trust and capture permission. Every discovered
  element currently must return action names successfully and selection
  settability successfully or unsupported; retained tree snapshots contain no
  per-attribute error codes and cannot prove those assumptions.
- Freeze the exact built binary, compiler, SDK and transitive inputs. The build
  uses the local compiler defaults, without an explicit target/SDK flag; binary
  reproducibility across builds is unproved. `--verify` checks retained hashes,
  not a reproducible rebuild.

The reviewed helper remains an offline prerequisite; the original nine k192 obligations remain in its node brief.
