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
public Tab API, and no production change or native-focus exception was accepted.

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
