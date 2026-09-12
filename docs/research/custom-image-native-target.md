# Native image focus target

`custom-image-native-target-k46`, decomposed from
`custom-editor-native-handoff-k45`, 2026-09-12.

**Setting the image web area's native `AXFocused` attribute restored trusted
Space delivery in two observed focus failures, including recreated content.**
Each subsequent Space scrolled 441 pixels; the native action itself preserved
scroll position and 100% zoom. This is an effective separately invoked native
control, not an automatic overlay remedy. The companion's originating peer and
saved group selector have not been joined to this native target.

The [current spec](../specs/vscode-window-parts.md) records that earned boundary.
`custom-image-peer-handoff-k47` owns the supported binding, bounded completion
and actual-overlay delivery still needed before implementation planning. No
production source, wire protocol, companion identity or host installation
changed. Custom-editor acceptance remains open.

## Native observation and action

[Electron documents native accessibility activation](https://www.electronjs.org/docs/latest/tutorial/accessibility#macos)
through `AXManualAccessibility`. The retained
[inspector](provider-remedy-evidence/ax-probe.swift) activated it in the owned VM.
The [initial result](custom-native-evidence/ax-initial.json) returned success;
the [subsequent tree, retained as gzip](custom-native-evidence/ax-ready.json.gz)
exposed the image.
Activation alone did not repair the next hidden-image overlay selection.

The [target extract](custom-native-evidence/ax-targets.json) shows:

- A settable `AXWebArea` titled `Image Preview`, with a descendant `AXImage`
  describing the fixture resource. The image itself is not focus-settable.
- A surrounding webview overlay, a preload web area and an `active-frame`
  ancestor. The content web area is the target of the measured action.
- The editor tab group and the webview under different branches of the native
  window tree. The image's generic title is not a group identifier.

[Apple documents `AXFocused`](https://developer.apple.com/documentation/applicationservices/kaxfocusedattribute)
as both a keyboard-focus observation and a way to request focus. The
[guest-only action probe](custom-native-evidence/ax-focus.swift) sets it using
[the native attribute setter](https://developer.apple.com/documentation/applicationservices/1460434-axuielementsetattributevalue).
It requires the known foreground Code PID, an exact focused-window title, one
matching image web area within its depth-45 traversal and one matching fixture
image. It rechecks the native
owner before acting and never activates another app, clicks, scrolls or changes
the provider. These are single-window fixture restrictions, not a general
peer/window/group binding.

In both restoration controls, the setter returned 0 while the immediate
`AXFocused` read remained false. A later reading found focus and the next trusted
Space reached the image. The recreated repeat also has a
[fresh native focus reading before Space](custom-native-evidence/recreated-self-repeat-ax-read.json).
Success from the setter, target existence and a settable flag therefore do not
establish completion by themselves. No readiness timeout, polling scheme or
notification subscription is validated by these controls.

## Controls

Every row starts with F7, a new uppercase label and Down reaching the terminal
stdin recorder. Except for the native group-focus baseline, F6 then `h` selects
the real overlay image row; the driver does
not send a `focus-editor` notification itself. The native action, where listed,
is invoked separately after an additional selected-state sample. That separation
distinguishes an already working overlay selection from actual restoration.

The image remains group 1, slot 0, `focus.svg`, input `TabInputCustom`, viewType
`imagePreview.previewEditor`; `alpha.txt` is the slot-1 text control. Each trial
retains the peer/token selectors and before/selected/focused/after snapshots as
applicable. Terminal bytes remain unchanged after the fresh starting control.

| Trial | Image before selection | Separate native action | Image focused before that action | Space result |
| --- | --- | --- | --- | --- |
| base-group | Visible | Exact native group-focus command | Not instrumented | [MIDDLE](custom-native-evidence/base-group-focused.png) → [BOTTOM](custom-native-evidence/base-group-after.png) |
| base-hidden | Hidden | None | Not instrumented | [Green](custom-native-evidence/base-hidden-focused.png) → [BOTTOM](custom-native-evidence/base-hidden-after.png) |
| ax-hidden | Hidden, accessibility enabled | None | No | 1429 → 1429; trusted Space at workbench BODY |
| ax-control-self | Visible | Set image `AXFocused` | Yes | 1429 → 1870 |
| hidden-self | Hidden | Set image `AXFocused` | **No** | [988](custom-native-evidence/hidden-self-focused.png) → [1429](custom-native-evidence/hidden-self-after.png) |
| hidden-self-repeat | Hidden again | Set image `AXFocused` | Yes | 988 → 1429 |
| hidden-application | Hidden again | Set application's focused UI element | Yes | 988 → 1429; launcher timeout |
| recreated-self | Recreated, then hidden | Set image `AXFocused` | Yes | 960 → 1401 |
| recreated-self-repeat | Recreated image hidden again | Set image `AXFocused` | **No** | [960](custom-native-evidence/recreated-self-repeat-focused.png) → [1401](custom-native-evidence/recreated-self-repeat-after.png); launcher timeout |

All six instrumented native-action rows deliver trusted Space to the image
BODY, with only untrusted forwarded copies at the workbench iframe. Four were
already focused before the action: they show preserved behavior, not repairs.
The application-level setter was tested only on an already focused image; it
does not establish an alternative restoration mechanism.

Both tabs were [closed](custom-native-evidence/recreate-both-closed-tabs.json)
and reopened in the same order, restoring 100% through the zoom picker before
the recreated trials. The image's runtime document identity and native resource
version changed. This establishes recreated content, not image-only recreation
as a causal repair. Setup and resets are outside each measured selection/key
interval; no measured interval includes a body click. No pointer remedy is
selected, so these trials do not establish click-to-zoom safety.

The unchanged [passive runtime probe](custom-ready-evidence/runtime.mjs)
distinguishes trusted input, document focus, loaded 400×2400 image dimensions,
zoom and scrolling. CDP is diagnostic only. The two baseline rows run before
accessibility activation and before CDP attachment, although Code was launched
with a debugging port. The subsequent failing row shows that accessibility
activation plus diagnostic attachment did not eliminate the failure in that
execution. Neither native target discovery nor the probe proves a particular
internal VSCode focus branch.

Two native launchers timed out after eight seconds: `hidden-application` and
`recreated-self-repeat`. Both wrote fresh action records reporting setter result
0, with timestamps between their selected and focused samples; separate native
reads subsequently completed and input reached the image. Those observations
are retained, but **the launcher did not report process completion**. The
verification preserves that distinction. Test settling pauses and launcher
bounds are not proposed production readiness delays or latency measurements.

## Handoff consequence

The native action candidate is now concrete: observe the correctly bound image
web area, request its native focus, then observe focus on that same current
target. The outstanding design must establish the binding before growing a
general mechanism. This helper's known PID, window title, English provider
title and fixture basename do not connect a peer-local group identity to its
native content. Duplicate resources, split groups, another window, unsupported
native trees and target replacement are untested here.

Keep the bounded activation operation as the lifecycle owner. The next design
must carry the originating peer/window/group/slot/name across awaits, revalidate
before later effects, and specify cancellation from enqueue, supersession,
latest waiting selection, finite observation expiry, errors and disposal.
Pending native commands must retain ownership until settlement; neither native
focus flags nor observation expiry can release them. Keep the existing 100 ms
API-progress window separate from native target/focus observation.

Only automatic, repeated delivery through the actual overlay can earn the
implementation plan. Integrated Browser's passing reading controls and the
separate notebook-diff scope decision remain unchanged. Loading measurements
stay with k32 and fresh-version installation with k25. The design adds no ADR:
no production architecture or hard-to-reverse trade-off has been adopted.

## Reproduction and verification

All GUI and native actions used the owned TestAnyware clone `custom-native-k45`,
now [stopped](custom-native-evidence/clone-stop.json). Code is
[1.137.0](custom-native-evidence/code-package.json), commit
[`645f29cc3176500b4b5762ba887cf2a7f0ffdf2c`](custom-native-evidence/code-product.json),
on [macOS 26.5 (25F71)](custom-native-evidence/macos.json). The k22 apps archive,
k41 fixture archive, guest paths and original companion were reused. The
[k44 reproduction](custom-editor-input-targeting.md#verification-and-reproduction)
and [action ledger](custom-native-evidence/actions.jsonl) cover setup. Semantic
TestAnyware actions returned HTTP 400; observed coordinates were used for guest
permissions and the zoom picker. Initial key-syntax and desktop-shortcut setup
attempts are retained outside the matrix.

Compile `ax-focus.swift` with `swiftc`, upload its executable only to the owned
guest and restore execute permission. It is a diagnostic, with an explicit
guest guard rather than sandboxing. The [pinned driver](custom-native-evidence/drive.mjs),
[baseline driver](custom-native-evidence/trial.mjs),
[native-action driver](custom-native-evidence/ax-trial.mjs) and
[native-read variant](custom-native-evidence/ax-observed-trial.mjs) preserve the
three measured paths separately. No driver source was edited during its run.

The [before](custom-native-evidence/before-local.json) and
[after](custom-native-evidence/after-local.json) inventories agree per path for
68 local and 158 guest inputs; all 33 guest companion files match local outputs.
The original activation adapter hash remains
`3b2e5b62505a1146740e0045f33a03523e5bcc04fad76e92c4e96f0462867b1f`.
Additional local inventories bracket the native-action and native-read variants.
The native helper's guest inventories bracket the final recreated repeat and
match its locally frozen binary. Earlier native controls retain the upload
ledger and local binary identity, not an earlier guest-helper digest. These are
named-input inventories, not whole-app or mutable-profile hashes.

Run `node docs/research/custom-native-evidence/verify-evidence.mjs` for the
[nine-row metadata verification](custom-native-evidence/verification.json).
It checks the fixture selectors against the observer's group/slot/name, fresh
terminal controls, trusted BODY events, native action timestamps, required
native readings and their window/target, focus distinctions, content stability and recorded
launcher outcomes. Screenshots supply visual evidence; the verifier does not
interpret their pixels. The [scratch mutation controls](custom-native-evidence/mutation-control.json)
reject untrusted events, another key target, a false native focus reading,
stale action output, a wrong initial tab, misclassified restoration, an
unexpected timeout, changed zoom, wrong native action/read windows, a missing
required native reading and consistently wrong fixture selectors. All twelve
mutations fail for their named reason. Run the adjacent `mutation-control.mjs`
to reproduce them; retained evidence is untouched.

Graph startup and coverage calls failed with the incompatible active-generation
diagnostic. No graph project, generation or coverage was established. Bounded
source reads were used without stopping other sessions. Production suites were
not rerun for this diagnostic/specification increment; no shipping focus fix is
claimed.
