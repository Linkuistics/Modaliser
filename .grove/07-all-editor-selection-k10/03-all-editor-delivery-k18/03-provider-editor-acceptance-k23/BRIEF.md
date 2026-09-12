# provider-editor-acceptance-k23 — brief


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

The human explicitly permits moving the mouse and clicking when focusing editor
panels if that fixes keyboard focus. This applies to the production focus remedy,
not merely a test control. Keep GUI experiments inside owned TestAnyware clones;
it does not authorize driving the host desktop for acceptance testing.

The first child records the baseline. `provider-editor-focus-k31` owns resolving
the observed focus failures, including the permitted pointer/click approach;
`provider-loading-observation-k32` owns measured provider-loading/command/API
timing and final provider acceptance after that remedy. Neither selection-only
success nor a manually clicked control closes keyboard-focus delivery.

## Decisions (running log)

Use the owned, explicitly pinned TestAnyware clone `provider-editor-k23` and
the k22 app archive with a freshly compiled source companion. Keep host delivery
with k25. Graph startup failed with the incompatible active-generation error;
no project/generation/coverage was established, so use bounded source reads.

The installed VSCode manifests contribute built-in image custom editors and
the Jupyter notebook serializer. Prefer these real shipped providers to a fake
tab fixture; record actual public API input classes with the existing read-only
observer. Unknown coverage remains unavailable unless a real input is observed.

The notebook passes selection and cell keyboard focus. The notebook diff selects
the correct slot but leaves keyboard input in the terminal (Shift-Right writes
an escape-sequence suffix; the subsequent DOM probe identifies the terminal
textarea). This is a new failure outside the Release Notes exception. Decompose:
this session establishes the provider baseline and native controls; subsequent
children resolve focus failures and measure provider loading against the
post-command observation window before provider acceptance can close.

k31 now decomposes at the target/selection-completion boundary established in
`docs/research/provider-focus-diagnosis.md`: k33 records the empty upstream focus
method and isolated native reproduction; k34 resolves the remedy design, k35
implements notebook-diff overlay focus, and k36 delivers discriminating custom
keyboard acceptance. The provider-focus requirement remains open.
