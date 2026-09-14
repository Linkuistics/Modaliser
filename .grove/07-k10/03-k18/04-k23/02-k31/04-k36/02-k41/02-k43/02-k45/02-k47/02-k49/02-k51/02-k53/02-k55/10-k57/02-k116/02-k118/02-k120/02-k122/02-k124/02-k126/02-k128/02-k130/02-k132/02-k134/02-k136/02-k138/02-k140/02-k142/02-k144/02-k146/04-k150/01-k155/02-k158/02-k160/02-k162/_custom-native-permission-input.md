# custom-native-permission-input-k162 — brief


## Goal
Resolve ordinary keyboard availability during actual Accessibility denial,
using the permission-first stimulus and terminal controls qualified by k161.


## Context
Consume custom-native-permission-stimulus-k161 and its durable report and
immutable diagnostic subject: docs/research/custom-native-permission-revocation.md
and docs/research/custom-permission-revocation-evidence/subject.json. k159
observed alternating printable/arrow loss;
k161 establishes focus before revocation and separates Settings departure from
permission loss. The diagnostic trust/AX sample observes only; it does not
repair source authority.

## Done when
- Discriminate event capture/dispatch, reinjection, guest input transport and
  target focus with the smallest exact experiment. Do not infer the cause from
  missing terminal bytes or treat a requested F8 as proof it ran.
- Qualify a bounded experimental remedy or supported refusal that preserves
  ordinary printable and arrow input during denial, without automatic restart,
  effects from stale selections, or changes to the live-state contract.
- Demonstrate granted/denied/restored input and an actual painted-overlay image
  selection with a trusted keyboard effect after explicit fresh retry. Preserve
  no-origin notice departure and expiry semantics and retained-return ownership.
- Use a new owned pinned guest and stop it. Freeze exact build and runtime inputs
  including sys before the final cohort, retain controls/exclusions and a verifier,
  and update the durable report/spec. Pass the qualified candidate and any
  remaining lifecycle obligations to custom-native-permission-retention-k163.

## Notes

This is experimental design work; do not silently ship a keyboard-capture fix.
The source-authority gap remains k163's work. No host GUI/permissions/install.
The helper readback may lag its press return; complete output after a launcher
timeout proves those returned reads, not helper process exit. Compare receipt
and AX/CDP timestamps only within their respective host and guest clocks.
Keep the nonce-based capture and five rejected oracle counterexamples.

## Decomposition decision

custom-native-permission-suspension-k164 establishes the active-tap diagnosis
and settled suspension behavior, with immutable positive controls and two
first-event counterexamples. Both returning the current event and forwarding it
through the callback proxy lose the first q when denial is observed in that
callback. custom-native-permission-transition-k165 owns this precise remaining
input boundary. No original Done when above is waived; k162 remains live and
must close before custom-native-permission-retention-k163. Source authority and
held native work remain that later leaf's work.
