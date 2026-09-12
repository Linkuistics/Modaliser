# custom-native-execution-k54


## Goal
Establish the native execution context the custom-image activation handoff can
use, with identical-helper controls from the actual companion and Modaliser
overlay. Record the resulting execution-locus constraint in the current spec.



## Context
Read `docs/research/custom-native-execution.md` and its retained evidence.
Earlier native focus/association controls ran through the guest agent; they do
not establish the extension-host permission context.

## Done when
- Actual-companion, actual-overlay and agent controls distinguish native trust
  and a real accessibility read, with repeated samples and process attribution.
- Retain original and diagnostic input identities, per-path before/after byte
  inventories, the permission prompt/outcome and reproducible setup.
- The current spec separates this execution constraint from request ownership,
  target binding, native focus and automatic keyboard acceptance.
- Verification checks the evidence and has discriminating mutation controls.
  Stop only the owned clone; leave the remaining transaction design live.

## Notes
No native focus action or custom acceptance is delivered by this leaf. Its
read-only helper can cause the OS to prompt for Code accessibility permission;
that prompt is denied in the owned guest. The existing ADR set remains current.

## Decisions (running log)

- Use the same native helper bytes in three actual execution contexts. Two
  companion children return untrusted/API-disabled; two agent reads and two
  Modaliser-overlay reads succeed. Process attribution identifies the companion
  host and actual Modaliser parents. The overlay hook runs before notification,
  so this is no selection-completion or keyboard-focus proof.
- Keep native execution in Modaliser's authorized context and selector/lifecycle
  ownership in the companion. Preserve the request-owned transaction as k55
  instead of turning the diagnostic hook or files into a transport. No ADR or
  implementation planning is earned by this observation.
- Six final samples, fourteen discriminating mutations and per-path host/guest byte
  inventories pass the retained verifier. Generated and installed inputs agree;
  the activation adapter stays unchanged. The owned clone is stopped.
- The single in-session adversarial review found a valid, actionable gap: the
  verifier digested but did not validate the action ledger, and accepted a
  contradictory agent parent.
  Reproduced the missing-ledger failure before the fix. The verifier now binds
  samples to successful commands/keypresses in the owned VM, rejects failed or
  timed-out launches and contradictory attribution, and checks saved brackets.
  The report explicitly limits cross-clock correlation and unknown agent-parent
  identity. The executable mutation seam conclusively covers this finding;
  no second review or unresolved-finding leaf is needed.
