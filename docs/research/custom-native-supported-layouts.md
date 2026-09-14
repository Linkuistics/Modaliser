# Native image binding across supported layouts

The unshipped candidate now delivers keyboard input through the actual overlay
to duplicate images, a group moved after listing, a nested split, a second Code
window, and recreated content. Six delivery cases pass; four layout, replacement
and window controls finish without a native image focus claim. The earlier
single-group guard is no longer the candidate's binding rule.

This extends the [composed lifetime candidate](custom-native-cancellation-matrix.md)
with the [public/native grid correspondence](custom-image-group-association.md).
It closes supported-layout design leaf k149. Acquisition, permission and product
limits remain k150; complete final acceptance and adoption review remain k151.
The [current handoff spec](../specs/vscode-native-editor-transaction.md) is still
an unshipped design. No production source or host installation changed.

## Binding contract

The saved selector remains **peer, live public group reference, slot and exact
name**. The companion [payload](custom-supported-layouts-evidence/peer.ts) captures
all current group references, columns, active states and tab strips around each
`vscode.getEditorLayout` await. It rejects changed references or values after the
await, and compares the complete prepared payload again during validation.
Columns are observations of the current grid, never saved selector identity.
The public array's creation order is not native leaf order. This uses k52's
recorded source contract for the same pinned Code revision; the public command is
documented in [VS Code's command reference](https://code.visualstudio.com/api/references/commands).

The [native resolver](custom-supported-layouts-evidence/ImageObservation.swift)
requires the captured source window, exactly one invocation marker and one editor
landmark. Within that window it recursively matches native split orientation,
branch count, order and axis sizes to the public layout. Fresh contiguous columns
locate its leaves. Every group's native tab count, selected slot and exact label
must agree with its public strip. Neither accessibility group descriptions nor
resource/title matching locate a group.

Only the selected leaf's unique current webview placeholder may supply the
`AXLinkedUIElements` reference. That reference must name one detached container
in the same native window and one built-in Image Preview web area beneath it.
Placeholder, container and image must each report the captured owning window.
The Image Preview title checks provider type only after those relationships hold.

Attribute results are cached within one resolution pass, including explicit
unsupported/no-value results. The entire cache is discarded on success or error.
It is neither an atomic AX snapshot nor a cache across validation or selections.
[Preparation](custom-supported-layouts-evidence/ImagePreparation.swift) performs
fresh public validation, resolves the native path again, requires the same native
window/image references, and checks the focused window once more without the pass
cache. The existing carrier then claims one synchronous AXFocused operation with
no intervening await or queued hop. Cancellation and actual-return ownership stay
with k154's carrier and closed companion-hook admission.

Missing, ambiguous, mismatched or failed required attributes refuse preparation.
The two inherited transient absences—an unpublished invocation marker and a
not-yet-exposed linked image web area—and invalid AX elements discard the pass
and may be observed again within the experiment's guards. An incomplete pass
never supplies a focus target. Auxiliary parts have no inferred column offset:
the global public group set must match the observed native editor part.

## Actual-overlay results

All GUI work used the owned clone `custom-layouts-k149`, macOS 26.5 (25F71), Code
1.137.0 at `645f29cc3176500b4b5762ba887cf2a7f0ffdf2c`. The retained
[OS](custom-supported-layouts-evidence/guest-os-command.json),
[package](custom-supported-layouts-evidence/code-package.json) and
[product](custom-supported-layouts-evidence/code-product.json) identify the guest.
Both ordinary Code windows opened the same `/tmp/k141-one/focus.svg` resource.

Each trial starts with its own newly received terminal marker and Down key. Real
F6 opens the Scheme editor overlay; its letter selects the saved row. Before
Space, passive CDP observations identify the image document by the native-linked
container's webview ID. After Space, the selected document alone must report one
new trusted, unmodified keydown, focus and positive scrolling. Every observed
image must retain zoom; other images must stay unfocused, receive no key and keep
their scroll position. Terminal bytes must remain unchanged after selection.

The final offline oracle also independently locates the expected group by the
captured visible frame rectangles in the sole focused workbench document. For
these recorded single, side-by-side and right-nested shapes, left/right and
top/bottom placement must put the native-linked container in the requested public
column. The workbench page and frame positions must remain the same through Space.
This check uses neither the resolver's native path nor a window title to order
frames. It is a fixture oracle for these shapes, not another general resolver.

| Final case | Selected group/slot | Observed images | Space scroll | Native reads | Preparation |
|---|---|---:|---:|---:|---:|
| [Hidden duplicate, left](custom-supported-layouts-evidence/final-duplicate-left.json) | reference 1, column 1, slot 0 | 3 | 441 px | 4,208 | 365.3 ms |
| [Selected duplicate, right](custom-supported-layouts-evidence/final-duplicate-right.json) | reference 2, column 2, slot 0 | 3 | 441 px | 3,546 | 364.0 ms |
| [Moved after listing](custom-supported-layouts-evidence/final-moved-listed.json) | reference 1 moves 1 → 2, slot 0 | 3 | 441 px | 4,156 | 250.3 ms |
| [Other Code window](custom-supported-layouts-evidence/final-window-two.json) | that peer's reference 1, column 1, slot 0 | 3 | 441 px | 4,027 | 260.8 ms |
| [Recreated image](custom-supported-layouts-evidence/final-recreated.json) | reference 1, column 1, new slot 1 | 3 | 441 px | 3,301 | 321.8 ms |
| [Nested bottom split](custom-supported-layouts-evidence/final-nested-bottom.json) | reference 3, column 3, slot 0 | 4 | 187 px | 4,012 | 349.8 ms |

All six begin the discriminating Space step at scroll zero and 100% zoom and
record exactly one native focus entry/return. The smaller nested viewport explains
its smaller page scroll. These are preparation spans in this cohort, not product
latency limits or first-selection readiness measurements.

The [moved-row frame](custom-supported-layouts-evidence/final-moved-listed-overlay.png)
shows the actual painted panel before an explicitly scheduled group move. The
driver retains that panel's row, waits for the fixture command's matching
completion, then presses its original `h`. Public references remain `[1, 2]`,
but their columns become `[2, 1]`; the native mapping selects column 2.
The [nested frame](custom-supported-layouts-evidence/final-nested-bottom-overlay.png)
likewise shows a painted panel with the fourth row selecting the bottom split.
These frames supply rendering evidence in addition to the actual key route.

[Replacement evidence](custom-supported-layouts-evidence/preservation-and-replacement.json)
shows why the content link must be read afresh: closing and reopening the image
retained the placeholder identifier but changed its linked container. The old
pending selection refused; a fresh overlay row selected the recreated image at
its current slot. No old container was carried into that later focus action.

| Final negative | Actual stimulus and observed refusal |
|---|---|
| [Layout changes across validation](custom-supported-layouts-evidence/final-layout-changed-await.json) | After native preparation, hold the second public layout return and move the selected group. The companion reports `public groups changed during layout read`; the host returns failed. |
| [Replacement across validation](custom-supported-layouts-evidence/final-replaced-await.json) | Hold that same return, close the image and reopen it after the remaining text tab. The saved slot/name no longer selects the image; the companion reports `image invocation changed during layout read`. |
| [Mismatched source window](custom-supported-layouts-evidence/final-mismatched-window.json) | Hold the actual navigation return and raise the other Code window. The original window loses focus and its invocation returns cancelled without image preparation or focus. |
| [Auxiliary/layout mismatch](custom-supported-layouts-evidence/final-auxiliary-mismatch.json) | Move the nested image into an auxiliary window, return to the main window, then select its image row. Three public groups span two editor parts; the main native grid has two leaves. The resolver reports `public groups span another editor part`. |

All four have fresh terminal controls, actual admission and final host return,
zero retained selected work, unchanged terminal bytes and **zero native image
focus calls**. Window departure in this cohort observes source transport closure
before its native window notification. It does not replace k154's independent
native-before-expiry controls. The auxiliary run also encounters an invalid
`AXDOMIdentifier`, discards that pass, then obtains the explicit layout mismatch.
There is no separately injected ambiguous AX tree or permanently missing image
in this cohort: those remain explicit resolver refusal guards, with k52's
diagnostic corruption evidence kept distinct from these live effects.

## Provenance, exclusions and replay

The [build record](custom-supported-layouts-evidence/final-build.json) records
the actual Swift build and temporary source injection. The
[source check](custom-supported-layouts-evidence/source-and-document-verification.json)
matches all eight Swift experiment inputs to that build and all 131 recorded
production source hashes to their pre-injection values. The
[binary comparison](custom-supported-layouts-evidence/final-binary-identity.json)
matches 22,632,912 pre-signature bytes between compiled and guest-signed subjects,
normalizing only signature size and `__LINKEDIT` size fields. The
[companion build](custom-supported-layouts-evidence/final-causal-companion-build.json)
matches `peer.ts`, `source-binding.ts` and all 40 compiled output files in both the
guest extension and bundled companion copies.

The final [host freeze](custom-supported-layouts-evidence/measurement-before.json)
and [after reading](custom-supported-layouts-evidence/measurement-after.json)
preserve 42 declared sources and fixtures. The whole-Code-app, Modaliser-app,
extension and runtime-sys [guest inventory](custom-supported-layouts-evidence/candidate-final-before-identity.txt)
matches its [after inventory](custom-supported-layouts-evidence/candidate-final-after-identity.txt)
for all 3,263 files. This includes all 93 `sys` files, cross-checked against an
independently completed [path listing](custom-supported-layouts-evidence/runtime-sys-paths.json)
with no symlinks. The immediate predecessor's 38 named inputs are unchanged;
the jj diff contains no predecessor or production-source edits.

Use the final offline checker from the repository root:

```sh
node docs/research/custom-supported-layouts-evidence/analysis/verify.mjs
```

The [result](custom-supported-layouts-evidence/verification.json) verifies the six
deliveries, four negatives, inventories and compiled companion provenance. Eight
corrupt-evidence controls reject untrusted keys, absent scrolling, changed zoom,
a wrong column, focus in another image, an extra native claim, terminal input and
wrong frame placement. The frame-placement counterexample preserves the reported
mapping and keyboard effects while swapping the two visible frames' positions.
The frozen effect-only oracle accepts it; the independent geometry check rejects
it. This exposed and corrected an actual gap in the initial wrong-image oracle.
They challenge the effect oracle; they are not native fault injections.

Checker corrections are retained transparently. The first driver expected
`result-returned` even for a correctly refused selection. Its partial cohort is
preserved under [oracle-v1](custom-supported-layouts-evidence/oracle-v1/measurement-before.json);
all final cases were rerun after correcting the outcome check. The frozen root
`verify.mjs` then rejected the complete 93-file sys inventory because it guessed
there would be more than 100 files. It remains unchanged as a frozen input. The
separate `analysis/verify.mjs` was added after measurement and replaces only that
unfounded inventory guard with exact path-set and required-runtime-file checks.
It also adds the independent frame check and its rejecting counterexample above.
Its own digest is in the verification result.
No candidate, fixture, runtime measurement or frozen input was changed for that
offline correction.

`preflight-*` samples are outside the final cohort. An initial selection ran
while Modaliser had exited during guest permission setup. Two duplicate-image
attempts began below the required scroll origin after changing zoom. Those are
setup exclusions, not delivery passes. The
[action ledger](custom-supported-layouts-evidence/actions.jsonl) retains failed
launch/control attempts as well as successful commands. Detached diagnostics use
matching completed file publication as evidence; a timed-out launcher alone is
never a completed reading. Layout controls are explicitly invoked fixture
commands; CDP installs passive key observers and reads state, without supplying
focus, activation, scrolling or synthetic input.

For a new owned VM, `build.mjs final` and `companion.mjs final-causal` reproduce
the subjects; only those final variants were built for this candidate. Other
copied peer variants and fixture controls are frozen inputs, not additional
qualified subjects. `setup.mjs final` and `fixtures.mjs` deploy the final subjects using the retained
setup inputs. `layout-trial.mjs` and `layout-negative.mjs` expose the trial
arguments, and `layout.mjs` exposes the explicit fixture actions. Key letters,
window geometry, 100% zoom and scroll-zero preconditions must be verified against
the new fixture before a cohort is frozen. The ledger supplies this run's GUI
sequence; none of its VM identifiers should be reused for an unrelated clone.

The [controller retirement](custom-supported-layouts-evidence/controller-retirement.json)
has no retained selection, source worker or watcher; the owned clone was
[stopped](custom-supported-layouts-evidence/clone-stop.json). The 12,000-read,
1,500-node, depth-50, five-second observation and one-second exchange guards
remain experimental. Native class exposure, exact branch sizing and complete
local tab strips remain compatibility conditions. This adds no support claim
for arbitrary versions, tab-strip modes, hidden status UI, auxiliary routing or
unbounded layouts. k150 owns acquisition/permission/product bounds; k151 owns
the complete original/native and final acceptance cohort and adoption review.
Browser/notebook scope, loading k32, versioned installation k25 and the live-state
ADR remain unchanged.

Tier 2 graph verification used project `Users-antony-Development-Modaliser`, with
checked current paths at full generation `2026-09-14T14:00:45Z` reporting no
recorded coverage gap. Resolver traces still mix unrelated research copies,
so exact source establishes material call
relationships; graph output is not a completeness proof. The runtime races and
corrupt-evidence controls supply the in-flight disproof attempts. A duplicate
fresh reader was declined because k151 is already chartered to contest adoption.
