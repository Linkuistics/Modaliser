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
  ordinary printable and arrow input during settled denial, with the explicitly
  accepted live-transition exception below. Preserve no duplication, no effects
  from stale selections and the live-state contract; no automatic restart remedy
  or extra permission requirement is adopted.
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
input boundary. The human explicitly accepted k167's live-transition limitation:
input can be lost during a live permission change; observing loss suspends
capture, discards stale modal input and cancels future authority, with a fresh
explicit retry after restoration. This is the sole exception to loss-free input
acceptance, not permission for duplication or stale replay, a polling deadline,
or a bound on lost keys. See docs/adr/live-permission-changes-may-lose-input.md
and docs/research/custom-native-permission-listen-consent.md.

custom-native-permission-input-acceptance-k168 now satisfies settled granted/denied/
restored input, input before observed-loss suspension under this boundary, fresh
painted-image retry, notice lifetime and matched normal actual-return preservation.
The full condition-by-condition reconciliation is in
docs/research/custom-native-permission-input-acceptance.md. All exact inputs and
attempts are retained, the canonical offline oracle passes, and the owned guest
is stopped. This closes custom-native-permission-input-k162 and
custom-native-permission-transition-k165. Source authority and held native work
remain custom-native-permission-retention-k163's work.
