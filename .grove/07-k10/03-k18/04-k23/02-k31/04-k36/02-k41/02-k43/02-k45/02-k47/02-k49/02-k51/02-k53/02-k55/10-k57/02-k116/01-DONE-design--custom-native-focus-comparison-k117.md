# custom-native-focus-comparison-k117

## Goal
Determine whether the native focus setter adds benefit over ordinary overlay
focus and native accessibility exposure/observation in qualified image trials.

## Context
Consume k115 and the original obligations in the k116 and k57 briefs. Both
k115 original controls passed after native exposure. Their order does not
establish necessity of the extra setter. All requirements and test seams are
already settled; use the owned clone `custom-live-k116`.

## Done when
- Compare original focus, exposure/observation without AXFocused, and the
  automatic setter with fresh terminal input and trusted Space/scroll/zoom
  checks. Keep initial exposure history, original bytes, helper completion and
  passive observer effects explicit; do not infer causality from serial passes.
- Repeat hidden/shown and recreated controls as the fixture allows. Preserve
  exact subjects and distinguish qualified trials from setup or failed capture.
- Record the earned conclusion and limitations durably, reconcile the current
  spec, and leave the full live-operation/binding matrix to the following design.
- Verify retained evidence and stop only the owned clone. No production fix,
  host installation, new Code permission, or crash recovery is authorized.


## Decisions (running log)

- The first clone's terminal setup passed, but no overlay rendered. Its logs
  show repeated IOGPUDevice initialization and unresponsive WebKit GPU errors,
  including after one Modaliser restart. A guest reboot ended agent reachability
  and the VM's running state. Stop that owned clone and start a fresh clone with
  the same pinned id. No comparison result is credited to the failed preflight.
- On the replacement clone, explicit key-down/key-up with 150 ms test pacing
  reliably opens the actual F6 overlay; earlier short-key setup attempts that
  leaked `h` or Space to the terminal are excluded. No readiness delay is added
  to the automatic operation. Qualified original hidden trials a/b reproduce
  workbench-BODY Space with no image scrolling; the selected control a scrolls
  441 px. The two hidden selections create distinct image execution contexts.
  These controls precede this experiment's extra native accessibility exposure.
- Both exposure-only hidden trials miss, while both exposure-only selected
  controls scroll. Full native observation then scrolls both hidden images
  without calling AXFocused (the native pre-focus read already returns true).
  Keep observation and setter necessity separate. Repeat exposure after the
  observation arm to test carryover, and restore exact original bytes after
  the setter controls. No minimum production mechanism or budget is adopted
  from this serial comparison.
- Complete 22 qualified controls: original 2 hidden misses/2 selected scrolls;
  exposure 2 hidden misses/2 selected scrolls; observation 4 scrolls; later
  exposure 2 hidden misses; setter 4 scrolls; restored originals 2 hidden
  misses/2 selected scrolls. Six hidden-content pairs have distinct live IDs.
  One setter trial reads AXFocused false before setting it; observation's extra
  validation/lifetime still prevents isolating native reads as the cause.
- The one fresh-context reviewer found missing-ID and manifest-coverage holes
  in the checker, not invalid retained trials. Require nonempty live identities
  and the independent full comparison matrix; executable negative controls cover
  both fixes. Keep the causal limitation in the report, current spec and k118.
- Offline validation passes all 22 trials, 21 mutation controls and 15 JS syntax
  checks with 403 evidence inputs unchanged. The optimized Swift rebuild matches
  every exercised helper hash and strict swift-format passes. The owned clone
  is stopped; setup failures remain in the indexed archive. No production files
  or ADR decisions change. k118 remains live, retaining the full k116/k57 work.
