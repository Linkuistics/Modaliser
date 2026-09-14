# custom-native-permission-listen-consent-k167

## Goal

Determine whether independent Input Monitoring consent keeps the active tap's
ordinary event delivery available when Accessibility alone is revoked, and
resolve the immediate-transition design or the concrete product conflict.

## Context

Consume custom-native-permission-tap-boundary-k166 and the report
docs/research/custom-native-permission-transition.md, including exclusions.
Apple's CGPreflightListenEventAccess/CGRequestListenEventAccess and DTS thread
811443 establish a separate supported listen permission; they do not establish
that active filtering survives Accessibility revocation. k164's session default
and proxy paths and k166's annotated default lose callback-first q. The frozen passive
control delivers q in a callback-first schedule, but cannot supply modal
suppression; the earlier passive pilot suspended before q reached its callback.
Preserve all predecessor evidence; copy/adapt source and VM pin to a new owned
guest before mutation. Read the calling app's actual listen and AX state, not
only a Settings row or a helper's trust. No Input Monitoring grant has been
requested or measured by k166.

## Done when

- Test the precise permission hypothesis using documented APIs and an explicitly
  granted guest permission. Separate permission setup/relaunch from measured
  transition; no automatic restart may count as a remedy. Compare Accessibility
  alone with both permissions while keeping the active filter contract fixed.
- Preserve exact ordinary q/Down/x/Up, no duplication, callback/terminal/control
  timing, trusted physical input and matching target focus. A pass after early
  suspension is not callback-first evidence. Observe separate listen permission
  revocation too before proposing it as a general availability guarantee.
- If the existing native contract cannot satisfy the requirement, make the
  bounded evidence and permitted product choice explicit. Resolve any required
  product decision with the human; never silently relax k162, promise a polling
  deadline, or adopt a broad capture rewrite based on this one hypothesis.
- Freeze complete build/runtime inputs including sys, keep nonce captures and
  adversarial oracle controls, stop the new pinned VM and update the report/spec.
- Hand a qualified supported mechanism or explicitly agreed refusal to
  custom-native-permission-input-acceptance-k168. Source authority and held native
  work remain custom-native-permission-retention-k163.

## Notes

This is experimental design work. No production deployment, host permission,
host GUI or installed-app change. If this bounded hypothesis reveals an unrelated
new concern, externalize it under Grove rather than absorbing the next subtree.
