# custom-native-opening-retirement-k71

**Reviews:** custom-native-opening-retirement-k70

## Goal
Adversarially inspect the opening retirement contract and its bounded evidence
before custom-native-storage-recovery-k67 consumes it.

## Context
Find the producer commit by its stable handle and compare its diff with the
current candidate transaction spec, parent window-parts spec, glossary and model
handoff. Read the 34 named opening traces, 12 mutation controls, sampled witness
counts and input identities. The earlier worker/lifecycle abstractions remain
unchanged and are not composed with this one. No in-session reviewer was spent.

## Done when
- Contest the distinction between synchronized live no-send evidence, a valid
  partial durable reservation after predecessor exclusion, and Full after a
  crash. Try reserve/bind completion after expiry, lost acceptance, a begin
  delivered after local retirement, and attachment buffered before cancellation.
- Check whether local retirement can forget an activation capable of navigation,
  fabricate a receipt obligation, release another active owner's slot, or allow
  a late callback/write to change a successor. Include the accepted-but-unattached
  active and waiting slots and the two-stream/16-slot limits.
- Check each atomic storage requirement for k67: expected key/phase, pending
  write ownership, complete-tuple-before-attachment, local retirement versus
  reclamation, failure at each boundary and recovery after a partial commit.
  Do not credit model storage commits or predecessor exclusion as platform proof.
- Read the actual test predicates and mutation targets; contest false greens,
  hidden full-tuple/queue assumptions and the stated model exclusions. Distinguish
  deterministic interruption evidence from sampled state witnesses.
- Check that k67 and k57 carry concrete storage/runtime obligations and that
  k62's native-effect/executor exclusion and k63's command-drain work stay live.
  No shipping protocol, automatic keyboard effect or implementation plan is
  established here.
- Produce findings only, anchored to the producer/current artifact. If integration
  is needed, insert its same-stem leaf before the first live sibling so k67
  cannot consume findings without triage.

## Notes
Use the review-design discipline. This review precedes storage consumption by
explicit producer mandate; do not add a competing in-session reviewer or fixes.
