# editor-group-acceptance-k24


## Goal
Establish group identity, saved-slot refusal and native preview/focus behavior
through the real overlay in an owned testanyware clone.



## Context
Consume editor-overlay-acceptance-k22 and provider-editor-acceptance-k23,
including their fixture setup and any adapter fixes. Follow the current spec.
Consume `docs/research/integrated-browser-focus.md`: real Integrated Browser
page scrolling passes in one group/window, with no production change. This leaf
owns the remaining browser split-group/window ownership checks as part of its
existing matrix; k25 repeats the three browser overlay cases on final bytes.

## Done when
- Verify duplicate resources with revealIfOpen enabled and disabled, reordered
  groups, an empty group and more than eight groups, repeated selection,
  closed targets, and changed tab order/name after overlay discovery.
- Verify initiating-window behavior with another editor window; the current
  contract accepts best-effort races and same-name replacement.
  Include the actual Integrated Browser in split groups and owning-window checks,
  with ordinary page arrow-key scrolling after selection.
- Observe actual keyboard focus, saved group/slot/name and absence of unwanted
  resource reopening, tab moves or newly created groups. Measure traversal
  latency and observation-window adequacy.
  Prove terminal starting focus with fresh input and an arrow negative control;
  a selected tab or unchanged old terminal marker does not prove key routing.
- Test ordinary preview preservation with the spec's replacement control before
  and after selection. Record transient-preview normalization with previews
  disabled and native group restoration separately.
- Fix failures, rerun relevant checks, retain reproducible evidence and stop
  only the owned clone. Leave host installation to k25.

## Notes
