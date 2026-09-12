# Native image association

VS Code exposes a native accessibility relationship from an editor placeholder
to its detached webview. Following `AXLinkedUIElements` distinguishes two
previews of the same image resource in split groups, retains native window
ownership, and observes a changed target after the right image is closed and
reopened. This establishes the **placeholder → content** part of a possible
handoff. It does not bind a companion peer or public `TabGroup` to a placeholder,
perform native focus, or establish automatic keyboard delivery.

The current contract is in [the window-parts spec](../specs/vscode-window-parts.md).
The earlier [native focus controls](custom-image-native-target.md) remain the
evidence that a native focus request can restore trusted Space scrolling.
This session leaves the end-to-end rendezvous and lifecycle design with
`custom-image-peer-rendezvous-k49`. No implementation planning is earned yet.

## Native relationship and source

In the measured tree, the editor placeholder is under the
`workbench.parts.editor` main landmark. Its `AXLinkedUIElements` contains one
native reference to a container elsewhere in the same native window. That
container contains a preload web area, `active-frame`, the inner `Image Preview`
web area and an image resource. The detached content is not a descendant of the
editor landmark. The probe resolves references with `CFEqual`; it does not pick
the detached content by title, filename, rectangle or matching UUID text.

Apple documents [linked UI elements](https://developer.apple.com/documentation/applicationservices/kaxlinkeduielementsattribute)
as an accessibility relationship between interface elements. Code's pinned
[`WebviewEditor.claimWebview`](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/contrib/webviewPanel/browser/webviewEditor.ts#L163)
sets the placeholder's `aria-flowto` to the claimed webview container and installs
the reverse parent-flow relationship. This source is consistent with the native
link observed here. The generated placeholder ID prefix and image title used to
identify fixture nodes are Code implementation details, not a public group API.

```text
companion peer + public group + saved slot/name
                   │  rendezvous still unresolved
native window → editor placeholder
                   │  AXLinkedUIElements (observed native reference)
                   └→ detached container → inner image web area
```

The relationship narrows the remaining problem: bind the originating peer and
current saved public group to the correct native window and placeholder, then
follow the current link. A generic image title is not sufficient to find the
placeholder. Nor do the displayed native tab labels establish a stable group
identifier: after splitting, one label remains `focus.svg`, while the other
includes `Editor Group 2`. Native label text, tree order and geometry are
diagnostic observations here; none is adopted as a public-group identity.

## Measured controls

All GUI work ran in the owned TestAnyware clone `custom-peer-k47`, at 1920×1080,
on macOS 26.5 build 25F71. The retained [version command](custom-peer-evidence/guest-version-command.json),
[Code package](custom-peer-evidence/guest-package.json) and
[product](custom-peer-evidence/guest-product.json) identify Code 1.137.0 at commit
`645f29cc3176500b4b5762ba887cf2a7f0ffdf2c`. Both native windows belong to Code PID
709. The original workspace is `/tmp/k41-project`; the second is
`/tmp/k47-other-project`. Both contain the same image bytes at `focus.svg`.

The retained `k41` companion/observer fixture was reused. Electron accessibility
was explicitly enabled before the frozen observations, using the native
`AXManualAccessibility` surface described by [Electron](https://www.electronjs.org/docs/latest/tutorial/accessibility#macos).
The [new probe](custom-peer-evidence/ax-relations.swift) only reads accessibility
attributes. No CDP connection, native focus setter or production change was used
in these measurements. The inherited Code launch still includes its diagnostic
debugging-port argument; this is not an adopted deployment requirement.

| Sample | Native windows / nodes | Linked image containers | What the sample establishes |
|---|---:|---:|---|
| [Hidden](custom-peer-evidence/hidden.png) | 1 / 499 | 1 | Left image exposed; right image hidden behind `alpha.txt`. |
| [Overlay selection](custom-peer-evidence/right.png) | 1 / 489 | 2 | Actual overlay row `j` selects the right image; two distinct links serve the same resource path. |
| [Second-window modal](custom-peer-evidence/other-window.png) | 2 / 535 | 2, both background | The original right image has been replaced; the modal foreground window exposes no image association. |
| [Second-window image](custom-peer-evidence/other-native.png) | 2 / 749 | 3 | One image association belongs to the foreground window and two remain in the original background window. |

The raw native records are losslessly compressed:
[hidden](custom-peer-evidence/hidden-relations.json.gz),
[overlay selection](custom-peer-evidence/right-relations.json.gz),
[modal window](custom-peer-evidence/other-window-relations.json.gz), and
[second image window](custom-peer-evidence/other-native-relations.json.gz).
Each completed native command returned exit code zero without timeout. Each
record reports no traversal gap under the diagnostic's 5,000-node / 60-level
bounds. This does not establish completeness for other Code versions or layouts.

The [overlay screenshot](custom-peer-evidence/right-overlay.png) records the two
same-name rows before selection. The companion snapshots preserve their peer,
resource path, group and token values. These values correlate the experiment;
the probe never consumes them to resolve a native target. Before/after snapshots
match, and their timestamps bracket each native sample. They are separate reads,
not an atomic observation or an implemented revalidation protocol.

The original right target changes from
`4f3f7ee4-971c-469b-9b01-314a919db7ec` to
`cb835430-76e3-4573-af38-74bfd327808a`, while its placeholder remains the same.
The left target stays `8796ba99-fc31-4b01-9cb1-9729e833cee0` throughout.
The [confirmed close](custom-peer-evidence/closed-confirmed-tabs.json) removes
the right image; the [reopen](custom-peer-evidence/reopened-tabs.json) restores
an active `TabInputCustom` with `imagePreview.previewEditor`. Both events precede
the modal-window sample. The final two-window sample observes the replacement
again. These UUIDs describe this run; a future handoff must resolve the current
native reference rather than retain these strings.

The second window supplies a same-name image at a different resource path.
The original window supplies the exact duplicate-resource control. During the
modal sample, choosing any globally visible image would choose a background
window. The same-window checks in the verifier reject a relation moved across
that boundary. A missing association means this observation cannot supply a
target; it does not mean the provider or tab is unsupported.

## Exclusions and observation limits

- The initial `single` and `split` records are exploratory, before the final
  probe/inventory freeze. `split-image.png` caught macOS Show Desktop; use
  `split-visible.png` for that exploratory view. F11 conflicted with Show
  Desktop during setup and is not evidence of a focus action.
- The first close/reopen key attempt did nothing. The `recreated` files and
  unchanged `right-closed-tabs` / `right-recreated-tabs` records do **not** count
  as a replacement control. The later close-button action and confirmed API
  records supply that control.
- The `reopened` capture overlapped the launch of the second window. It is
  excluded from the verified matrix. The later completed window samples supply
  the replacement observations.
- `replacement-command.json` reports a native launcher timeout. The
  `replacement-confirmed` and `other-visible` capture scripts stop at a parts
  launcher timeout. None counts as a completed capture. The subsequent
  `other-native-command.json` completes and supplies the fourth native sample.
- The `right-after` parts launcher times out after writing its uniquely named
  response. That response is retained as a data observation, not launcher
  completion. Likewise, `other-visible-late-parts.json` contains the matching
  `other-visible-before` response and brackets the later `other-native` sample
  with `other-native-after-parts.json`. That pair spans about 79 seconds, so it
  supplies weak temporal correlation only; it is not readiness or continuity
  proof. The exact spans are in the verification output.
- The final inventory launcher also times out. Its uniquely named destination,
  later timestamp, full path set and equal per-path hashes establish the
  retained inventory result. They do not establish launcher settlement.
- TestAnyware semantic button presses returned HTTP 400 during setup; fresh
  guest screenshots and VNC input were used. The action ledger retains those
  errors. No tooling repair or host GUI interaction was attempted.

The probe picks the first Code application process as a diagnostic input. That
is **not** an owning-peer/process resolver. `AXWindow`, tree ancestry, reference
PID and application focused-window readings validate the observed native
relationships. They do not establish a durable peer/window join, a public-group
join, permission under focus loss, cancellation, or command settlement. The
existing companion observer writes one shared tab-record path, so only the
confirmed close/reopen records from before the second window are used for that
control. Per-window peer responses supply the later companion observations.

This session performs no trusted Space delivery trial and no zoom/scroll
acceptance trial. The screenshots use whole-image zoom. Fresh terminal markers
establish setup focus, and the retained terminal byte stream remains unchanged
after the right-image sample; absence of later bytes is not image key delivery.
Automatic repeated hidden/recreated delivery, unchanged zoom, saved-selector
revalidation and the one-owner pending-command lifecycle remain required by the
current spec. The 100 ms API-progress window remains separate from a future
finite native observation budget. A fixed readiness delay is not specified.

## Preservation and verification

[Before](custom-peer-evidence/before-local.json) and
[after](custom-peer-evidence/after-local.json) local inventories name 77 inputs;
the guest [before](custom-peer-evidence/before-guest.json) and
[after](custom-peer-evidence/after-guest.json) inventories name 188 files.
Every path and hash matches. These cover the inherited evidence scripts,
companion sources and compiled adapter, fixture resources, configuration,
native probe source/binary, retained application archives, selected Code assets,
Modaliser executable and Scheme resources. The scope is the named files, not
every mutable file in either application/profile. The new native probe's local
and guest binary hashes also match. The original compiled companion adapter is
`3b2e5b62505a1146740e0045f33a03523e5bcc04fad76e92c4e96f0462867b1f`.

[The action ledger](custom-peer-evidence/actions.jsonl) records command arguments,
start/end times and launcher outcomes. The [capture script](custom-peer-evidence/capture.mjs)
rejects incomplete launchers, and the exclusions above identify the manually
retained response files. The [owned clone stop](custom-peer-evidence/clone-stop.json)
completed successfully. No user installation or runtime was changed.

Run from the repository root:

```sh
node docs/research/custom-peer-evidence/verify.mjs
```

The [verifier](custom-peer-evidence/verify.mjs) checks explicit relationship
references, per-window ownership, detached image descendants, duplicate and
replacement controls, peer snapshot/timestamp consistency, named input hashes
and clone stop. It also rejects eleven deliberate corruptions: absent or dangling
links, foreign PID, cross-window link, shared target or resolved content, changed peer snapshot,
coverage gap, missing case, timed-out native command and unchanged replacement.
The retained [result](custom-peer-evidence/verification.json) records the checked
associations and exact observation spans. These checks validate this evidence;
they are not a production target resolver or a general provider acceptance suite.

One fresh adversarial review found that distinct target nodes could resolve to
the same inner image: changing the right link from node 475 to the left
container's child 467 still reached left content node 471 and passed the old
verifier. This was reproduced and classified as actionable. The retained
corruption test failed before adding uniqueness of resolved content, and passes
with that check. The original raw observations are unchanged. This executable
control closes the finding without another review cycle.

Codebase graph discovery and coverage could not establish a project/generation:
the CLI refused a pre-coordination or unverified active generation. No other
session was stopped. Material source claims used bounded direct source reads;
no exhaustive graph or codebase-coverage claim is made.
