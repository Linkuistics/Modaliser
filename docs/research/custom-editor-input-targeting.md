# Custom image input targeting

`custom-editor-input-targeting-k44`, decomposed from
`custom-editor-ready-focus-k43`, 2026-09-12.

**In the observed hidden-image failures, Space reaches the workbench body while
the loaded image document remains unfocused.** The image has scroll room and
receives no trusted Space event. Already-selected overlay focus and later native
group focus deliver trusted Space to the image and move its viewport 441 pixels.
The failure persists after both tabs are recreated. This separates input
targeting from image loading in these trials; it does not identify the internal
VSCode focus branch or establish a production remedy.

The [current spec](../specs/vscode-window-parts.md) carries this distinction.
`custom-editor-native-handoff-k45` owns the remaining supported observation and
effective action through the overlay. No custom acceptance exception, fixed
readiness delay, production source change or host installation is introduced.
Integrated Browser's passing reading controls and notebook-diff's separate
out-of-scope cell-focus remedy remain unchanged.

## Subjects and method

All interaction used the explicitly pinned TestAnyware clone `custom-ready-k43`,
now [stopped](custom-ready-evidence/clone-stop.json). An earlier interrupted setup
had left three actions in the ledger, but no running clone. This run started a
fresh clone with that name; those earlier uploads/extraction are setup history,
not part of the measured run.

The [identities](custom-ready-evidence/identities.json) record Code 1.137.0,
commit `645f29cc3176500b4b5762ba887cf2a7f0ffdf2c`, and macOS 26.5 (25F71).
The k22 app archive and original k41 companion/observer fixture archive were
reused. Guest paths remain `/tmp/k41-project`, `/tmp/k41-profile` and
`/tmp/k41-extensions` inside this fresh VM. The original compiled activation
adapter has SHA-256
`3b2e5b62505a1146740e0045f33a03523e5bcc04fad76e92c4e96f0462867b1f`;
the image script has SHA-256
`a4148ee6aff9afb56f9face6a5171d9ac8b19632a15fcb34e7cbef7c4aa2d886`.
Both match the preceding [command-boundary subjects](custom-editor-command-boundary.md).
Development manifest versions remain Modaliser 4.0.0 and companion 1.3.0;
neither is a fresh delivery identity.

The fixture is the same 400 × 2400 SVG at 100% zoom. Image is slot 0 and alpha
is slot 1, in group 1. The public observer records `TabInputCustom` with
`imagePreview.previewEditor`, plus `TabInputText` as a classification control.
Its F7 and F9 wrappers record the exact terminal-focus and active-group-focus
command IDs and settlements. Guest skip-shell settings make those commands
effective from the terminal. F6 followed by `h` drives Modaliser's configured
editor row; the trial driver never sends a `focus-editor` socket notification or
calls the adapter directly. Some intermediate captures, including
`base-hidden-overlay.png`, precede popup presentation. Others, including
[base-repeat](custom-ready-evidence/base-repeat-overlay.png) and
[observed-recreated](custom-ready-evidence/observed-recreated-overlay.png), show
the editor popup with `focus.svg` bound to `h` and `alpha.txt` active. These,
the action ledger, configured route, unchanged companion bytes and resulting
selector transitions record the exercised input route.

Every matrix row starts with F7, a new uppercase trial label and Down. The real
terminal recorder receives that label and `ESC [ B`. Its bytes stay unchanged
across selection and Space. Each phase retains the public tab reading, a
uniquely labelled `parts` response, terminal bytes and screenshot. Peer, token,
group, slot and name remain stable within each trial. Terminal's remembered
active flag is not used as evidence of keyboard focus.

Code was launched with `--remote-debugging-port=9222`. The three `base` rows run
before any CDP attachment or page listener installation. Thus they retain
original executable bytes but are not a claim of an identical launch environment
to the preceding no-debug-port study.

The [runtime probe](custom-ready-evidence/runtime.mjs) attaches without opening
DevTools. It enables execution-context reporting and evaluates document readings
with `userGesture: false`; it does not focus, scroll, emit input, pause execution,
or change the provider on disk. In `listen` mode it installs passive capture
listeners in each current default document context. These record real key
events and keep at most 100 entries per document. Context identity, loaded
image dimensions, image-body classes, outer `active-frame`, and the workbench
page distinguish the relevant documents. This uses the documented
[CDP Runtime interface](https://chromedevtools.github.io/devtools-protocol/tot/Runtime/)
as a guest diagnostic, not as the proposed production interface.

The listeners record `isTrusted`. Successful inner-image input also appears at
the workbench iframe as **untrusted** forwarded events, so counting every event
as a native input destination would be wrong. The probe's field named
`defaultPreventedAfterDispatch` is a reading in a queued microtask; that name
does not establish observation after every later event listener. No conclusion
here depends on that field proving uncancelled default behavior. Actual image
scrolling supplies the positive default-key effect.

## Matrix

Offsets are measured only in the CDP rows. Screenshot links are before Space
and after rendering settles. None of the measured selection-to-key intervals
contains a body click or a separate manual focus action; native group focus is
the expressly named action in its own rows.

| Trial | Action and initial image state | Space result | Trusted Space destination |
| --- | --- | --- | --- |
| base-group | Visible image; native group focus | [Green](custom-ready-evidence/base-group-focused.png) → [BOTTOM](custom-ready-evidence/base-group-after.png) | Not instrumented |
| base-hidden | First hidden selection; overlay | [Green](custom-ready-evidence/base-hidden-focused.png) → [BOTTOM](custom-ready-evidence/base-hidden-after.png) | Not instrumented |
| base-repeat | Same image hidden again; overlay | [Green](custom-ready-evidence/base-repeat-focused.png) → [unchanged](custom-ready-evidence/base-repeat-after.png) | Not instrumented |
| observed-selected | Visible image after failure; overlay | [960](custom-ready-evidence/observed-selected-focused.png) → [1401](custom-ready-evidence/observed-selected-after.png) | Image BODY |
| observed-hidden | Same image hidden again; overlay | [960](custom-ready-evidence/observed-hidden-focused.png) → [960](custom-ready-evidence/observed-hidden-after.png) | Workbench BODY |
| observed-recreated | Both tabs closed/reopened, image then hidden; overlay | [960](custom-ready-evidence/observed-recreated-focused.png) → [960](custom-ready-evidence/observed-recreated-after.png) | Workbench BODY |
| observed-recreated-repeat | Recreated image hidden again; overlay | [519](custom-ready-evidence/observed-recreated-repeat-focused.png) → [519](custom-ready-evidence/observed-recreated-repeat-after.png) | Workbench BODY |
| observed-group | Visible image after that failure; native group focus | [519](custom-ready-evidence/observed-group-focused.png) → [960](custom-ready-evidence/observed-group-after.png) | Image BODY |

The recreation setup retains [image-closed](custom-ready-evidence/recreate-image-closed-tabs.json)
and [both-closed](custom-ready-evidence/recreate-both-closed-tabs.json) readings.
Both tabs were recreated, preserving strip order; this is not an isolated
image-only recreation experiment. The zoom picker restored 100% before hiding
the image. Native group focus and Shift-Space between trials reset position;
the later repeat starts at 519 because the preceding failed trial had not
scrolled. It still has ample scroll room, and the native control from that
position demonstrates the visible MIDDLE-to-green change. Recreation is not
credited as a repair.

An additional attachment control begins in `base-repeat`'s already failing
state. The [first runtime reading](custom-ready-evidence/attached-failed-before-runtime.json)
finds workbench BODY focus and a complete, unfocused image at y=960. Space after
attachment still reaches the workbench BODY and leaves the image unchanged:
[runtime](custom-ready-evidence/attached-failed-after-runtime.json),
[screenshot](custom-ready-evidence/attached-failed-after.png). No focus command
intervenes. Later observed rows begin with fresh terminal input after attachment.
Attachment did not restore focus in that control; the later observed rows also
retain the failing case. This does not prove that instrumentation has no timing
effects in every execution.

In all three observed hidden failures, the inner document is `complete`, its
body is `ready`, the image is loaded at 400 × 2400 and zoom 1, and its document
identity is unchanged around Space. Its viewport is 481 pixels high inside
2400 pixels of scrollable content. The workbench receives one trusted Space
keydown; the inner document receives none and retains its offset. In the two
observed focus controls, the inner document receives the trusted event and
scrolls 441 pixels; the workbench sees only the untrusted forwarded copy.

## Design consequence

Treat tab selection, content readiness, input destination and default scrolling
as separate observations. The existing 100 ms post-command window observes
public tab/group progress; it says nothing about inner-document readiness or
focus. Waiting for image loading alone cannot establish focus: these failures
have already loaded content when Space goes elsewhere. An arbitrary delay or
another immediate completion-focus command remains an unearned remedy.

The pinned [webview focus implementation](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/contrib/webview/browser/webviewElement.ts)
and [frame preload](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/contrib/webview/browser/pre/index.html)
contain asynchronous guarded focus and frame replacement. The observed
workbench BODY destination is compatible with a lost focus handoff, but no
specific guard execution or ordering is measured. The original first hidden
selection also passes, so hidden selection is not universally broken.

Keep the existing bounded activation operation and immutable originating
peer/group/slot/name through navigation and any later handoff. A supported
native target/readiness observation must be paired with an effective action,
with target revalidation immediately before later effects. Retain one pending
native command until settlement, the latest waiting request, and cancellation
after observed window focus loss, supersession, selector mismatch, failure or
disposal. A stale completion must not focus another target or restart cancelled
work. The eventual design must specify a finite observation bound and failure
outcome without converting that bound into a content-ready assertion.

Native/accessibility observation and focus, or the already permitted targeted
pointer action, remain candidates. No AX target/action was exercised here.
The image provider's active click changes zoom, so a click proposal must verify
its content effects. CDP's document fields identify this failure but do not
supply a supported shipping observation of another provider's private content.
Only after a supported action works through the actual overlay over repeated
hidden and recreated cases should a planning leaf decompose implementation and
acceptance. There is no production handoff to implement from this study alone.

## Verification and reproduction

Run `node docs/research/custom-ready-evidence/verify-evidence.mjs` for the
[metadata verification](custom-ready-evidence/verification.json). It checks the
eight rows individually, fresh terminal input, stable selectors, exact native
control IDs, context identity, image readiness, trusted BODY event targets,
unmodified Space keys and scroll offsets. The screenshots supply the visual comparisons; the verifier
does not derive their pixels' meaning. This is diagnostic verification, not a
production test-suite or minimum-version GUI pass.

The [mutation control](custom-ready-evidence/mutation-control.json) independently
rejects a stale sample label, an untrusted measured Space, a text-area target and
a Shift-Space event in scratch evidence. Each fails at its intended assertion;
restoring that file makes the same verifier pass again. The retained
measurements are untouched. Reproduce with
`node docs/research/custom-ready-evidence/mutation-control.mjs`.

The [before](custom-ready-evidence/before-local.json),
[intermediate](custom-ready-evidence/diagnosis-after-local.json) and
[after](custom-ready-evidence/after-local.json) local inventories agree per path
for 66 files, including the archives, production source/compiled payload and
measurement scripts. All 57 inherited local inputs match the preceding study.
The corresponding guest inventories agree for 157 files, including provider,
preload, workbench, observer, configuration, fixture, probes and Modaliser
executable/bundled Scheme. All 33 named companion files match local build
outputs. Mutable editor storage and the runtime Scheme mirror are excluded;
these are named-input inventories, not whole-app hashes.

Reproduction uses the [k22 setup](editor-overlay-acceptance.md#reproducing-the-guest),
the retained k41 payload, its [observer](custom-focus-evidence/observer.cjs) and
[skip-shell settings](custom-focus-evidence/settings.json), the
[pinned driver](custom-ready-evidence/drive.mjs), [trial driver](custom-ready-evidence/trial.mjs)
and [inventory driver](custom-ready-evidence/inventory.mjs).
The [action ledger](custom-ready-evidence/actions.jsonl) records setup failures,
all measured inputs and sample reads. Semantic actions returned HTTP 400 during
setup; observed guest coordinates were used for permissions and the zoom picker.

Some guest process launchers report timeout even though the sample file was
written. Each sample has a unique label and is separately downloaded and
validated. Timeout envelopes remain failures of the launcher, not successful
process runs. Neither the 700 ms test settling pauses nor the launcher bounds
measure activation latency or define a production readiness delay.

Graph project discovery and coverage startup both failed with the incompatible
active-generation diagnostic. No graph project, generation, or coverage was
established. Exact local source reads were used without stopping other sessions.
