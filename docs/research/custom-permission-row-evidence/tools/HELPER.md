# Settings semantic helper

This is k204's offline helper slice of k192. k205 consumes it in the complete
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
snapshot, compiles SettingsAX, and invokes only its non-GUI clock branch. It
records exact source and original helper/snapshot digests before and after,
compiler version, SDK path, command results and binary hash. It does not inventory
the SDK or Node installation; k205 owns the complete transitive freeze. Use a
fresh output directory for every run. Verify assumes the retained result root
is authentic; hashes establish integrity, not authenticity.

`history/PermissionStimulus.swift` is the unchanged pre-adaptation copy. Its
checkbox guards and stale-element behavior are visible there. The new controller
preserves 2 seconds/100 reads for checkbox postconditions and 1,200 nodes/depth
24 for discovery. Stale descendants now reject a complete enumeration, since
skipping one cannot establish absence. Read-only postcondition polling is bounded;
mutations never retry. Fifteen seconds bounds each semantic operation. A returned
native clock sample conservatively anchors the controller clock; native requests
carry the same absolute uptime deadline across subprocess launches. Deadline
expiry stops new work and does not cancel or complete an entered native call.

The transport uses only the native SDK (AppKit, ApplicationServices, Security,
CryptoKit, Foundation). JS imports are Node builtins and the local controller.
Native API documentation links live beside the calls in SettingsAX.swift.
The guest launcher also requires `/usr/sbin/screencapture`; it records captures
before row removal and prompt handling. All native stdout/stderr goes directly
to exclusive receipt files, including an unreturned call's completed prefix.

## Semantic contract

The guest-only `helper.mjs` accepts a mode, frozen configuration and new output
directory. Configuration binds Code and Settings PIDs, compiled native executable,
installed bundle path/identifier/designated requirement/SHA-256, and:

- `rowRole`: the observed enclosing selectable AXRow or AXColumn.
- `parentRoles`: exactly `["AXGroup", "AXScrollArea"]` for the pane buttons.
- `confirmation`, `later`: booleans declaring the operation's prompt branch.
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
AXSelected when explicitly settable, with readback. Press is only an advertised
AXPress on an enabled control. No identifier is fabricated for Add/Remove.

The retained history journal line 384 establishes Add/Remove AXButtons with
AXPress under AXGroup/AXScrollArea, with Remove disabled. It does **not** establish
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
archived prefixes and native return records must be distinguished. File paths in
receipts are references for the consuming immutable recorder, not a claim that
all runtime inputs have already been frozen. No native qualification follows
from these controls or this build. Review this helper before integrating it into
the finite protocol; the original nine k192 obligations remain in its node brief.
