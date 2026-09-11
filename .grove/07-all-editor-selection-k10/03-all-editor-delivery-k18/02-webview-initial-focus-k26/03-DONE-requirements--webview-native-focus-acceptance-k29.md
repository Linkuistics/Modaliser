# webview-native-focus-acceptance-k29


## Goal
Obtain the human's explicit choice about the native release-notes webview focus
limitation before delivery treats webview keyboard focus as accepted.



## Context
Read docs/research/webview-focus-recovery.md and webview-initial-focus.md.
k28 traced a native recreation failure: initial focus precedes iframe URL
assignment, delayed focus is suppressed after the workbench body becomes active,
and inner promotion sees saved wasFocused false. Native group focus later on
the already-visible webview works. Original-byte controls fail without CDP.
No supported automatic readiness/recovery protocol was established through the
public Tab API. At the k28 handoff, no production change or native-focus
exception had been accepted; the human's subsequent answer is recorded below.

## Done when
- Ask the human to choose between accepting the observed native limitation for
  release notes while continuing delivery, and retaining immediate inner keyboard
  focus as a blocking criterion pending a supported remedy. Explain the practical
  effect: the right tab is selected, but its contents may need a later explicit
  native focus action before keys reach them. Do not infer acceptance from the
  earlier group/slot/name race agreement.
- Recommend the bounded native-behavior acceptance rather than delays, DOM
  manipulation or patching VSCode, while making clear that this changes the
  current keyboard-focus criterion and only the human can choose it.
- Record the human's actual answer in the current-state spec and brief chain;
  scope any exception precisely. If the requirement remains, name and cut the
  concrete next work or stop if its owner/scope cannot be established. Do not
  cycle another identical diagnosis without a new recovery hypothesis.
- Keep fresh companion identity, host installation and the rest of the acceptance
  matrix with k25. No GUI is needed for the scope decision; any new GUI work must
  own a fresh TestAnyware clone and stop it.

## Notes

## Decisions (running log)

The only unresolved requirement is the human's acceptance treatment of the
recorded release-notes focus limitation. The full grilling threshold is not met.
k27/k28 already supply the isolated overlay/native-navigation, keyboard and
original-byte controls; this scope decision needs no additional GUI run or
runtime change. The proposed seam remains the actual overlay in an owned
TestAnyware clone, with native-navigation controls and discriminating keyboard
probes. Fresh companion identity, final-byte acceptance and host delivery remain
with k25.

2026-09-12 — The human answered the proposed acceptance and verification scope:
"Accept this release-notes limitation and continue delivery (Recommended)".
The accepted exception covers the observed native loss of immediate inner
keyboard focus when VSCode creates or recreates its built-in Release Notes
webview. The correct saved group/slot/name must still be selected; the contents
may need a later explicit native Focus Active Editor Group action before they
receive keys. This exception does not extend to other webviews, other editor
types or the VisualJJ sidebar, and it is independent of the earlier race
agreement. The isolated TestAnyware overlay/native-navigation and keyboard-probe
controls in the question remain the agreed acceptance seam. No automatic retry,
delay, DOM manipulation or VSCode patch is part of this decision. Record the
exception in the existing current-state spec and brief chain; k25 retains the
fresh version, final-byte verification and host installation.
