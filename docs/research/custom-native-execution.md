# Native execution for the custom-image handoff

Modaliser can perform the native accessibility read in the tested permission
context; a helper launched by the companion cannot. The same helper bytes,
targeting the same Code process, produce that result twice through each route.
The companion's first read also brings up a Code accessibility permission prompt.

The [current spec](../specs/vscode-window-parts.md) therefore places native
execution in Modaliser's authorized context while keeping selection ownership
in the companion. The request-owned exchange between them and automatic image
focus remain unproved. This study performs no focus action and does not complete
custom-editor acceptance.

## Question and controls

The [native focus control](custom-image-native-target.md),
[peer marker](custom-peer-native-window.md) and
[current group association](custom-image-group-association.md) were measured by
helpers launched through the guest agent. Their accessibility permission context
does not establish what an extension-host child can do. That distinction matters
before choosing a local helper as the activation adapter's new dependency.

The [read-only probe](custom-activation-evidence/native-trust.swift) calls
[AXIsProcessTrusted](https://developer.apple.com/documentation/applicationservices/1460720-axisprocesstrusted)
and reads the Code application's `AXRole` with
[AXUIElementCopyAttributeValue](https://developer.apple.com/documentation/applicationservices/1462085-axuielementcopyattributevalue).
It requires exactly one Code application in this owned fixture and records its
PID, the helper's PID and parent PID, the native error and returned role. It
neither activates accessibility in Code nor sets an attribute, focuses, clicks
or inspects an image target. A native read can still prompt for OS permission;
read-only does not mean free of that UI effect.

Three launch routes exercise the identical uploaded executable:

| Route | Invocation | Repeated result |
|---|---|---|
| Guest agent | Explicit TestAnyware guest command | Trusted; role read 0, `AXApplication` |
| Actual companion | Public diagnostic command launches the helper with Node `execFile` | Untrusted; role read -25211, no role |
| Actual Modaliser overlay | Selecting image row `h` invokes the helper through the existing notification runner's diagnostic wrapper | Trusted; role read 0, `AXApplication` |

The installed SDK names -25211 `kAXErrorAPIDisabled`. The
[process reading](custom-activation-evidence/processes-and-os.json) identifies
Code PID 780, its extension host 931 and Modaliser 936. Both Modaliser helper
records have parent 936; both companion records have parent 931. Modaliser and
Code were launched through Launch Services and have parent PID 1. The helper
under Modaliser is therefore not the agent-launched positive control relabelled.

The agent helpers' immediate parents (962 and 990) were not independently
identified. Their route is attributed by successful, VM-pinned command records
in the [action ledger](custom-activation-evidence/actions.jsonl), correlated with
the native timestamps. The verifier rejects a parent that contradicts that
route by naming Code, its extension host or Modaliser, but does not establish
the executable identity of an otherwise unknown parent.

The [first overlay](custom-activation-evidence/context-overlay-settled.png) and
[repeat](custom-activation-evidence/context-repeat-overlay.png) show the real
image row. Adjacent action brackets correlate each `h` press with its native
read record. The image is already selected at whole-image zoom. There is no
terminal-start, hidden-image, recreation, Space, scrolling or CDP trial here.

The [Code permission prompt](custom-activation-evidence/context-current2.png)
appears after its first native read and is denied in the guest. The
[final permissions](custom-activation-evidence/permissions-after.png) show
Modaliser and the agent enabled, with Code disabled. The second companion
invocation again returns untrusted and -25211. This is evidence about these
permissions, not a claim that Code can never be authorized.

## Design consequence

Use Modaliser's native permission context for the image observation/action and
keep the companion's existing activation operation as selector/lifecycle owner.
Two alternatives have different costs:

- A helper spawned directly by the companion would need a working permission
  context of its own. It does not inherit Modaliser's authorization in this
  fixture; adding a Code permission requirement changes the user's setup.
- An independent native broker could use an authorized context, but this study
  establishes neither its provenance nor its request ownership. It offers no
  demonstrated advantage over keeping native work with Modaliser.

This settles the execution locus, not a transport. The temporary overlay hook
runs **before** the original `focus-editor` notification. It has no knowledge
of navigation settlement or the selected native content and cannot become the
focus handoff by replacing the read with a setter. Likewise, helper stdout and
the diagnostic files carry no permission for a later native action.

The next design must earn an activation-owned transaction with the original
peer/group/slot/name carried through selection, current native association,
final revalidation and focus observation. Cancellation, disposal, supersession,
stale replies and native/API errors must stop further effects. Pending native
work stays owned until settlement; a finite observation budget does not release
it. Its actual-overlay keyboard proof is still required before implementation
planning. The existing 100 ms API-progress window is not that native budget.

No native interface, new wire method, status UI or generic native command
executor is adopted here. The existing ADR set remains unchanged: the result
constrains the still-unresolved handoff rather than committing a new protocol.
The browser controls, notebook-diff scope decision, loading measurements and
final versioned installation keep their existing owners.

## Reproduction and evidence limits

All GUI work used the owned clone `custom-activation-k53`, Code
[1.137.0](custom-activation-evidence/code-package.json) at
[645f29cc3176500b4b5762ba887cf2a7f0ffdf2c](custom-activation-evidence/code-product.json),
on [macOS 26.5 / 25F71](custom-activation-evidence/processes-and-os.json).
The retained k22 app archive and k41 fixture archive supply the original bytes.
The [generator](custom-activation-evidence/prepare.mjs) adds only the diagnostic
companion command/keybinding, guest settings and notification-runner wrapper.
Its [generated inputs](custom-activation-evidence/fixture/extension.js) and the
original entrypoint/manifest are retained beside one another. The editor
activation adapter and remaining companion files are unchanged.

Compile the probe with `swiftc`, upload it and run `chmod +x` after uploading;
the upload resets its executable mode. Install the generated inputs only inside
the owned clone, reload Code and relaunch Modaliser there. Grant Modaliser's
normal guest permissions, keep Code's accessibility grant disabled, open
`focus.svg`, invoke F12 for the companion control and F6 then `h` for the overlay
control. The [pinned driver](custom-activation-evidence/drive.mjs) and action
ledger retain all setup, uploads, actions and launcher outcomes. GUI settling pauses
are test setup, not a proposed activation delay.

Initial trust-only samples precede the final probe and are exploratory. An
unexecutable upload failed before measurement, the semantic button action
returned HTTP 400, and F11 invoked the guest's Show Desktop shortcut. A later
`cat` launcher timed out after printing a completed companion callback record;
the retained result is downloaded separately. None of those attempts supplies
an overlay or native-command-completion claim. The companion callback captures
its helper's exit outcome; the Modaliser wrapper records the native read result
but no helper exit status. No lifecycle property is inferred from either read.

The [before/after host inventories](custom-activation-evidence/before-host.json)
and [guest inventories](custom-activation-evidence/before-guest.json), with
adjacent `after-` files, agree per named path. They cover the probe, generator,
inventory, driver, original/variant companion, fixture inputs, guest configuration,
selected Code metadata and Modaliser executable. They are byte inventories,
not whole-profile, TCC-state or filesystem-metadata inventories.

Run `node docs/research/custom-activation-evidence/verify.mjs` from the repository
root. The verifier checks every retained final sample, the known process
identities, successful agent/F12/overlay launch records and the saved overlay
and companion callback brackets. Host/guest timestamp correlations allow one
second for clock differences and key dispatch; this is an evidence-matching
allowance, not a measured clock-skew bound or an activation deadline. It also
checks tested/generated/installed byte correspondence and unchanged companion
files. Fourteen mutation controls challenge missing or unsuccessful launch
records, a foreign VM, contradictory agent attribution, native-read failure,
trust substitution, foreign target/launcher, stale action brackets, byte drift
and a different helper. It digests its own source and retained evidence
before/after the run.
These checks verify the evidence; they are not tests of a shipping refusal path.

Only the owned clone was [stopped](custom-activation-evidence/clone-stop.json).
No production source, host installation or delivered version changed. Graph
startup failed with an incompatible active generation; no project, generation
or coverage was established. Source claims use bounded reads of the actual
activation adapter, companion wiring, notification runner and retained fixtures.
