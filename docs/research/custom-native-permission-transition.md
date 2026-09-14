# Native permission transition: active and passive taps

Moving the existing active filter to the annotated session location does not
resolve the first ordinary key lost after Accessibility revocation. The frozen
run again loses q when that key's callback observes denial. A passive listener
delivers q in a callback-first run, but it does not provide the modal input
filtering contract. Neither result qualifies a complete keyboard remedy.

This is the bounded tap comparison from custom-native-permission-tap-boundary-k166,
under custom-native-permission-transition-k165. The full input contract remains
open. Independent Input Monitoring consent is the next precise experiment in
k167; k168 owns complete input acceptance. Source authority and held native work
remain custom-native-permission-retention-k163.

## Subjects and method

The [predecessor](custom-native-permission-input.md) retains the session default
tap and callback-proxy first-key failures. Its evidence is unchanged. This
experiment owns a separate [source and evidence directory](custom-permission-transition-evidence/subject.json)
and the explicitly pinned TestAnyware guest `custom-permission-transition-k165`.
No host GUI, permission or installed application was changed.

The annotated subject changes only `cgSessionEventTap` to
`cgAnnotatedSessionEventTap` in the predecessor's capture source. The passive
subject changes only `defaultTap` to `listenOnly` in that annotated source.
The capture gate, registry, input probe and keyboard library remain identical
to the predecessor. Source authority and retained-work helpers are inherited.
The [source mapper](custom-permission-transition-evidence/subject.mjs) checks
the exact replacements against both compilation manifests, the original source
restoration, and signature-normalized compiled/deployed executable identities.
Both manifests retain the build driver's internal `candidate` variant name;
the subject manifest binds their separately archived annotated and passive bytes.

Apple documents [annotated session delivery](https://developer.apple.com/documentation/coregraphics/cgeventtaplocation/cgannotatedsessioneventtap)
as occurring after application-routing annotation, and distinguishes a
[passive listener](https://developer.apple.com/documentation/coregraphics/cgeventtapoptions/listenonly)
from the active filter's event modification/discard contract. The experiment
therefore tests placement first and observation versus filtering second. It
does not replace modal suppression with passive observation.

Each attempt focuses the actual Code terminal with F8 and then checks its
textarea, focused workbench and peer state in nonce-published captures. A trusted
helper presses the real Accessibility switch in the background and reads it
back while Code remains foreground. Immediately after that helper call returns,
the driver submits q, Down, x and Up, with paired key-down/key-up receipts and
no deliberate permission-settling delay. It records the calling Modaliser
process's false trust and AX `apiDisabled` result, bounded native event samples,
terminal bytes, trusted target events, and actual permission restoration.

Input receipts use the host clock. Helper and native journal times use guest
seconds; terminal and workbench records use guest milliseconds. The verifier
converts only between the two guest units. A native event's timestamp is used
as its identity, not compared with a wall-clock epoch. None of the observed
delays is a promised permission-detection deadline.

## Results

| Observation | First q callback before suspension | Terminal input | Interpretation |
| --- | --- | --- | --- |
| `annotated-first` pilot | Yes | Down, x, Up | Placement alone still loses q |
| `passive-bound` pilot | No | q, Down, x, Up | Earlier suspension; not the critical schedule |
| `passive-final` frozen | Yes | q, Down, x, Up | Passive observation preserves q in this schedule |
| `annotated-final-a` frozen | Yes | Down, x, Up | Active annotated filter again loses q |

In the frozen active run, q enters the tap, permission suspension disables it,
and the callback takes the source's unchanged-event return path. There is no
dispatch of that q. The terminal and trusted target-event record contain neither
q key-down nor q key-up; the later three keys arrive exactly once. Suspension
is recorded 61.362 ms after the helper's press returns. Modaliser PID 1476 and
Code PID 792 retain their process identities throughout this arm.

The frozen passive run records q entering before suspension too, but all four
keys and their target key-up events arrive exactly once. Suspension is recorded
81.486 ms after the press returns. The terminal records q about 3.609 ms before
the suspension record: passive callback processing does not hold up target
delivery in this observation. Modaliser PID 1191 and Code PID 792 remain the
same throughout this arm. These are two separately prepared subjects, not a
process restart used to recover denied input.

Both denied observations still report the inherited source as ready. This is
the known authority defect, not a successful readiness guarantee. Neither arm
executes a new editor selection or resolves held-work lifecycle obligations.

## Provenance and verification

The [environment record](custom-permission-transition-evidence/environment.json)
pins guest macOS 26.5 (25F71), arm64, Code 1.137.0, host Swift 6.3.3 and
Xcode 26.6. Each arm has 3,264 guest input identities, equal before and after,
including the applications, companion, fixture, profile, helper, configuration
and all 93 per-user `sys` files. The retained
[runtime system snapshot](custom-permission-transition-evidence/runtime-sys/sys/README.md)
binds those guest files to local bytes. Its only difference from the
predecessor's system inventory is `.bundle-fingerprint`; the other 92 files
match. The companion's 42 files and the permission helper match the predecessor.
Eleven directly used local fixtures/configuration files also match the guest.

The [before](custom-permission-transition-evidence/measurement-before.json) and
[after](custom-permission-transition-evidence/measurement-after.json) manifests
contain the same 170 declared host measurement inputs. Guest inventory receipt
times bracket each arm, and PID/start-time/command records prove process
continuity. Executable normalization removes only the trailing code signature
and its two length fields; all remaining bytes match the respective compiled
subject. The owned guest was [stopped](custom-permission-transition-evidence/vm-stop.json).

Tier 2 [graph coverage](custom-permission-transition-evidence/graph-coverage.json)
is a best-effort discovery aid. The 63 untracked or excluded Scheme/resource and
metadata paths have [direct byte checks](custom-permission-transition-evidence/coverage-fallback.json);
no structural completeness claim depends on them.

One independent review found missing native-identity and chronology assertions,
target-input timing gaps, unbound guest fixtures and incomplete-attempt loss.
These were corrected before the freeze. The final driver records an attempt
before its first action and preserves a failure's phase and error. A separate
[offline fault injection](custom-permission-transition-evidence/attempt-check.json)
proves that failure remains recorded, its label cannot be reused, and no guest
action occurs. Only the declared passive attempt and first annotated attempt
were needed; neither failed to record an observation. A measured input loss is
retained as a counterexample rather than classified as an invalid attempt.

The successful callback-first passive run exposed one over-strict assertion in
the frozen verifier's negative-test group: reordering the callback and suspension
need not be rejected when the recording contains every key. The frozen verifier
is preserved byte-for-byte. The [offline analyzer](custom-permission-transition-evidence/analyze.mjs)
restricts that loss-specific group to recorded losses, runs the same evidence
assertions on both unchanged recordings, and records its two exact source
substitutions and hashes in [analysis.json](custom-permission-transition-evidence/analysis.json).
The second substitution supplies the evidence directory to a temporary analysis
module; it changes no check. No runtime measurement was rerun or rewritten to
make that negative test pass.

The [verified results](custom-permission-transition-evidence/verification.json)
reject nine passive and thirteen active counterexamples, including the inherited
five: missing input, incomplete key release, stale focus, reused publication and
contradictory trust journal. Additional controls reject missing native intervals,
missing terminal bytes, synthetic target input, target input before denial, and,
on the loss arm, false callback ordering, missing native identities and impossible
native timestamps. The chronology mutations update mirrored samples consistently
so they reach their intended checks.

Run the checks from the repository root:

```sh
node docs/research/custom-permission-transition-evidence/subject.mjs
node docs/research/custom-permission-transition-evidence/analyze.mjs
node --experimental-test-module-mocks docs/research/custom-permission-transition-evidence/attempt-check.mjs
```

The analyzer is the final verification entry point. `verify.mjs` remains the
frozen method, including the disclosed negative-test defect. The freeze files
describe the 170 inputs used during measurement; the analyzer was added afterward.
For another runtime experiment, copy the sources and change the VM and build
paths first. Do not overwrite these observations or drive a default guest.

## Exclusions and design limits

The first passive setup did not produce a usable keyboard sample. A later
attempt labelled `passive-valid` lacked an originating source; its permission
sample failed with `permission-sample-no-origin`, and its
[error journal](custom-permission-transition-evidence/excluded-passive-no-origin.json)
and partial capture remain excluded. The `passive-bound` pilot follows explicit
source preparation in a new setup process. Neither pilot is part of the frozen
cohort. Changing signed subjects required fresh guest consent setup; onboarding,
temporary missing journals and setup restarts do not count as recovery. Some
helper launcher calls time out with complete output; returned press/readback
facts do not prove helper process exit. The full action log retains these cases.

Reject annotated placement as the remedy for the existing active-filter
contract. The passive result distinguishes observation from filtering in this
bounded experiment; it neither qualifies modal key suppression nor proves that
every possible native capture design fails. There is no new product refusal or
relaxed availability promise here.

Apple's [listen-access API](https://developer.apple.com/documentation/coregraphics/cgpreflightlisteneventaccess())
and [DTS explanation](https://developer.apple.com/forums/thread/811443) identify
Input Monitoring as a separate permission for event observation. They do not
establish that this active filter keeps delivering keys after Accessibility is
revoked. No separate Input Monitoring grant or calling-app listen preflight was
measured here. The next experiment must compare those actual permissions and
the callback-first boundary, then resolve any concrete product conflict.

Full granted/denied/restored input acceptance, stale modal cleanup, a fresh
painted-image keyboard retry, notice departure/expiry and retained-return
ownership remain required on the selected supported design. The predecessor's
qualified checks are retained, not silently promoted to proof for a new design.
