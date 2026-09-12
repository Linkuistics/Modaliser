# Companion marker and native window

A status-bar item created by the actual companion supplies a peer-specific
native window marker on the tested Code 1.137.0. Two windows with identical
titles and an editor named `focus.svg` are distinguishable by their markers.
Hiding, showing and replacing the second peer's item changes the native marker
without changing the first peer's identifier.

This establishes a **peer → native window observation candidate**. It does not
bind a saved public group to an editor placeholder, perform image focus, or
establish a shipping rendezvous protocol. The [current spec](../specs/vscode-window-parts.md)
retains those obligations. `custom-image-group-handoff-k51` continues the design;
implementation planning is not yet earned.

## Mechanism and supported surface

The [guest-only marker module](custom-rendezvous-evidence/marker.cjs) runs inside
the actual companion's activation, after its socket address is allocated. It
creates a public `StatusBarItem` whose identifier contains that peer's socket
basename and a local serial. The item has an ordinary eye icon and the same
human-readable accessibility label in both windows; neither label nor title
selects the native match. The [variant generator](custom-rendezvous-evidence/prepare-variant.mjs)
adds the module call and three diagnostic keybindings, preserving the original
activation adapter. The item persists for this experiment; a transient item
owned by a pending activation has not been implemented.

The minimum API declares
[`createStatusBarItem(id, alignment, priority)`](https://github.com/microsoft/vscode/blob/1.136.0/src/vscode-dts/vscode.d.ts),
with an identifier unique within the extension. In both checked sources,
[`ExtHostStatusBarEntry.update`](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/api/common/extHostStatusBar.ts)
prefixes it with the extension identity, and
[`StatusbarPart.doCreateStatusItem`](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/browser/parts/statusbar/statusbarPart.ts)
assigns that value to the item's DOM identifier. The native readings expose
that exact value as `AXDOMIdentifier`. The
[source inventory](custom-rendezvous-evidence/source-identities.json) pins both
the installed revision and 1.136.0.

Public item creation is supported. The correspondence to a native identifier
is **source-verified framework behavior**, not a public VS Code guarantee of a
stable native integration API. Compatibility and native availability remain
conditions of this candidate. No workbench DOM access, provider manipulation,
debugger connection or title/geometry matching is used in the experiment.

The read-only [native inspector](custom-peer-evidence/ax-relations.swift) finds
the exact marker identifier, then resolves its `AXWindow` reference using native
reference equality. Native window ownership, the application's focused-window
reference and its frontmost PID remain distinct checks. The
[peer sampler](custom-rendezvous-evidence/peer-sample.mjs) reads each diagnostic
marker record and sends `parts` directly to that recorded peer, retaining the
request identity and reply. It never re-resolves the focus pointer.

Those per-peer files are diagnostic correspondence, not a proposed new
transport. A future handoff must obtain the marker from the addressed peer's
current activation and invalidate it on cancellation, supersession and disposal.
The marker's presence alone grants no permission for a later native effect.

## Observed controls

The owned TestAnyware clone `custom-rendezvous-k49` ran macOS 26.5 build 25F71
and Code 1.137.0 at `645f29cc3176500b4b5762ba887cf2a7f0ffdf2c`:
[OS](custom-rendezvous-evidence/guest-os-command.json),
[package](custom-rendezvous-evidence/code-package.json),
[product](custom-rendezvous-evidence/code-product.json). Both windows belong to
Code PID 782 and have the exact title
`[Extension Development Host] focus.svg — k41-project`. Their workspace paths
are different. The first editor is source text, the second an image preview;
their [fixture bytes match](custom-rendezvous-evidence/guest-image-hashes.json).
These are window-marker controls, not provider keyboard-acceptance trials.

| Sample | Native observation | Meaning |
|---|---|---|
| [single-ready](custom-rendezvous-evidence/single-ready.png) | One peer, one marker in the focused native window | Initial positive match. |
| [two-windows](custom-rendezvous-evidence/two-windows.png) | Only the background peer's marker is exposed | The foreground welcome dialog masks its status item despite that peer reporting it shown. No foreground candidate. |
| [two-visible](custom-rendezvous-evidence/two-visible.png) | Two distinct markers in two identically titled windows | The second peer matches the foreground window; the first remains a background observation. |
| [item-hidden](custom-rendezvous-evidence/item-hidden.png) | The second peer records `hide`; its marker disappears | The background marker cannot substitute. |
| [item-shown](custom-rendezvous-evidence/item-shown.png) | The same second-peer identifier reappears | Showing the same item restores the observation. |
| [item-renewed](custom-rendezvous-evidence/item-renewed.png) | Serial 2 replaces serial 1; the first peer's marker stays | The obsolete identifier no longer supplies a candidate. |

Each sample has adjacent `-before.json`, `-after.json`, `-command.json` and
`-relations.json.gz` files. Every native launcher in this table completes with
exit code zero and no timeout. Its native timestamp lies between the two direct
peer samples, whose marker and reply values agree. The probe reports no recorded
traversal gap in these samples. These sequential readings establish correlation;
they do not prove that focus or selection stayed unchanged throughout the gap.

## Limits and rejected shortcuts

- Window titles, editor names and a coincident foreground reading cannot supply
  this join: the measured titles and editor names are identical. Native marker
  identity supplies the missing discriminator in the observed windows.
- A nonce in a human-readable accessibility label would expose internal
  addressing in the UI. The tested identifier route avoids that cost, while
  depending on the framework's native identifier rendering. No persistent or
  transient status UI is adopted for production by this study.
- A hidden item or modal foreground tree supplies no target. User-hidden status
  bars/items, auxiliary editor windows, additional Code application processes,
  extension-host restart and other versions have not been tested. The inspector
  selects the first Code process as a diagnostic scope; it is not a general
  owning-process resolver. A duplicate native match must remain ambiguous.
- Marker replacement is not content replacement or peer restart. It proves
  removal of the old item identifier only. The public-group/slot/name join,
  group reorder, duplicate image resources, replacement content and current
  `AXLinkedUIElements` relationship still need the next design's controls.
- No native focus setter, Space probe, scrolling/zoom measurement or actual
  overlay handoff runs here. The [earlier image focus controls](custom-image-native-target.md)
  and [placeholder relationship](custom-image-native-association.md) remain
  separate evidence. Keep the original bounded activation seam, pending-command
  ownership and the separate 100 ms API-progress window; no native observation
  budget or fixed readiness delay is chosen here.

Initial accessibility activation during startup returns `-25204`. Its
[cold native reading](custom-rendezvous-evidence/exploratory-native.json.gz)
has 12 nodes and no marker, and that native launcher times out. Activating against
ready Code then returns zero:
[initial result](custom-rendezvous-evidence/accessibility-enabled.json),
[ready result](custom-rendezvous-evidence/accessibility-ready.json.gz).
The `single` attempt, the later `hidden` attempt with a timed-out native launcher,
and the final `focus-swapped` attempt with a timed-out peer sampler are excluded
from the table. Their failures remain in the action ledger. Written output is
not launcher settlement, and the cause of the intermittent launcher timeouts
is not established. The failed semantic button press returned HTTP 400; a fresh
guest screenshot and VNC click dismissed the welcome dialog. No host GUI ran.

## Verification and continuation

Run from the repository root:

```sh
node docs/research/custom-rendezvous-evidence/verify.mjs
```

The [verifier](custom-rendezvous-evidence/verify.mjs) checks each table row,
marker-to-peer identifiers, direct reply identity, timestamp brackets, native
window references, foreground/background distinctions and obsolete-marker
removal. Eleven scratch mutation controls challenge absent/duplicate markers,
foreign PID and window references, incomplete traversal, native and public focus,
wrong peer identities and changes across samples. Each mutation must fail its
named check or yield its specified refusal, and the restored sample must pass.
These are checks of retained evidence, not shipping rejection behavior.

The [before/after host inventories](custom-rendezvous-evidence/before-host.json)
and [guest inventories](custom-rendezvous-evidence/before-guest.json), with adjacent
`after-` files, agree per named path. They cover the measurement scripts, inherited
native probes, original and variant companion bytes, selected Code assets,
configuration and original fixture inputs. They are not whole-app/profile
inventories; the second fixture's bytes are recorded separately. The guest
companion files match their host inputs, with the intentional extension wiring
variant checked against its generated input. The editor activation adapter stays
unchanged. The [verification output](custom-rendezvous-evidence/verification.json)
records counts and sample spans.

The [pinned driver and ledger](custom-rendezvous-evidence/drive.mjs) reproduce the
fixture uploads, extension variant, native activation, keyboard controls and
captures; the adjacent `actions.jsonl` contains each launcher result. The retained
k22 apps and k41 fixture archives remain the setup inputs. Only the owned clone
was [stopped](custom-rendezvous-evidence/clone-stop.json). No production source,
wire method, delivered identity or host installation changes.

Graph discovery could not establish a project, generation or coverage because
the CLI refused an incompatible active generation. Source claims use bounded
reads of the companion activation and the named upstream status-bar functions.
No exhaustive codebase claim is made. The existing ADR set remains current:
this experiment has not adopted a production architecture.

One fresh-context adversarial review checked the raw records, peer brackets,
launcher results, variant provenance, verifier mutations and spec additions.
It found no material issue within this bounded observation contract.
