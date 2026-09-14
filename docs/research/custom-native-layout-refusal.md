# Native image layout refusal

The composed image candidate explicitly refuses the tested duplicate, reordered
and nested layouts after selecting the saved editor row. Four invocations from
freshly verified terminal input returned the unsupported-layout preparation
failure without dispatching Modaliser's native image focus action. Their measured
admission-to-return times were 14.2–48.1 ms. Single-group keyboard controls before
and after the layout changes still deliver trusted Space scrolling.

This qualifies the earlier two-group refusal observation. It establishes no
multi-group image keyboard delivery, user-visible refusal feedback, cold-source
availability, full lifecycle behavior or product latency guarantee. The native
handoff remains an unshipped design under the
[current spec](../specs/vscode-native-editor-transaction.md).

## Subject and instrument

The [subject record](custom-layout-refusal-evidence/subjects.json) reuses the
immutable application, companion, resources and configuration from the
[image composition](custom-native-image-composition.md). There is no new
application build or production source change in this experiment. The compiled
binary's SHA-256 is
`bd8b30c7a582447cfd7f29175e9a750667fb55ee96ef0675cc84173cd05eea78`.

The new owned TestAnyware clone was `custom-layout-refusal-k143`, pinned in every
driver action, with a 1920×1080 display. It ran macOS 26.5 build 25F71 and Code
1.137.0, source `645f29cc3176500b4b5762ba887cf2a7f0ffdf2c`, arm64. Accessibility
and Screen Recording were granted inside this clone. The guest paths retain
the previous experiment's `k141` names because the reused subject references
them. No host GUI or installation was used.

[Preparation](custom-layout-refusal-evidence/prepare.mjs) checks the inherited
archives and preserves 158 predecessor input hashes. The
[named guest inventories](custom-layout-refusal-evidence/final-before-identity.txt)
match [after the cohort](custom-layout-refusal-evidence/final-after-identity.txt):
3,218 files cover the entire installed Code and Modaliser apps, installed
extensions, `/Users/admin/.config/modaliser/sys`, config, runtime observer,
terminal recorder, workbench settings/keybindings and the named editor fixtures.
All 91 cached Scheme files match their assembled resource inputs. The guest's
ad hoc signature changes the executable hash; the
[binary comparison](custom-layout-refusal-evidence/final-binary-identity.json),
produced by [finish-identity.mjs](custom-layout-refusal-evidence/finish-identity.mjs),
matches its 22,495,632-byte prefix with the compiled subject after excluding the
trailing signature and zeroing only the two signature-length fields.

The [trial wrapper](custom-layout-refusal-evidence/run.mjs) hashes every local
orchestration module, config and fixture before and after each invocation.
The [layout driver](custom-layout-refusal-evidence/layout-trial.mjs) clicks the
visible terminal as fixture setup, invokes terminal focus, types the trial's
new marker and Down, captures the starting state, opens the actual F6 overlay,
and presses the displayed row key. It captures public tabs, saved parts,
host/peer journals, terminal bytes, passive document state and screenshots.
The [action log](custom-layout-refusal-evidence/actions.jsonl) preserves the
actual pinned tool calls. GUI pacing is setup, not a candidate readiness policy.

## Observations

Each saved image has the exact resource `/tmp/k141-one/focus.svg`, basename
`focus.svg` and group-local slot 0. The companion peer remains the same across
each invocation. The overlay screenshots and saved parts identify the row key;
the admission and peer records correlate its token with the invocation marker.

| Recorded trial | Layout and saved row | Token / column | Admission to actual return |
| --- | --- | --- | ---: |
| [duplicate-left-final](custom-layout-refusal-evidence/duplicate-left-final.json) | Two side-by-side groups, image in left group | 2 / 1 | 25.4 ms |
| [duplicate-right-final](custom-layout-refusal-evidence/duplicate-right-final.json) | Same resource in right group | 4 / 2 | 33.1 ms |
| [reordered-final](custom-layout-refusal-evidence/reordered-final.json) | Former left group moved right | 2 / 2 | 48.1 ms |
| [nested-bottom-final](custom-layout-refusal-evidence/nested-bottom-final.json) | Two vertically stacked left groups beside the right group; bottom-left image | 5 / 2 | 14.2 ms |

The reordered group's `alpha.txt` tab marks its movement from view column 1 to
2. The public `tabGroups.all` array retains its order while the columns change.
The [reorder setup](custom-layout-refusal-evidence/reorder-setup.json) records
both snapshots. Splitting the remaining left image downward creates three
groups; the marked group moves to column 3. The
[nested screenshot](custom-layout-refusal-evidence/nested-after.png) records
that geometry, alongside the [public snapshots](custom-layout-refusal-evidence/nested-setup.json).
The observer does not log stable public group IDs or the complete editor-layout
RPC payload; array position alone is not an identity or geometry oracle.

All four host journals contain preparation entry, the explicit
`unsupported public single-group shape` observation, preparation return and
failure, peer retirement and `result-failed`. The peer records every issued
navigation command's return, image-hook return and activation return. No sample
contains a native-focus dispatch, cancellation or parked event during the
invocation, and retained work is zero at the final sample. The image resolver
records zero target-attribute reads and zero traversed nodes.

The cause is the inherited
[public-layout guard](custom-image-composition-evidence/ImageObservation.swift),
which rejects a group count other than one before image-target traversal. The
[preparation adapter](custom-image-composition-evidence/ImagePreparation.swift)
reports the failure and the
[carrier](custom-image-composition-evidence/SwiftCarrier.swift) finishes the
actual peer/hook return path. Source observation and manual accessibility setup
still perform native operations; public editor navigation may change selection
and focus. Zero image-target reads does not mean zero native effects. No Space
was sent after these refusals, so they make no keyboard-destination claim.

After [joining the groups](custom-layout-refusal-evidence/restore-setup.json),
the candidate again activates hidden image content through the actual overlay.
Both [single-before](custom-layout-refusal-evidence/single-before.json) and
[single-after](custom-layout-refusal-evidence/single-after.json) show one fresh,
trusted, unmodified Space keydown/keyup pair on the image body, scrolling from
0 to 441 pixels at unchanged 100% zoom with unchanged terminal bytes. They take
350.3 and 341.7 ms from admission to actual return, with 5,831 and 5,745 image
preparation attribute reads. The
[native group-focus control](custom-layout-refusal-evidence/native-after.json)
also scrolls 0→441 at unchanged zoom, without an experimental carrier invocation.
The earlier original-command controls remain preserved in the predecessor
cohort; this slice does not repeat the full original/candidate acceptance matrix.

## Qualifications and review

The cold source listing exhausted its 12,000-read guard on a 13-node native
tree after 445 attempts in 440.8 ms. A later explicit listing found the source
in two attempts and 1,765 reads, taking 103.8 ms. Both are retained in
[source setup](custom-layout-refusal-evidence/setup-source.json). The qualifying
cohort begins with a ready source; it earns no first-listing readiness policy.

The first split-layout attempt, `duplicate-left`, did not receive its new
terminal marker and stopped before overlay selection. Its
[failed run](custom-layout-refusal-evidence/duplicate-left-run.json), log,
starting sample and [pre-click instrument](custom-layout-refusal-evidence/preclick-layout-trial.mjs)
remain excluded evidence. The qualifying runs add the visible terminal setup
click and use new names. The initial single-group control predates that unused
layout-helper change; its exact earlier instrument bytes remain available.
The preliminary 3,217-file guest inventory also remains excluded; both named
cohort inventories include the additional `beta.txt` fixture.

One [bounded independent review](custom-layout-refusal-evidence/review.md)
reproduced two weak live assertions: stale accumulated terminal bytes could
pass, and a different selected slot with the same basename could pass. The
actual two reviewed records had fresh timestamps and the correct slot. The
[offline verifier](custom-layout-refusal-evidence/verify.mjs) strengthens every
qualifying sample against raw states, run times, pinned input actions, exact
saved tokens/paths/group-local slots and complete journals. It rejects 14
deliberately corrupted evidence cases, including both review counterexamples,
missing return, native dispatch, cancellation, wrong reason, untrusted Space,
missing scroll, changed zoom and terminal leakage. Its
[result](custom-layout-refusal-evidence/verification.json) includes every named
input hash checked before and after verification.

Some diagnostic launchers reached a tool deadline after publishing their
authoritative result. The environment version command likewise published its
text but exceeded a 20-second launcher deadline; this is retained in the
[environment record](custom-layout-refusal-evidence/environment.json). Neither
case is evidence of worker completion. The refusal conclusions use the live
host and peer return journals. Their elapsed observations are not adopted as
native/transport limits or as the separate 100 ms post-command API window.

The [owned clone was stopped](custom-layout-refusal-evidence/vm-stop.json).
Re-run the evidence check without launching a VM:

```sh
node docs/research/custom-layout-refusal-evidence/verify.mjs
```

## Design boundary

Keep the conservative refusal when the current binding cannot identify one
supported image target. This does not adopt a permanent one-group restriction.
Wider supported binding, other windows, replacement, hidden status, auxiliary
layouts and missing/stale observations remain acceptance work. So do first
readiness and visible refusal, parked/disposal cleanup including parking after
disposal, permission loss, source lifetime through actual pending calls,
independent returns and lost replies, native departure as the first cancellation
cause, measured product bounds and the final immutable keyboard cohort.

[Editor actions use live state](../adr/editor-actions-use-live-state.md) remains
the current decision; this experiment creates no new persistence or production
architecture decision. Full acceptance and its design review must precede
production planning.
