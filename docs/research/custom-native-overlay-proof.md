# Serial native image handoff through the overlay

This experiment establishes automatic native image focus through the real
Modaliser overlay and the companion's existing activation worker. It is a
single-window, single-group proof. The live operation is still unshipped:
issuance ordering, cancellation at dispatch, bounded host work and the wider
binding/refusal matrix remain with `custom-native-live-operation-k116`.

All GUI work ran in the owned TestAnyware clone `custom-overlay-k57`, which was
[stopped successfully](custom-overlay-evidence/clone-stop.json). The host
only built probes, drove that clone and checked retained evidence. Code received
no Accessibility grant. The helper inherited Modaliser's existing permission
context; the automatic trials used Code process 778 and Modaliser 1171.
[Guest metadata](custom-overlay-evidence/guest-environment.json) records macOS
26.5 (25F71) and Code 1.137.0, commit
`645f29cc3176500b4b5762ba887cf2a7f0ffdf2c`. Baseline restoration later restarted
Modaliser and reloaded the Code window.

## What ran

The [retained fixture](custom-overlay-evidence/prepare.mjs) adds one awaited hook
to the original compiled `editorActivation` worker, after its ordinary navigation
has selected and revalidated the saved group/slot/name. The hook runs inside that
same worker. Its [companion bridge](custom-overlay-evidence/bridge.cjs) retains
the registry selector, checks the live focused peer, group object, strip index,
exact label and image view type, and brackets `vscode.getEditorLayout` with the
same checks. Only one public group, column 1 and a flat one-leaf layout qualify.

The actual overlay's ordinary `focus-editor` notification seam starts a helper
through `run-shell-async`, without a shell timeout. The shell command replaces
itself with the [native helper](custom-overlay-evidence/native.swift). Blocking
socket and AX work therefore does not hold the Scheme evaluation lock. This is
a per-selection process carrier for serial experiments, not an adopted host
queue or production transport.

The newline exchange is `focus-editor-native(token)` → `ready` → `validate` →
`allow` → `done` → `finished`. These are experimental frames. The `ready` frame
carries a fresh status-item marker and the current public selection/layout;
`validate` repeats the public bracket. The worker awaits `done`, cleans up the
marker and returns before `finished` is sent. Native setter timestamps, companion
return events and the helper's final acknowledgement are retained separately.
No process registration, epoch, persistent reservation, replay or recovery state
is involved. Evidence files are test observations, not application protocol state.

The helper requires the foreground Code process and its focused native window,
exactly one invocation marker, exactly one editor tab strip and exact native tab
names/selection corresponding to the public strip. It follows the selected
editor placeholder's `AXLinkedUIElements` link to its detached content container,
then requires one Image Preview web area and matching window ownership. After
the companion's second validation, it repeats the native resolution, checks that
window/content references still agree, and calls `AXFocused` once. It never uses
a title alone to choose among images. These native classes and relationships
remain version-specific observations, not public VS Code API guarantees.

## Qualification

The final measurement subjects are named by
[inputs-before.json](custom-overlay-evidence/inputs-before.json) and
[inputs-after.json](custom-overlay-evidence/inputs-after.json). Each trial also
hashes the guest application, Code package/product metadata, companion output,
configuration, fixture, observer, helper and sampling programs before and after
the effect. The native binary is SHA-256
`93131b34c7253047872611e67179336f0967fe014eb6396f0daa3d7872faeb25`.

Every qualifying trial starts with its own typed terminal marker and Down byte,
plus a passive CDP observation of the focused terminal textarea. It then invokes
F6 and the visible overlay's `h` image row. Before and after trusted VNC Space,
the samples identify the same live image context, a loaded 400×2400 image at
100% zoom and available scroll room. The verifier requires the image's trusted,
unmodified Space down/up pair, a scroll increase, unchanged zoom and no additional
terminal bytes. It also rejects other input during the measurement interval.
CDP only reads state and attaches passive key listeners; it performs no focus,
activation, input, scroll or debugger pause.

The [trial manifest](custom-overlay-evidence/trials.json) is the explicit claim
set. [verify.mjs](custom-overlay-evidence/verify.mjs) checks it against raw state,
native/companion logs, subprocess completions and the full action ledger, then
runs adversarial mutations for false delivery, changed subjects, stale selectors
and early worker return. These checks qualify runtime evidence; they do not
replace it with simulated key events.

## Results

All nine manifest trials have trusted Space down/up delivery, a 441-pixel image
scroll, unchanged 100% zoom and unchanged terminal input. The six automatic
trials also have the complete native/companion completion sequence.

| Trial | Starting content | Scroll before → after | Native phase | Attribute reads |
| --- | --- | --- | --- | --- |
| `proof-hidden-a` | hidden then shown | 1037 → 1478 | 309.2 ms | 5502 |
| `proof-hidden-b` | hidden then shown | 1037 → 1478 | 311.1 ms | 5502 |
| `proof-selected-a` | already selected | 1037 → 1478 | 281.7 ms | 5824 |
| `proof-selected-c` | already selected | 960 → 1401 | 284.2 ms | 5824 |
| `proof-recreated-a` | closed, reopened, then hidden | 960 → 1401 | 348.4 ms | 6279 |
| `proof-recreated-c` | closed and reopened again, then hidden | 960 → 1401 | 304.6 ms | 5488 |
| `proof-native-a` | separate native control, selected | 960 → 1401 | separate setter returned 0 | — |
| `proof-original-hidden` | original bytes, hidden then shown | 1401 → 1842 | no automatic helper | — |
| `proof-original-selected` | original bytes, already selected | 1401 → 1842 | no automatic helper | — |

Each automatic run used four observations and traversed at most 460 nodes in
one tree. These are measured native-phase costs, not key-delivery latency:
sampling and outer launcher delays separate the action from the later Space.
The two explicit recreations produced different live content contexts and new
registry tokens (2 → 4 → 6). There was no cached target reused across them.

The restored baseline matches every original companion/configuration hash from
the initial baseline, and the extra bridge module was removed before reload.
Both original controls passed. Thus the experiment establishes composition and
observed serial delivery; it does **not** establish that the extra AX setter is
necessary in this accessibility state or that a production regression is fixed.
The next design must compare ordinary focus and accessibility exposure alone
before adopting additional focus work. Some native `beforeFocus` readings were
already true; those flags are not used as the delivery verdict.

[Build verification](custom-overlay-evidence/build-verification.json) rebuilt
the retained Swift source to exactly the tested binary hash. JavaScript fixture
syntax and the evidence verifier are also checked. No production source changed.
Run `node docs/research/custom-overlay-evidence/check.mjs` to reproduce the
retained-data checks. It hashes every named verification input before and after,
checks fixture syntax and writes [verification.json](custom-overlay-evidence/verification.json).

## Observation bounds

The experimental helper allows at most 12,000 attribute reads, 1,500 distinct
nodes in a traversal and depth 50. It stops starting observations after five
seconds. It retries complete observations only for the new marker's absence,
the linked image web area's absence, or `invalidUIElement` during traversal.
Every retry discards that observation. Other mismatches refuse immediately.

The first one-pass run refused because the marker was not visible. Subsequent
development runs exposed a stale AX node and a temporarily absent linked image
web area. Those observations motivated the three narrow retry cases. One of
those refused runs nevertheless later scrolled through ordinary Code behavior;
it is not credited as a successful native handoff. Setter return and keyboard
effect are independently checked in the final trials.

These limits are finite experimental guards, not production readiness values.
A native AX call itself has no per-call timeout here: the elapsed-time check
stops new reads after a call returns and cannot turn an outstanding call into
settlement. The socket's 30-second frame wait is a transport guard, not an image
readiness delay. Neither guard is the existing adapter's separate 100 ms
post-command API-progress window. No fixed sleep occurs in the native focus path.

## Instrumentation and exclusions

Qualified trial files remain directly inspectable. The earlier and excluded
captures are preserved byte-for-byte in
[exploratory.tgz](custom-overlay-evidence/exploratory.tgz), with every member's
size and SHA-256 in [the archive index](custom-overlay-evidence/exploratory-index.json).
The complete action ledger remains outside the archive. The original compiled
companion, configuration and small fixture sources are retained beside the
variant, so the comparison does not depend on rediscovering temporary files.

TestAnyware intermittently reported an outer `file exec` timeout even after a
sampling program had written its output. Switching from Code's embedded Node to
a standalone runtime and adding a short post-sample launcher delay did not
eliminate those failures. The final [sampling supervisor](custom-overlay-evidence/sample-runner.mjs)
uses `spawnSync` and writes the child status only after the sampler actually
returns. A successful download of that named completion record, exit 0, no
signal/error and the exact sampling arguments are required. An outer launcher
timeout is never treated as sampler or native-operation settlement. The full
ledger retains those outer failures.

The sampling runtime is Node 24.8.0, from the official Darwin arm64 archive,
verified against its [published SHA-256 list](https://nodejs.org/download/release/v24.8.0/SHASUMS256.txt).
Its binary hash is included in the subject inventories. Setup/capture timing
belongs solely to the GUI test harness, outside the automatic focus path.

The `base-*` setup had Whole Image zoom and no discriminating scrolling test.
`automatic-first`, `automatic-marker`, `automatic-hidden-a` and
`automatic-hidden-b` used development helpers; the marker trial never reached
its Space step after capture failed. `original-native` and `native-control`
stopped before their intended control action. `final-selected-a` stopped during
its initial capture; `final-hidden-d` lost its final state capture. Earlier
successful controls and helper trials remain exploratory records. The
`proof-selected-b` capture overlapped the next recreation setup and is excluded.
Only manifest entries count toward the final result.

`refusal-two-groups` observed two public groups and no native observation/setter
entry; its helper returned a not-ready result in 15.3 ms. Its requested fresh
terminal marker did not arrive, however, and the starting focus was unverified.
It is retained as a no-dispatch observation, **not qualified layout-refusal
acceptance** or a keyboard trial. The source explicitly rejects non-single-group
snapshots; a qualified runtime refusal test remains with the wider matrix.

## What remains

The one in-session adversarial review found two concrete live-operation gaps:
asynchronous helper launches can reverse user issuance order, and cancellation
after `allow` needs a defined boundary for issuing the native setter. A fading
marker cannot supply that boundary. The prototype also leaves a disconnected
worker held when no actual native result is available; this conservative serial
behavior is not a complete normal-operation liveness/disposal design.

The next design must settle those issues, bound host process/queue work, exercise
pending calls and late callbacks, and extend current binding to duplicate
resources, reordered/nested groups, other windows, replacement, hidden status UI,
auxiliary layouts and incomplete observations. The narrow success here does not
earn those properties or production implementation planning. Crash recovery
remains outside scope under [the live-state ADR](../adr/editor-actions-use-live-state.md).

Graph discovery was unavailable: `list_projects` reported an incompatible active
generation. No project/generation or clean coverage was established. Source
claims use bounded reads of the actual activation, registry, server, environment,
Scheme notification seam, shell execution seam and prior native diagnostics;
they are not exhaustive graph claims. Browser reading, notebook scope, provider
loading and final versioned installation retain their existing owners.
