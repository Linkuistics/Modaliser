# custom-native-permission-transition-k165 — brief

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

## Decisions (running log)

- Adopt the mandated design and all k162 completion conditions. Tier 2 graph
  verification is available for Users-antony-Development-Modaliser at full
  generation 2026-09-14T17:47:09Z. Checked capture and measurement paths have
  matching metadata with no recorded gap; callback closure relationships require
  exact source. The jj working copy starts empty at k164.
- Own and explicitly pin TestAnyware guest custom-permission-transition-k165.
  Copy the predecessor source and drivers into a new evidence directory. Keep
  source authority and held native work with k163; no production capture change,
  host permission or installation is part of this experiment.
- Preserve the first-key suspension and callback-proxy failures. First compare
  the unchanged active-filter contract at the documented annotated-session tap
  location, changing only event placement. If that fails, a passive-listener
  control can distinguish modifiable capture from observation, but cannot by
  itself replace modal suppression. Faster permission polling is not a remedy
  for every transition schedule. Native runtime evidence is the primary test.
- The annotated-session active-filter control loses the first q when its
  callback observes denial, while subsequent Down/x/Up arrive. Its complete
  physical receipts, fresh false trust/apiDisabled, unchanged terminal focus
  and bounded tap interval are retained. Reject event placement as the remedy.
  Next change only the annotated tap's option to a passive listener; its ignored
  callback return is a discrimination control, not adoption of a modal input
  path that cannot suppress keys.
- The passive pilot delivers q/Down/x/Up, but suspension precedes its key callbacks;
  it is not the failing callback-first schedule. Apple's documented passive
  listener cannot honor suppression, so it is not a drop-in modal remedy.
- Decompose the oversized leaf at the verified tap-boundary seam. The first
  child owns the annotated active-filter counterexample, qualified passive
  control, frozen evidence and report. A separate design child tests whether
  independent Input Monitoring consent preserves the active tap's ordinary
  event delivery when Accessibility alone is revoked. Final input acceptance
  remains a distinct child; no parent requirement or k163 responsibility changes.

## Decomposition

custom-native-permission-tap-boundary-k166 rejects annotated active placement as
an ordinary-input remedy and qualifies the passive comparison. It owns only
those experiments, their source/runtime provenance, exclusions and verifier.
custom-native-permission-listen-consent-k167 tests independent Input Monitoring
consent and resolves the immediate-transition mechanism or explicit product
conflict. custom-native-permission-input-acceptance-k168 then checks every k162
and k165 acceptance condition on the selected supported design. These are
ordered dependencies, not permission to close the parent after a control passes.

## Established boundary

The k166 frozen comparison again loses q at the annotated active filter, while
an annotated passive listener delivers q in a callback-first schedule. The
passive pilot instead suspended earlier. Passive observation is not the modal
suppression contract. Independent Input Monitoring consent is still unmeasured.
The durable report carries the exact provenance, exclusions and post-measurement
oracle correction. Every original completion condition above remains binding.
