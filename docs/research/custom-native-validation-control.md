# Native validation and lifetime controls

Retain explicit native focus in the candidate image handoff. An additional
public-layout validation, a matched elapsed-time control and native observation
without an AXFocused setter all miss on repeated hidden image content.
Observation alone produces a false focus read and no image input; the setter produces a false
pre-focus read followed by trusted image Space and scrolling. The latter two
operations both take about 211 ms. This answers the remaining causal control in
the [earlier comparison](custom-native-focus-comparison.md), without establishing
a production transport or universal setter necessity.

The [current contract](../specs/vscode-native-editor-transaction.md) retains the
live-state scope. Ordered issuance, bounded host work, dispatch/cancellation and
the wider binding matrix remain design work. No production source or host
installation changes in this experiment.

## Observations

The owned macOS Tahoe clone runs Code 1.137.0, the retained companion experiment
and Modaliser in its existing guest permission context. The two pinned tabs are
`focus.svg` and `alpha.txt` in one group. Every qualified trial starts with fresh
terminal marker bytes and Down, then uses the actual F6 overlay and `h` image
label, except the explicitly separate native controls below.

| Serial cohort | Hidden image, first / second | Already selected |
| --- | --- | --- |
| Original bytes before added exposure | Miss / miss | Not qualified in this cohort |
| Exposure and additional validation, no native reads | Scroll / miss | Scroll |
| Same validation with diagnostic 300 ms lifetime | Scroll / miss | Scroll |
| Full native observation, no AXFocused setter | Scroll / miss | Scroll |
| Same observation plus AXFocused setter | Scroll / scroll | Scroll |
| Matched lifetime after observation/setter history | Scroll / miss | Not repeated |
| Restored original bytes and reloaded window | Scroll / miss | Scroll |

All successful Spaces move the image from zero to 441 px. Misses leave it at
zero and deliver the trusted Space pair to the originating workbench BODY.
The image remains loaded at 400 × 2400, 100% zoom, with unchanged viewport and
no new terminal bytes. Before/after Space retains the same image execution
context; each cohort's two hidden trials have different context identities.
Hiding destroys the sampled content and showing recreates it here. This is not
an additional close/reopen experiment.

Two separate restored-original controls also scroll: native Focus Active Editor
Group on the selected image, and native Previous Editor in Group from the text
tab. Their exact command IDs and settlement are recorded separately from overlay
delivery. The [manifest](custom-bounded-handoff-evidence/trials.json) names all
21 trials; [verification](custom-bounded-handoff-evidence/verification.json)
contains each result and its native counts.

## What the comparison establishes

[native.swift](custom-bounded-handoff-evidence/native.swift) is one binary with
four control modes. All native arms share identical companion
bytes and the same ready/validate/done/finished exchange:

- `validate` sets AXManualAccessibility and asks for the additional public-layout
  validation. It performs no native enumeration, focus read or AXFocused setter.
- `matched` does the same, holding approximately 150 ms before validation and
  the remaining time afterward to match a 300 ms observation lifetime. This is
  a deliberately fixed diagnostic control, not a proposed readiness mechanism.
- `observe` resolves the invocation marker, native window, public tab strip and
  linked image, validates again with the companion, resolves again and reads
  AXFocused. It never sets that attribute.
- `focus` follows that same observation path and calls AXFocused once.

The repeated hidden observation miss reads AXFocused as false, completes in
211.011 ms and uses 5,335 reads. The repeated hidden setter pass also reads false,
completes in 211.410 ms and uses 5,293 reads; the setter returns success and the
subsequent trusted Space scrolls the image. The other observation/setter trials
read true. This supplies the missing no-setter counterexample and a corresponding
effective action, rather than inferring keyboard focus from the attribute alone.

The cohorts are sequential, not randomized counterfactuals on one document.
Neither the first passing trial after a cohort change nor accumulated accessibility
exposure guarantees later delivery: the restored-original and post-observation
timed controls still miss on their second recreated hidden image. The results
do not identify every internal focus transition or prove that native reads never
affect focus. They reject reliable substitution by the tested no-setter controls.

Code remains PID 710. Its window reloads when installing the experimental
companion and restoring the original; it does not reload between native arms.
Modaliser restarts for each Scheme argument/configuration change. Supervised
process records bind the helper's parent to the actual live Modaliser process.
Code receives no new Accessibility grant. The passive CDP sampler reads state
and records trusted events without dispatching focus, keys, scrolling or pauses;
this is not observer-free measurement. Original hidden misses remain observable
with it attached. Original source maps remain unchanged and do not describe the
experimental JavaScript edits.

## Limits and reproduction

The helper retains experimental guards of 12,000 reads, 1,500 nodes, depth 50,
five seconds before starting another native read and a 30-second frame guard.
These are inherited experiment limits, not measured production budgets. A guard
does not settle an outstanding call. The 300 ms diagnostic hold is independent
of command completion and the existing 100 ms post-command API-progress window.
The retained per-trial counts and durations describe this fixture only.

The actual activation/host carrier is still the serial helper experiment. It
does not establish issuance order before connection, bounded concurrent launches,
cancellation at dispatch, the full latest-waiting lifecycle or wider layouts.
The remaining design must retain pending-call ownership and reject stale work
without introducing persistence or crash-recovery machinery. Browser reading,
notebook scope, provider loading and final versioned installation retain their
separate owners.

Run `node docs/research/custom-bounded-handoff-evidence/check.mjs` for the offline
qualification. It checks the named cohorts, identities, trusted events, unchanged
subjects, actual child/helper/worker settlement, native arm distinctions and
mutation controls, without launching a GUI. The [review record](custom-bounded-handoff-evidence/review.md)
describes the three verifier gaps found and their executable corrections.

For a fresh GUI comparison, use a new owned TestAnyware clone and the retained
guest setup from the [serial experiment](custom-native-overlay-proof.md).
The [action ledger](custom-bounded-handoff-evidence/actions.jsonl) names every
upload and command, always pinned to `custom-bounded-k118`;
[switch-arm.mjs](custom-bounded-handoff-evidence/switch-arm.mjs) performs the
guest configuration/reload changes and requires actual setup completion records.
The standalone helper's [build record](custom-bounded-handoff-evidence/build-verification.json)
matches a deterministic rebuild with the same output basename to the exercised
binary. [Expected subjects](custom-bounded-handoff-evidence/subjects.json) derive
from the earlier original inventory and explicitly hashed replacements, not the
trial snapshots themselves. Named input inventories bracket the qualified run;
bundle inventories bracket the final offline check.

Six attempts are [excluded](custom-bounded-handoff-evidence/exclusions.json):
two ran while Modaliser was absent after the permission relaunch, one overlapped
a configuration change, and three followed an incomplete restore. Their raw
captures and failed setup calls remain available. F11 triggered the guest's
Show Desktop during setup, so the fixture uses F12 to pin tabs before qualification.
An outer TestAnyware timeout is never counted as child completion; the verifier
requires the child's status, matching invocation and observation times.

The [stop record](custom-bounded-handoff-evidence/clone-stop.json) confirms that
only the owned clone was stopped. This comparison changes the design evidence,
not the delivery status of the editor-selection work.
