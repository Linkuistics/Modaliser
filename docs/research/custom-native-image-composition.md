# Automatic native image composition

The actual overlay now composes automatic source association, the prepared Swift
carrier and a native image focus call inside Modaliser. Six single-group trials
deliver trusted Space to the image, scroll it from 0 to 441 pixels, preserve 100%
zoom and leave terminal input unchanged. This is an experimental composition,
not an adoption or implementation-planning decision. The wider k140 contract
continues in `custom-native-image-acceptance-k142`.

## Mechanism and scope

The experiment combines the [automatic source](custom-native-automatic-carrier.md),
[prepared dispatch](custom-native-prepared-dispatch.md) and
[native image observation](custom-native-validation-control.md) seams. Current
shipping source files are restored after compilation; the shipping implementation
is unchanged. [Build inputs](custom-image-composition-evidence/final-build.json),
[companion inputs](custom-image-composition-evidence/companion-build.json) and the
[resource assembly](custom-image-composition-evidence/assembly.json) identify the
subject that ran.

The actual listing requests source association for its saved companion peer.
The source worker captures the native process/window, checks a connection-owned
status marker and validates the peer again before publishing readiness. A saved
image row then enters the Swift admission owner and the real companion activation
adapter. Navigation uses its saved group, slot and exact label. There is no
resource reopening or search by name in the candidate operation.

The companion's image hook publishes an invocation marker and stays pending
until carrier completion. Cancellable preparation exchanges the marker and public
layout over the original peer socket using the active key and saved token. Native
observation checks the captured source window, single group/tab-strip alignment,
selected slot/name, editor placeholder, its native linked content and the unique
Image Preview web area. A second peer validation and native resolution must
still identify the same image and window. See
[ImagePreparation.swift](custom-image-composition-evidence/ImagePreparation.swift),
[ImageObservation.swift](custom-image-composition-evidence/ImageObservation.swift)
and [peer.ts](custom-image-composition-evidence/peer.ts).

Preparation returns only the final native operation. The carrier claims dispatch
immediately before `AXFocused = true`; the closure performs no preparation or
helper launch. Navigation return, hook return, preparation return, native setter
return and peer retirement have separate records. The existing owner retains
work until actual return. This cohort exercises their normal completion, not the
full failure/lifetime matrix.

## Recorded effects

The owned `custom-image-integration-k140` clone ran macOS 26.5 (25F71), arm64,
with Code 1.137.0. Each trial first writes a unique marker and Down-arrow bytes
into the visible terminal. F6 then shows the actual overlay and `h` selects the
saved image row. Passive CDP observation records document identity, scroll and
trusted keyboard events; it never focuses, scrolls or injects input. The terminal
probe records real stdin. The fixture command observer runs only on explicit
control keys. [Environment](custom-image-composition-evidence/environment.json)
and [all guest actions](custom-image-composition-evidence/actions.jsonl) are retained.

| Candidate trial | Initial content | Preparation | Native reads | Space scroll |
| --- | --- | ---: | ---: | ---: |
| [hidden A](custom-image-composition-evidence/final-hidden-a.json) | Image hidden behind text | 293 ms | 5,554 | 0 → 441 px |
| [hidden B](custom-image-composition-evidence/final-hidden-b.json) | Image hidden behind text | 388 ms | 5,026 | 0 → 441 px |
| [selected A](custom-image-composition-evidence/final-selected-a.json) | Image already selected | 255 ms | 5,835 | 0 → 441 px |
| [selected B](custom-image-composition-evidence/final-selected-b.json) | Image already selected | 246 ms | 5,835 | 0 → 441 px |
| [recreated A](custom-image-composition-evidence/final-recreated-a.json) | Explicitly closed, reopened, then hidden | 400 ms | 7,241 | 0 → 441 px |
| [recreated C](custom-image-composition-evidence/final-recreated-c.json) | A second explicit recreation, then hidden | 411 ms | 7,910 | 0 → 441 px |

Every row has fresh trusted Space down/up events in the image document, unchanged
zoom and unchanged terminal bytes. The two hidden trials read native focus as
false before the setter. The recreated trials have new document identities;
the closed-state samples contain no image document. The native call itself
returned in approximately 0.052–0.127 ms. Admission through result return took
258–431 ms. These measurements do not establish a product deadline.

The separate [native group-focus control](custom-image-composition-evidence/native-group.json)
also scrolls 0 → 441 pixels, with an independently recorded command return and
no carrier/native invocation. It is a liveness comparison, not evidence that the
automatic operation ran. Original application and companion bytes are rebuilt
from unmodified current sources for the restored-original controls; their
[build](custom-image-composition-evidence/original-build.json) and
[executable comparison](custom-image-composition-evidence/original-binary-identity.json)
are separate from the candidate.

The [restored-original hidden trial](custom-image-composition-evidence/original-hidden-c.json)
selects the image but leaves trusted Space on the workbench body and scroll at
zero. The [restored-original selected trial](custom-image-composition-evidence/original-selected.json)
scrolls 0 → 441 pixels. Both preserve zoom and terminal bytes. This comparison
supports the combined path's hidden-content result; it does not claim every
image selection requires the setter or isolate each preparation step's effect.

## Limits and rejected measurements

The initial cold source tree repeatedly exposes only 13 elements and consumes
the inherited 12,000-read bound. A later explicit listing obtains the expanded
tree. No reliable first-listing availability is claimed. The image observations
themselves use 5,026–7,910 reads in the successful cohort. The carrier allows one
second at the ready stage while observation permits five seconds; the shorter
deadline can cancel a healthy slower scan. Neither limit is an earned product
bound, and neither is the separate 100 ms post-command API-progress window.

One recreation setup drag left the tabs in the wrong order. The harness selected
the actual first row, then rejected the run at its selector assertion before
Space. The explicit Move Editor Left shortcut corrected setup. Two premature
restored-original attempts ran during permission/relaunch setup and also stopped
before Space. Removing and re-adding the guest permission entries was necessary
after changing the ad hoc signed executable; Screen Recording's Quit & Reopen
left no running Modaliser process, so an explicit launch was required. The
[qualified failures](custom-image-composition-evidence/qualified-failures.json)
retain those facts. No launcher timeout is treated as worker completion.

The [single bounded review](custom-image-composition-evidence/review.md) found no
actionable violation of the stated identity, cancellation and native ownership
contract. It did not verify runtime keyboard behavior or complete pending-read
and subscription teardown. [Graph coverage](custom-image-composition-evidence/graph-coverage.json)
records the Tier 2 evidence; clean recorded coverage is not proof of completeness.

k142 still owns first-listing readiness and refusal feedback, parked-work cleanup
triggers, source/subscription teardown, actual permission loss and replacement,
the independent cancellation/lost-reply/held-work matrix, native departure before
transport expiry, wider group/window/layout/status cases and measured product
limits. Integrated Browser's passing page-reading result, notebook row selection,
the withdrawn notebook cell-focus remedy and the accepted Release Notes limitation
remain as recorded. k25 retains versioned installation. No custom-focus waiver,
crash recovery or production planning is introduced here.

## Reproduction and verification

Run from this repository with its pinned Swift dependencies and existing companion
TypeScript dependencies. The build/staging scripts intentionally refuse existing
staging directories; use a fresh task environment or new, consistently substituted
paths. No command below installs or launches a GUI on the host.

```sh
node docs/research/custom-image-composition-evidence/companion.mjs
node docs/research/custom-image-composition-evidence/build.mjs final
node docs/research/custom-image-composition-evidence/assemble.mjs
testanyware vm start --platform macos --id custom-image-integration-k140 --display 1920x1080 --json
node docs/research/custom-image-composition-evidence/drive.mjs file upload /tmp/k15-vscode.zip /tmp/k141-vscode.zip
node docs/research/custom-image-composition-evidence/drive.mjs file upload /tmp/k15-modaliser-final.zip /tmp/k141-modaliser.zip
node docs/research/custom-image-composition-evidence/setup.mjs
node docs/research/custom-image-composition-evidence/fixtures.mjs
```

The two shell application archives are external prerequisites identified by
[archive-inputs.json](custom-image-composition-evidence/archive-inputs.json).
Grant Modaliser Accessibility and Screen Recording in the guest, explicitly
confirm the app is running after relaunch, and reload Code. Open `focus.svg`,
then `alpha.txt`, with Quick Open. Set image zoom to 100% through its status item.
Create a visible terminal and run:

```sh
ELECTRON_RUN_AS_NODE=1 "/Applications/Visual Studio Code.app/Contents/MacOS/Code" /tmp/k141-terminal.mjs
```

The current Code executable supplies Node, fetch and WebSocket for the passive
observer. Run `identity.mjs final-before`, then `trial.mjs NAME hidden candidate`
twice and `trial.mjs NAME selected candidate` twice. Before each recreated trial,
run `recreate.mjs NAME` and require its closed/opened assertions to pass. Its GUI
coordinates and observed shortcut are specific to this 1920×1080 single-window
fixture; re-observe if the layout changes. Use unique sample names. Run
`trial.mjs native-group selected native` and `identity.mjs final-after`.

For the original control, run `original-build.mjs`, archive only its companion
`package.json`, `README.md` and `out/src` into `/tmp/k141-original-companion.tgz`,
then run `switch-original.mjs`. Complete guest permission and actual running-app
checks before a trial, reload Code and record `original-identity.mjs original-before`.
Use `trial.mjs NAME hidden original` and `trial.mjs NAME selected original`, then
record `original-after`. The original arm's old host journal file is ignored as
stale instrumentation; that executable contains no experiment library.

The candidate's 3,124 and original control's 3,148 guest file hashes each match
before/after their respective cohorts. The candidate's deployed executable
matches 22,495,632 compiled bytes before its trailing signature, with only the two
documented signature-length fields normalized. All remaining executable bytes
compare.

The runtime also loads the per-user Scheme copy. Its 91 installed Scheme/asset
files were inventoried after the original controls and all match the assembled
bundle. [That cache inventory](custom-image-composition-evidence/system-cache-after.txt)
is an after-only check; it was outside the two before/after inventories. k142's
final cohort must include that path from the outset. This limitation qualifies
runtime input coverage without changing the recorded keyboard effects.

The offline verifier checks the retained cohort, assembly and input identity,
and rejects mutations of trusted input, scrolling, zoom, selector, correlation
and completion evidence:

```sh
node docs/research/custom-image-composition-evidence/verify.mjs
```

The [offline checks](custom-image-composition-evidence/verification.json) pass,
including ten rejected evidence mutations. Twenty-two JavaScript syntax checks
and all local document links also pass. The
[stop record](custom-image-composition-evidence/vm-stop.json) confirms the owned
clone stopped after the original controls. No host application was installed or
restarted during this session.
