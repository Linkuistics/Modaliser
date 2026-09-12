# editor-group-acceptance-k24


## Goal
Establish group identity, saved-slot refusal and native preview/focus behavior
through the real overlay in an owned testanyware clone.



## Context
Consume editor-overlay-acceptance-k22 and provider-editor-acceptance-k23,
including their fixture setup and any adapter fixes. Follow the current spec.

## Done when
- Verify duplicate resources with revealIfOpen enabled and disabled, reordered
  groups, an empty group and more than eight groups, repeated selection,
  closed targets, and changed tab order/name after overlay discovery.
- Verify initiating-window behavior with another editor window; the current
  contract accepts best-effort races and same-name replacement.
- Observe actual keyboard focus, saved group/slot/name and absence of unwanted
  resource reopening, tab moves or newly created groups. Measure traversal
  latency and observation-window adequacy.
- Test ordinary preview preservation with the spec's replacement control before
  and after selection. Record transient-preview normalization with previews
  disabled and native group restoration separately.
- Fix failures, rerun relevant checks, retain reproducible evidence and stop
  only the owned clone. Leave host installation to k25.

## Notes
