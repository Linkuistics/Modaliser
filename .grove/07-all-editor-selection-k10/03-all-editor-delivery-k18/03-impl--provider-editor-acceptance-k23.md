# provider-editor-acceptance-k23


## Goal
Verify custom, notebook and notebook-diff editor selection through the actual
overlay in an owned testanyware clone.



## Context
Consume editor-overlay-acceptance-k22 and its durable evidence/setup. Read the
installed VSCode API/source before choosing real provider fixtures.

## Done when
- Real custom, notebook and notebook-diff tabs receive and execute overlay rows;
  record originating group/slot/name, final active tab, keyboard focus and
  provider-loading behavior against the 100 ms observation window.
- Exercise an unknown kind only when a real fixture exists; explicitly label
  unavailable/fake-only coverage. Do not claim every type from mocks.
- Fix reproducible failures and rerun affected automated and real checks.
- Record versions, immutable subjects, reproducible setup and evidence; stop
  only the clone this session owns. Leave host installation to k25.

## Notes
