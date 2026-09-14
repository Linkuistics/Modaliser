# custom-native-permission-transition-k165

## Goal

Resolve the first ordinary key lost when actual Accessibility denial reaches an
active event tap before suspension, then complete k162's full input contract.

## Context

Consume custom-native-permission-suspension-k164 and
docs/research/custom-native-permission-input.md, including every exclusion.
The source manifest and controls are under
docs/research/custom-permission-input-evidence/: subject.json,
pilot-edge.json/pilot-edge-check.json and proxy-edge.json/proxy-edge-check.json.
Preserve that evidence directory; copy/adapt its source, build paths and VM pin
into a new experiment directory before driving a new owned guest.
The exact first q enters the tap and is returned unchanged, yet is lost; disabling
the tap restores the later arrow/printable input. Immediate CGEvent.tapPostEvent
with the callback proxy and nil return also loses q. This is not evidence that
all possible native paths fail. Settled input succeeds in the candidate, but
faster polling and a post-switch sleep do not close this transition gap.

## Done when

- Establish a supported capture/ordinary-input design or explicit supported
  refusal that covers the immediate transition without losing or duplicating
  ordinary keys, replaying stale buffered keys/selections, or automatic restart.
  Investigate a precise next hypothesis; avoid a broad keyboard rewrite or an
  undocumented-API assumption without evidence. Preserve real input timing.
- If the existing default event-tap contract cannot support the requirement,
  make that design conflict explicit and resolve the permitted product behavior;
  do not re-label settled input as full availability or silently relax the parent.
- Reconcile every original k162 Done when, including fresh actual painted image
  keyboard retry, notice departure/expiry and retained-return ownership.
- Use a new owned pinned guest and stop it. Freeze build and runtime inputs
  including sys before final measurements; keep nonce capture, five rejected
  oracle counterexamples, first-event controls, complete identities and verifier.
- Update the report/spec, close k162 only when all its obligations hold, and pass
  the qualified candidate to custom-native-permission-retention-k163. That leaf
  still owns source authority and held native work; do not absorb those tasks.

## Notes

The k164 candidate is experimental, not shipped. Permission sampling uses the
calling Modaliser process. A real Settings press/readback, a fixture command,
application departure and OS return are separate facts. Compare clocks only
within their domains. No host GUI/permission/install and no recovery subsystem.
