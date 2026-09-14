# Explicit retry while the native source prepares

The candidate now refuses an early editor row visibly while preserving the
same-peer source acquisition. Readiness does not execute that row. Two fresh
Code processes reached readiness, kept keyboard focus in the terminal through
both notices, and accepted a later explicit image selection. This establishes
an explicit-retry policy for the observed source, not product adoption or a
guarantee that the first row action succeeds.

This is the first design slice under custom-native-image-completion-k146. The
remaining lifetime, supported-layout, unavailable-origin and limit work stays
live before final acceptance. The
[handoff spec](../specs/vscode-native-editor-transaction.md) carries the contract.

## Decision

Keep source acquisition separate from editor admission. A listing records one
latest peer; repeated listings and refused rows create no additional source
workers. If no selection work is retained and that same peer is already being
prepared, reject the row without cancelling acquisition. Retain no row, token
ticket or callback that could execute it when readiness arrives. A new explicit
selection still performs the existing live peer/selector/native validation.

Publish one latest feedback value under the existing memory lock. A subsequent
main-loop turn presents fixed native text in a nonactivating panel. The notice
says preparation is pending, then asks the user to open the list and select
again. Opening a new list clears the notice. Rendering, panel closure and native
window operations occur outside the synchronous admission function.

An unavailable notice also needs an originating window lifetime after
acquisition returns. Retain the one existing native origin watcher until
observed app/window departure, replacement or disposal. This retains no source
worker or readiness authority. It lets an old, still-open list refuse a late
row visibly without stranding the notice after departure. Replacement waits for
old work to return before replacing the watcher. Disposal clears the notice and
releases the watcher after entered work returns.

The alternatives were cancellation on every refusal, retaining a row to execute
after acquisition, and explicit retry. The first repeatedly interrupts cold
acquisition; the second would give a previously refused action later authority.
Explicit retry preserves the source-before-admission rule and leaves the action
under the user's control. This is a deliberate first-use refusal, not a hidden
queue or a warm-up counted as successful selection.

## Subject and provenance

All GUI actions used the owned, explicitly pinned
`custom-selection-readiness-k147` TestAnyware clone, running macOS 26.5 (25F71)
and Code 1.137.0. The companion, fixture and runtime Scheme resources derive
from the [k145 cold-source experiment](custom-native-source-readiness.md).
No host GUI, host permission change or normal installation was used.

The evidence directory is
[custom-selection-readiness-evidence](custom-selection-readiness-evidence/).
`build.mjs` injects the experiment into a temporary build and restores all 2,442
declared shipping/dependency inputs. `final-build.json` identifies the final
native-text source and binary; `final-binary-identity.json` matches its deployed
executable, allowing only the trailing ad hoc signature and two signature-size
fields to differ. The compiled SHA-256 is
`56068d72958d0e1f37e119fae8d7aee342188356bbf1a72615e3b952ed383ec7`.

Four separately identified subjects were exercised. Their filename prefixes
are historical experiment labels, not adoption claims:

| Prefix | Subject | Purpose |
| --- | --- | --- |
| `baseline` | k145 binary | Reproduce cancellation after an early row. |
| `candidate` | `pre-review/FocusExperiment.swift` | Preserve acquisition; expose the stranded unavailable notice. |
| `final` | `webview-feedback/FocusExperiment.swift` | Retain the origin lease; expose blank first-use web content. |
| `native` | Current `FocusExperiment.swift` | Qualify native text, explicit retry and departure/disposal. |

Each cohort has identical before/after inventories of 3,218 declared regular
guest input files, including the runtime `sys` tree, both apps, experimental
extensions, configuration, settings, keybindings, fixtures and acquisition
mode. Mutable journals, sockets, terminal output and editor workspace state are
observations, not frozen inputs. Earlier executable identities are retained in
`previous-binary-identities.json`. All 96 predecessor evidence files retain
their original hashes.

Structural lookup used Tier 2 graph verification with exact-source checks.
Some heuristic admission edges resolve to older research copies, so those
edges do not establish the current call chain. The bounded coverage records
in `graph-coverage.json` and `graph-coverage-final.json` report no recorded gaps
for the checked paths; this is not a claim of exhaustive graph completeness.

Cold controls require actual disappearance of the old Code process and a new
process before opening the fixture. No native Code probe warms the accessibility
tree first. Launcher timeout is never treated as process or worker return:
restart records use published process observations, and source records require
the actual worker-return event. Guest permission refresh after ad hoc signing
is setup, not a permission-loss acceptance test.

## Observations

| Final control | Observation |
| --- | --- |
| `native-early-a` | Early row refused; one source acquires in 2.085 s using 3,037 reads. Native preparing and ready text is readable. Fresh marker/Down reaches the terminal after each notice. |
| `native-early-b` | Fresh Code process repeats the result in 2.087 s using 3,039 reads; distinct peer, marker and source generation. |
| `native-retry-a`, `native-retry-b` | Later actual F6/h selections activate the hidden image. Trusted Space down/up scrolls 0 → 513 pixels at unchanged 100% zoom; terminal bytes do not change. Native and peer calls actually return. |
| `native-early-depart-fast` | App departure is observed 0.470 s after watcher installation, before readiness. Acquisition returns at 0.488 s; feedback and watcher retire. |
| `native-early-window` | Opening another Code window produces the native window event at 0.392 s, before readiness. Acquisition returns at 0.393 s; the saved peer's editors remain unchanged and feedback retires. |
| `native-late` | An explicit source-cancellation control runs while the real overlay stays open. The worker returns before h is pressed. The late row is refused visibly; subsequent app departure removes the notice and origin watcher. |
| `native-dispose` | The same returned-worker/late-row ordering shows unavailability, then disposal removes feedback and the retained origin watcher with no retained work. |

The actual pixels for the first native notice and readiness are retained as
[preparing](custom-selection-readiness-evidence/native-early-a-refused.png) and
[ready](custom-selection-readiness-evidence/native-early-a-final.png). The
[late refusal](custom-selection-readiness-evidence/native-late-refused.png)
and [departure](custom-selection-readiness-evidence/native-late-departed.png)
show the origin-lifetime case. Journal entries identify requested presentation;
screenshots establish readable presentation in these samples.

`focus-contrast.json` independently demonstrates why unchanged tabs and stdin
are insufficient: native group focus leaves both unchanged, but a fresh Down
misses the terminal. F8 restores fresh marker/Down delivery. The stronger early
controls send their post-notice input directly, without refocusing first.

## Counterevidence and review

`baseline-early.json` fails the intended readiness assertion: refusal cancels
the source. `review-late-red.json` fails the departure assertion: the first
candidate removed its watcher before a late row created an unavailable notice.
The final origin lease closes that ordering; it does not revive the row.

The WebView revision's `final-early-a-refused.png` is still blank 750 ms after
refusal despite a presentation journal entry. Its later ready notice is readable.
That invalidates journal-only evidence of first-use feedback. Fixed native labels
replace web content in the qualified subject.

The slower `native-early-depart` control performs its extra terminal check before
leaving. Readiness arrives at about 2.084 s and app departure at about 3.926 s,
so its assertion that departure preceded readiness fails. It does show subsequent
cancellation and no automatic selection. It is retained, but is not counted as
the before-readiness control; the separately recorded faster control supplies that
ordering. No acquisition bound was changed to make it pass.

The [one focused review](custom-selection-readiness-evidence/review.md) found the
stranded notice and the missing positive terminal control. Both findings were
actionable and received executable discriminators. No second reviewer was used.
The offline verifier distinguishes old-source invalidation before a replacement
watcher is installed from invalidation of the new source. Its initial bytes remain
under `pre-cancel/`; operational subject and driver bytes remain checked against
their per-control declarations.

## Verification and remaining work

Run from the repository root:

```sh
node docs/research/custom-selection-readiness-evidence/verify.mjs
```

`verification.json` checks four early controls, two late controls, two image
controls, peer/token/generation correlation, actual returns, positive terminal
input, trusted image input, zoom, inventories, restored build inputs and
predecessor hashes. Six deliberately corrupted evidence variants are rejected,
including delayed admission, lost terminal input, wrong-peer readiness, missing
worker return, synthetic Space and a zoom change. Pixel inspection supplements
these assertions. The Swift experiment builds successfully; it changes no
shipping source in the working tree.

`native-final-state.json` records disposal with no retained work or origin
lease. `vm-stop.json` records shutdown of the owned clone after the controls.

The 20 ms scan interval, 12,000-read/3-second source guards and existing traversal
guards remain experimental. These samples neither establish product latency
bounds nor cancel an entered native call by elapsed time. The image trials
retain the earlier causal comparison; they do not renew it or claim the setter
alone caused focus in each present trial.

Before adoption, the remaining design slices must qualify full parked/pending
source, subscription, carrier and native-call lifetimes; successful supported
multi-group/window/recreated-content selection; real permission and marker
loss; feedback when no observable origin exists; and measured product bounds.
The retained idle origin lease, including an abandoned listing, belongs in that
resource accounting. The candidate suppresses presentation without an observed
origin; it does not solve that unavailable-origin case. Final acceptance still
requires one coherent candidate and independent review. Browser priority,
notebook cell-focus exclusion, no crash recovery, and the separate loading and
installation owners remain unchanged.
