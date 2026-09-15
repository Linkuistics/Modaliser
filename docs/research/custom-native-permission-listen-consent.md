# Active event filtering with independent listen consent

The frozen comparison does **not** qualify independent Input Monitoring consent
as a remedy for the first ordinary key lost when Accessibility is revoked. The
same annotated active filter loses callback-first `q` with Accessibility alone
and with both grants. In the latter case the separate listen grant remains
recorded, and the calling process still reports listen access. A separate run
delivers all keys after capture has already suspended; that is a different timing
case. This is bounded evidence on one guest, not proof that every native design
must fail.

The human has **accepted the permission-transition limitation** below for k168.
It permits input loss during live permission changes while retaining suspension,
stale-input cancellation and explicit retry. It adds no permission requirement.

## Subject and question

Task: `custom-native-permission-listen-consent-k167`. Evidence:
[custom-permission-listen-evidence](custom-permission-listen-evidence/).
Predecessors: [active suspension](custom-native-permission-input.md) and
[tap placement](custom-native-permission-transition.md). Their evidence is
unchanged.

The experiment retains `.cgAnnotatedSessionEventTap`, `.headInsertEventTap` and
`.defaultTap`, including modal suppression. It adds calling-process
`CGPreflightListenEventAccess` observations and a setup-only
`CGRequestListenEventAccess` command. It changes no shipping source.
[Apple DTS](https://developer.apple.com/forums/thread/811443) identifies supported
listen APIs and recommends testing permission behavior in a fresh VM. That does
not establish that an active filter will preserve its current event when AX
permission disappears. The local SDK's `CGEvent.h` distinguishes an active tap
from a passive listener whose callback return cannot suppress events.

Guest: macOS 26.5 (25F71), arm64; VS Code 1.137.0. VM:
`custom-permission-listen-k167`. All grants, dialogs, relaunches and GUI actions
occurred there. No host GUI, host permission or installed application changed.

## Frozen comparison

Every arm submits physical `q`, Down, `x`, Up, including key releases. The oracle
requires their exact terminal bytes and trusted target keydown/keyup sequence,
without duplicates, on the same active terminal element. It binds nonce runtime
captures, native event identities and ordered callback stages, foreground Code
PID, terminal token, editor group, source generation and calling-process AX
reads. Returning the same denied event is recorded separately from its receipt
by the target.

| Arm | Independent listen consent | First loss observation | Target input | App / Code PID |
| --- | --- | --- | --- | --- |
| `ax-only-final-a` | No entry | In `q` callback | Down, `x`, Up; `q` absent | 1832 / 828 |
| `both-final-a` | Granted throughout | Before `q` callback | All four, once | 2005 / 828 |
| `both-final-b` | Granted throughout | In `q` callback | Down, `x`, Up; `q` absent | 2005 / 828 |

All three observe AX trust false and `kAXErrorAPIDisabled` (-25211) for a real
window read in Modaliser, while listen preflight remains true. Both loss cases
contain `tap-entry → permission-suspended → permission-pass` for the same native
`q` event, with no dispatch of that event. The source-ready flag remains true;
that known source-authority defect belongs to k163 and is not accepted here.

The recorded loss observation follows the switch action return by 66.5 ms in the
Accessibility-only case and 15.6 ms in the both-granted counterexample. These are
observations, not polling deadlines or bounds on possible lost input. The
early-suspension run includes a completed helper result whose launcher times out
at five seconds before input begins; its first terminal input is consequently
4.797 seconds after suspension. It cannot establish immediate availability.

There is no relaunch within a measured transition. The both-granted app relaunch
is explicit setup after macOS's consent notice. Each arm restores AX in the same
process and records a fresh, journal-bound successful trust sample. No refused
action is retried automatically.

## Consent setup and exclusions

A listen preflight result is insufficient to distinguish separate consent:
it also reports true in the original Accessibility-only setup, with no Input
Monitoring entry. Modaliser was explicitly added through Settings for the
both-granted comparison, the authorization and relaunch notice were handled,
and the app was relaunched before its group inventory.

Setup exposed two measurement hazards. Settings can display a changed switch
while its password sheet is still pending. Reusing its deep-link panes also
failed to establish the class requested by the background helper: a nominal
listen-off attempt left listen granted while AX became denied. The report does
not infer consent class from a pane title or that helper's trust.

The final driver therefore reads **only this guest app's two TCC records**, using
nonce-published, read-only SQLite queries, alongside explicit Settings consent
and calling-app API observations. It verifies that AX changes and the separate
listen entry remains unchanged. This private diagnostic schema is an experiment
instrument, never a proposed application API or a way to modify permissions.
Settings was reopened into the intended pane and authorized during setup.

Separate authenticated Input Monitoring revocation was observed and committed:
[committed-listen-off.json](custom-permission-listen-evidence/committed-listen-off.json).
Its password and Quit & Reopen dialogs changed focus; this does not qualify
unchanged-focus input delivery at that transition. The running process continued
to report listen access after the stored grant became denied. An explicit denial
also caused this active-tap build to refuse startup on setup relaunch:
[startup observation](custom-permission-listen-evidence/explicit-listen-denial-startup.png).
Removing that entry through Settings restored the original Accessibility-only
setup. **Absent consent and explicit denial are distinct controls.**

Preserved pilots include `ax-only-pilot`, `both-pilot`, `both-pilot-b`,
`listen-pilot`, `ax-only-check`, and the corrected `ax-baseline-probe`. The first
three lack the final consent/element-identity bindings; they are exploratory
observations. `listen-pilot` fails before physical input because its requested
switch state is not established. `ax-only-check` fails before physical input
because its consent setup did not complete. Further setup failures, short clicks,
pending dialogs, missing executable mode, launch attempts and completed-output
launcher timeouts remain in `actions.jsonl`; none is a successful input arm.

## Provenance and verification

[verification.json](custom-permission-listen-evidence/verification.json) passes
for all three frozen arms, with no final-arm exclusions. The declared maximum is
three attempts per consent group, stopping on a callback-first result; unused
arms were not run. All attempted final arms are accounted for.

- 2,592 frozen host inputs match before, after and offline verification. These
  include complete original Swift sources, dependency checkout inputs, build
  manifests, every injected source, the helper, driver, fixtures and runtime sys.
- Both groups retain 3,264 guest file hashes, identical before and after each
  group, including all 93 per-user sys files and its bundle fingerprint. Runtime
  sys is retained locally. The companion build matches the predecessor.
- The compiled and guest executables match across 22,694,224 bytes after narrowly
  normalizing only the trailing signature and its two length fields. The build
  recipe restores original shipping source bytes, and verification checks them.
- App and Code PID, command and process start time match across each group.
- The oracle rejects 21 corruptions for each callback-first loss and 17 for the
  early-suspension observation: 59 rejected mutations in total. They include stale
  restoration, missing consent/listen evidence, changed terminal or element,
  synthetic or missing input, lost native sequence and false callback ordering.
- Offline action fault injection retains the successful switch and key-down
  prefix when key-up fails, rejects label reuse, and performs zero guest actions.
  The native helper emits its entered/returned action and read prefixes so a
  later failure does not erase earlier observations.

Recheck from the repository root:

```sh
node docs/research/custom-permission-listen-evidence/verify.mjs
node --experimental-test-module-mocks docs/research/custom-permission-listen-evidence/attempt-check.mjs
```

One adversarial reviewer was used. Reproduced findings and their disposition are
recorded in `review-before-fixes.json`, `review-after-fixes.json`, the retained
pilot instruments and the final counterexample checks. No second reviewer or
shipping implementation was introduced.

## Product decision and handoff

**Accepted boundary:** ordinary input is not guaranteed
during a live macOS permission transition. Once loss is observed, suspend
capture, discard stale modal input and cancel future authority; restoring
permission requires a fresh explicit retry. Do not request extra Input
Monitoring consent as a remedy for this gap. Do not promise a maximum number of
lost keys, a polling deadline or an automatic restart remedy.

This explicitly replaces loss-free acceptance only during live permission
transitions. Settled granted, denied and restored ordinary input must still
arrive without loss or duplication. The transition exception permits neither
duplicate delivery nor stale buffered keys or selections taking effect later.
The decision is retained in
[Live permission changes may lose input](../adr/live-permission-changes-may-lose-input.md),
including why extra listen consent is not a remedy and what would reopen the
stronger guarantee. No broader capture architecture is selected by this result.

The later [input acceptance experiment](custom-native-permission-input-acceptance.md)
consumes this agreed boundary and completes k168, including input before
observed-loss suspension, fresh painted-image retry, notice lifetime and normal
return matching. k162 and k165 close under the explicit transition exception.
`custom-native-permission-retention-k163` still owns source authority and held
native calls, including preserving actually outstanding work until return.
There is no crash-recovery or persistence work in this decision.

The owned VM is stopped: [stop receipt](custom-permission-listen-evidence/vm-stop.json)
and [subsequent VM inventory](custom-permission-listen-evidence/vm-list-after.json).
The latter contains only the three golden images, with no running guest.
