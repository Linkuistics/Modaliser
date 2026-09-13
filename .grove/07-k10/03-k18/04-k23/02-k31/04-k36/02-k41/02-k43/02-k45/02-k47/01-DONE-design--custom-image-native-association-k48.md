# custom-image-native-association-k48


## Goal
Establish the supported native relationship between an editor's placeholder
and its detached image content, independently of a companion-to-native binding.

## Context
Consume `docs/research/custom-image-native-target.md`. Its native focus control
is effective but its single-image filter does not identify a group. The current
session discovered `AXLinkedUIElements` from the native editor placeholder to
the detached webview; pinned Code source creates that accessibility relation.

## Done when
- Retain native relationship samples for duplicate image resources in split
  groups, hidden/selected content, replacement and another native window.
- Verify relationship endpoints and native window ownership, with exact peer
  readings retained as correlated observations rather than an implemented join.
- Document the native association and its limitations in the current spec and
  durable evidence. Keep public-group identity, peer/window rendezvous and
  automatic keyboard delivery with the following design leaf.
- Verify the evidence with discriminating controls, preserve named inputs and
  stop only the owned `custom-peer-k47` clone.

## Notes
No production focus action or wire method is added. The native relationship
does not establish focus readiness or keyboard delivery. No custom waiver.

## Decisions (running log)

- Two identical image resources in split groups expose distinct linked native
  webviews. Hiding the right image removes its exposed association; selecting it
  through the actual overlay exposes it again. Follow the native relation for
  this part of the design; do not choose a webview by image title or rectangle.
- Native association is independently verifiable, while public-group and
  peer/window binding remain unimplemented. Preserve the original k47 goal in
  its node and place that remaining end-to-end design in k49. No implementation
  planning is earned by target discovery alone.
- The first recreation key attempt did not close the image. Later confirmed
  close/reopen API records precede two completed native window samples showing
  the replacement target. The overlapping `reopened` sample and timed-out
  replacement captures are excluded. The modal window supplies a useful
  no-foreground-target control; its background links cannot substitute.
- Preserve four completed native samples, matching before/after companion
  responses (correlation only), and the timing/launcher qualifications in
  `docs/research/custom-image-native-association.md`. No focus setter or CDP
  connection was used in these measurements. No new ADR is warranted: the
  existing companion-listing and native-seam decisions stand, and no shipping
  binding or lifecycle mechanism has been adopted.
- Verification: native probe compiles; the evidence verifier passes the four
  samples and rejects eleven deliberately corrupted controls. All 77 local and
  188 guest named input hashes match, including native probe byte identity.
  The retained stop result confirms only owned clone `custom-peer-k47` stopped.
  The current spec and ancestor briefs preserve the achieved association and
  k49's remaining complete end-to-end charter.
- One fresh-context adversarial reviewer reported one material finding:
  distinct linked wrapper nodes could resolve to the same image and pass the
  verifier. Classification: valid + actionable. Reproduced by changing the
  right link to native node 467, which shares content 471 with the left target;
  the new corruption test failed before the fix. Requiring unique resolved
  content makes that control pass with the full original evidence. No artifact
  or production redesign is needed, and the executable seam conclusively
  covers the fix, so no second review is requested. The one-review budget is
  spent; no other findings were reported.
