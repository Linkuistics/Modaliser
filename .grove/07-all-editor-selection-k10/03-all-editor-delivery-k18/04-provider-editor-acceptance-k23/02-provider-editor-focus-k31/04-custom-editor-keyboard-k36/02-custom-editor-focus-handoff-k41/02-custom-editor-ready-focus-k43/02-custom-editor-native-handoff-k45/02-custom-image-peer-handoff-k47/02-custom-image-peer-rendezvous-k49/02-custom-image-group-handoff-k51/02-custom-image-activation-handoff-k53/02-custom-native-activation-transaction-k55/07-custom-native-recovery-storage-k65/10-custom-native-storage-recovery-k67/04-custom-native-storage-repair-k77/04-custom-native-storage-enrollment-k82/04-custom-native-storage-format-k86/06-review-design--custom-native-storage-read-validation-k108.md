# custom-native-storage-read-validation-k108

**Reviews:** custom-native-storage-read-validation-k95

## Goal
Contest the recovered-state fixed-format reader and its evidence before
custom-native-storage-allocation-k91 consumes the design.

## Context
Read the producer's commit by its stable handle and compare with current source.
The artifacts are the storage spec's decode/refusal contract, the encoding
research note's recovered-state reader section, and format_model.py,
test_read_validation.py, reader_source.json, verify_format.py and verification.json
under docs/research/custom-native-storage-encoding-evidence. The existing intact
1-KiB and codec/cache/receiver controls remain relevant. k83 and k91 carry the
explicit repair/resource handoffs; publication exclusion remains k87's.

## Done when
- Independently verify the source/runtime claim: the pinned header-value read
  recovers before page-size/envelope validation and schema loading, while the
  ceiling pragma loads schema before its cap takes effect. Contest the real
  hot-journal construction, original/crashed/recovered image observations, the
  simulated torn current header and the discriminating early-validation mutant.
- Contest the single read snapshot across shape and BLOB retrieval, raw-header
  buffering and descriptor lifetime, and the cooperating-writer controls.
  Neither read locking nor descriptor retention may become runtime/path
  exclusion or native worker-join evidence.
- Check the strict preflight refusal/repair boundary and its exact availability
  cost, including interrupted playback. Distinguish measured interruptions
  before recovery/after completed playback from the unmeasured inside-playback
  fault cases. No refusal may authorize an epoch reset or waive usable recovery.
- Verify report subjects, retained earlier case/control identities, observed
  main/journal hashes, runtime pinning and each new mutation's exact failure
  attribution. Identify material evidence gaps without treating unmeasured
  power-loss, peak allocation or native-adapter properties as established.
- Record actionable findings against the producer artifact. If integration is
  warranted, insert the same-stem integrate-review-design immediately before
  the first following live sibling (currently k91), carrying this review's
  handle. No allocation consumer should precede that integration.

## Notes
Inspection-only review; no competing in-session reviewer or producer fixes.
k91 retains every peak journal/pager/schema/original-and-seal bound, k87 retains
publication/runtime/callback/path exclusion, k83 boot and damaged-store policy,
and k62/k63/k55/k57 native/command/actual-runtime acceptance. No parent closes on
reader evidence, and no host database or GUI is a test fixture.
