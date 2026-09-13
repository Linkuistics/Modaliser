# Native focus comparison through the overlay

The native observation arm delivers trusted Space without an AXFocused setter
in four repeated trials. The setter arm also passes four trials. This comparison
does not establish a necessary setter or safe universal omission: observation
adds native reads, time and another public-layout validation round trip, and one
setter trial reads AXFocused as false before setting it. The
[current design](../specs/vscode-native-editor-transaction.md) therefore leaves
the smallest useful effect and its bounded implementation unshipped.

## Observed comparison

These are serial controls in Code 1.137.0 on an owned macOS Tahoe clone, using
the actual F6 overlay and its `h` image label. Every trial starts with newly
received terminal marker bytes and Down, then measures an unmodified trusted
Space. The pinned image is 400 × 2400 at 100% zoom with room to scroll; the other
tab is `alpha.txt` in the same group. A pass requires an image-body keydown/up
pair, image scrolling, unchanged zoom and no new terminal bytes. A miss requires
the trusted pair on the workbench body and no image input or scrolling.

| Sequence | Arm | Hidden image | Already selected image |
| --- | --- | --- | --- |
| 1 | Original companion/configuration, before additional native exposure | 2 misses | 2 scrolls |
| 2 | Accessibility exposure only | 2 misses | 2 scrolls |
| 3 | Full native observation, no AXFocused setter | 2 scrolls | 2 scrolls |
| 4 | Exposure only after observation | 2 misses | Not repeated in this cohort |
| 5 | Same observation plus AXFocused setter | 2 scrolls | 2 scrolls |
| 6 | Restored original companion/configuration | 2 misses | 2 scrolls |

Successful Spaces scroll 441 px. Misses preserve the prior offset (160 px for
the first original trial, otherwise zero). The two hidden trials in each cohort
have different sampled content-context IDs, while each Space's before/after
pair keeps the same live context. Hiding destroys the sampled image content and
showing it creates another context here; this is not a separate close/reopen
experiment. Selected controls retain their context through the invocation.

The [manifest](custom-focus-comparison-evidence/trials.json) names all 22 trials
and six recreation comparisons. Per-trial results and measured native counts
are in [verification.json](custom-focus-comparison-evidence/verification.json).
The original controls in the preceding
[k115 experiment](custom-native-overlay-proof.md) had passed after native
exposure. This run does not reproduce that result on restored hidden content;
neither serial sequence supports a universal claim from exposure history.

## What the arms change

[native.swift](custom-focus-comparison-evidence/native.swift) is one binary with
an `expose`, `observe` or `focus` argument. It runs from Modaliser in its existing
permission context. Code received no new Accessibility grant.

- `expose` receives the companion's ready snapshot and sets
  AXManualAccessibility. It reads no native tree or focus attribute and returns
  through the same worker completion exchange.
- `observe` additionally resolves the invocation marker, current native window,
  public-group/tab-strip correspondence and placeholder-to-image link. It asks
  the companion to revalidate, resolves the target again and reads AXFocused,
  but never sets it.
- `focus` performs that same sequence and calls AXFocused once. All four setters
  returned success. Three preceding focus reads were true; `focus-hidden-b`
  read false. A native focus attribute alone is not keyboard-delivery evidence.

The [bridge](custom-focus-comparison-evidence/fixture/bridge.cjs) and activation
hook are retained from k115. All native arms share their exact companion bytes;
only the Scheme launch argument changes. The original controls use the retained
original bytes, including removal of the added bridge on restoration. Source
maps are retained original maps and do not describe the experimental JS edits.

Code's process remains PID 863. Its window is reloaded to install the comparison
companion before sequence 2 and to restore original code before sequence 6.
There is no Code reload between sequences 2–5. Modaliser is restarted for each
configuration change; native records identify its actual parent process. Thus
ordinary-versus-experimental comparisons also include the companion hook and
reload boundary. Observation-versus-setter comparisons retain those subjects.

## Limits and the next design decision

The observation arm includes an extra `getEditorLayout` validation and a longer
marker/worker lifetime than exposure alone. No matched validation-only or
elapsed-time control was run. Its passing result cannot identify tree reads as
the cause. Exposure-only still misses on later recreated content, but that does
not eliminate timing or native accessibility side effects as explanations.
The false pre-focus setter trial also prevents treating the four no-setter
passes as proof that a setter can always be omitted.

The passive CDP sampler reads state and installs event listeners; it issues no
activation, focus, input, scrolling, breakpoint or pause. Its first attachment
is the first qualified original trial. Those hidden controls still fail, but
this is not an observer-free measurement. Earlier attempts before attachment
failed overlay/input preconditions and earn no focus result. Normal Modaliser
accessibility use also prevents calling the original cohort an AX-cold OS.
Code visibly reports Screen Reader Optimized by the exposure cohort; the same
notification is present in the observation cohort. No Yes/No response was sent.

Exposure's measured native elapsed time is 7–28 ms with zero reads. Observation
takes 235–361 ms and 5,483–8,498 reads over a largest tree of 460 nodes. The setter
arm takes 256–343 ms and 6,485–7,895 reads over 461 nodes. These are measurements
of this helper's observation-to-ack interval, not end-to-end latency guarantees
or production budgets. Its guards remain 12,000 reads, 1,500 nodes, depth 50,
a five-second limit on starting another native read and a 30-second frame guard.
They neither cancel a pending native call nor replace the separate 100 ms
post-command API-progress window. The 150/700 ms key/GUI pacing in
[trial.mjs](custom-focus-comparison-evidence/trial.mjs) is measurement setup;
there is no readiness sleep in the automatic operation.

The next design must match validation/lifetime without native enumeration and
investigate the false pre-focus condition before choosing an effect. Issuance
order before helper connection, bounded latest-waiting work, cancellation and
actual pending-call ownership, wider group/window binding, ambiguous/refused
observations and final-byte overlay acceptance retain their existing owner.
This single-group comparison accepts no production protocol or traversal budget.
The live-state ADR remains unchanged. Browser reading, notebook scope, provider
loading and final installation remain separate work; crash recovery stays out.

## Rechecking the evidence

Run `node docs/research/custom-focus-comparison-evidence/check.mjs`. It performs
no GUI actions. The checker requires the named comparison coverage, fresh input,
trusted delivery or qualified misses, live context identity and recreation,
exact independently expected subject maps, native arm distinctions and real
helper completion before measurement. Mutation controls challenge those gates.
The [review record](custom-focus-comparison-evidence/review.md) names the two
checker defects found in the one fresh-context review and their executable fixes.

[subjects.json](custom-focus-comparison-evidence/subjects.json) derives unchanged
subjects from k115's retained original inventory and hashes explicit replacements.
The [deterministic build record](custom-focus-comparison-evidence/build-verification.json)
matches the rebuilt optimized helper to the binary exercised in every arm.
Each capture retains its guest inventory and actual sampling-child exit record.
An outer TestAnyware timeout is never treated as sampler or native settlement.
The later setup supervisor likewise records real subprocess returns and checks
old-process absence before relaunch.

The input before/after inventory starts after the four original trials and the
first exposure trial; its timestamp and boundary are explicit. Earlier subjects
are bound by their per-trial inventories and the deterministic rebuild, rather
than a fabricated earlier local snapshot. Final bundle inventories bracket the
offline verification of every file in the evidence bundle.

The [excluded archive](custom-focus-comparison-evidence/exploratory-index.json)
preserves the first clone's GPU failure, failed early key/chord setup and the two
exposure-after-observation attempts made before a failed restart was resolved.
The qualified replacements are `expose-after-observe-c/d`. The
[action ledger](custom-focus-comparison-evidence/actions.jsonl) retains failures
and explicitly targets only `custom-live-k116`. The first clone was stopped and
replaced under that same owned id; the replacement's
[stop record](custom-focus-comparison-evidence/clone-stop.json) closes this run.
