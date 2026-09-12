# Public groups and native image content

The current public editor layout can be matched to native grid structure in the
tested main window. Duplicate image resources retain their separate native
content when their public groups move, including a nested three-group layout.
An auxiliary-window control refuses the match: its peer's marker remains in the
background main window, and its public group columns span more than the active
layout describes.

This is a conditional **public group → native grid leaf → current content**
observation. It does not establish an activation-owned marker, automatic overlay
focus, a native observation deadline or a shipping transport. Those remain in
`custom-image-activation-handoff-k53` and the
[current spec](../specs/vscode-window-parts.md). The
[earlier native action](custom-image-native-target.md) remains a separate control.

## Source contract and native interpretation

VS Code documents [`vscode.getEditorLayout`](https://code.visualstudio.com/api/references/commands)
as a public command returning the editor layout. The checked
[`editorGroupToColumn`](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/services/editor/common/editorGroupColumn.ts)
derives columns from grid appearance, while
[`EditorPart.getGroups` and `getLayout`](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/browser/parts/editor/editorPart.ts)
walk and serialize the current grid. Public array order is not the join: the
observed array retains creation order after a move. A public group reference
stays the identity, with its current column locating a leaf in a contemporaneous
layout. The [source inventory](custom-group-evidence/source-identities.json)
pins these functions at the tested revision and manifest minimum 1.136.0.

The [actual-companion diagnostic](custom-group-evidence/marker.cjs) assigns local
serials to public group object references and captures groups before and after
the layout command. It carries the peer-specific status marker established by
the [window study](custom-peer-native-window.md). Its read-only sample trigger
uses a request file and per-peer responses, each echoing the fresh sample ID.
This exchange coordinates measurements only; it grants no permission for native
effects and is not proposed as the production protocol.

The unchanged [native inspector](custom-peer-evidence/ax-relations.swift) exposes
the editor landmark and the grid's `AXDOMClassList` values: `monaco-grid-view`,
`monaco-split-view2`, `split-view-container` and `split-view-view`. The
[evidence interpreter](custom-group-evidence/association.mjs) recursively compares
branch orientation, child order and sizes against the public layout, then maps
fresh contiguous columns to its leaves. It requires native tab count, selected
slot and exact rendered name agreement. It reads names inside each tab's label
container, avoiding the accessibility description's group suffix.

The selected image's current placeholder supplies `AXLinkedUIElements`, followed
by native reference identity into its detached image content. This uses the
[established relationship](custom-image-native-association.md). Placeholder and
container identifiers are retained to compare the experiment's samples; they
are not saved identities for a later focus action. Native image titles identify
the known built-in provider only after the structural/window/link checks.

The native class exposure and tree shape are framework compatibility conditions,
not a public VS Code guarantee of a stable native integration API. The interpreter
refuses recorded traversal gaps, failed attribute enumeration, failures in the
attributes it consults, ambiguous candidates and mismatched layout/tab evidence.
These checks cover the retained diagnostic schema; they do not establish
exhaustive native observability. No claim is made for other versions, tab-strip
modes, collapsed layouts, empty groups or more than eight groups.

## Completed observations

All GUI work used the owned TestAnyware clone `custom-group-k51`, with Code
1.137.0 at `645f29cc3176500b4b5762ba887cf2a7f0ffdf2c` on macOS 26.5 build
25F71. The [package](custom-group-evidence/code-package.json),
[product](custom-group-evidence/code-product.json) and
[OS reading](custom-group-evidence/guest-os-command.json) retain the identities.

| Sample | Public/native result |
|---|---|
| [Duplicate groups](custom-group-evidence/duplicate-groups.png) | Two groups display the same image URI. Group 1 contains same-name source-text and image tabs; image slot 1 is selected. Group 2 selects image slot 0. Distinct links resolve distinct content. |
| [Moved groups](custom-group-evidence/moved-groups.png) | Public reference 2 moves to column 1 and reference 1 to column 2. Each retains its own placeholder and linked container. The public array still lists reference 1 first. |
| [Nested groups](custom-group-evidence/nested-complete.png) | A vertical split inside the left side creates reference 3 at column 2. Reference 1 moves to column 3, retaining its content; all three image resources are identical. |
| [Hidden image](custom-group-evidence/hidden-image.png) | Reference 3 selects `alpha.txt` at slot 1. Its hidden image supplies no native placeholder; the two other groups' visible images remain separate targets. |
| [Auxiliary window](custom-group-evidence/auxiliary-complete.png) | Moving that text editor to a new native window creates public reference/column 4. The active layout has one leaf. The sole marker remains in the background main window, so the interpreter refuses the focused-window check. |

Each completed sample has adjacent public `-before.json` / `-after.json`,
successful launcher records and a compressed `-native.json.gz` reading. The
public readings agree across the native sample. Native traversal reports no
recorded gap within its 5,000-node / 60-level diagnostic bounds. These are
sequential observations, not an atomic join or proof of continuous unchanged
state. Retry-extended brackets reach about 21.5 seconds in the positive matrix;
they establish no activation latency, readiness deadline or 100 ms API timing.

The auxiliary result agrees with the checked
[`EditorParts`](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/browser/parts/editor/editorParts.ts):
group columns flatten editor parts, but `getLayout` returns the active part.
The actual refusal is the marker-window mismatch. The four-public/one-layout
mismatch is a separate observed condition, with its own corruption check in the
interpreter. No offset-based auxiliary resolver is adopted.

## Limits, preservation and verification

The early `single` sample predates the final trigger and input freeze. Failed
`split`, `reordered` and `split-ready` attempts include a stale keyboard-trigger
reading or an uncompleted reload; they are not evidence of group movement.
The `split-frozen`, `split-pair`, `nested-groups` and `auxiliary-window` attempts
also fail the launch-completion requirement. The
[action ledger](custom-group-evidence/actions.jsonl) preserves every attempt.
Some launchers time out after writing output, including a native reading; their
cause is undetermined. The final [capture script](custom-group-evidence/capture.mjs)
allows four attempts per read and credits only a zero exit without timeout.
These diagnostic retries are not an activation or readiness design.

The [host](custom-group-evidence/before-host.json) and
[guest](custom-group-evidence/before-guest.json) inventories, with adjacent
`after-` files, compare each named input: capture/trigger scripts, native probe,
original and variant companion bytes, selected Code assets, source pins and
fixture configuration/resources. They are not whole-app/profile inventories.
The initial guest inventory launcher timed out; its output is retained as an
inventory result only. The final inventory launcher completed. The activation
adapter matches the original compiled input; only diagnostic extension wiring
and manifest commands differ. No production source or host installation changes.

Run `node docs/research/custom-group-evidence/verify.mjs` from the repository root.
The [verifier](custom-group-evidence/verify.mjs) checks per-sample correlation,
group-reference continuity across reorder/nesting, distinct resolved content,
hidden-image absence, the auxiliary refusal and named input hashes. Corruptions
challenge peer/marker/focus identity, stale samples, coverage, layout structure,
selected slots, rendered names and linked content. Deliberately misleading native
group descriptions must leave the result unchanged. The verifier digests its
own scripts and retained evidence before/after its run. Five retained cases and
22 rejection mutations pass, alongside the native-label independence control.

An adversarial review exposed an interpreter gap: a failed attribute enumeration
inside linked content could hide a second image candidate, and failed attribute
values could still participate in matching. The retained corruption controls
reproduce those unsafe acceptances before correction. Candidate discovery now
requires successful enumeration and checks every present attribute it reads.
This correction interprets the unchanged native samples; it adds no GUI or
automatic focus result.

No Space probe, scrolling/zoom acceptance or automatic overlay focus runs in this
study. Images use whole-image zoom. A source-tab click and a right-tab click are
fixture setup, not focus delivery. Hidden status-bar/item behavior remains the
earlier window study's evidence; this study adds the auxiliary control. No CDP
observer or native focus setter was invoked. Only the owned clone was
[stopped](custom-group-evidence/clone-stop.json).

Graph startup failed because an incompatible generation was active; no project,
generation or coverage was established, and no other session was stopped.
Source claims use the named bounded reads. No production architecture was adopted,
so the ADR set remains unchanged.
