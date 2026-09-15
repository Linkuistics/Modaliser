# custom-native-permission-large-metadata-k234

## Goal
Resolve the concrete k232 compiler resource-fork limit with a bounded native
reader and actual consuming metadata freeze, preserving frozen predecessors.

## Done when
A native-digest reader and consumer read the full actual Clang resource fork,
verify its independent digest and length, and reject changed, missing, late and
omitted metadata through the consuming interface. Retain runnable immutable
receipts with exact build/header inputs and before/after evidence. Exercise
64 MiB boundary refusal and native protocol validation; replay k232 unchanged.
Keep complete environment, signature trust and all native gates false.

## Context
Consume resource-metadata/METADATA.md and the parent contract. This slice covers
declared roots only; k235 owns all original environment conditions, k223 startup.

## Decisions (running log)

k232 replay passes all 32 named controls and predecessor checks. Tier 2 generation
2026-09-15T16:30:06Z has changed/untracked metadata for the reader/tests; complete
source reads supply the fallback. Keep k232 frozen and independently replayable.

Native protocol version 2 carries name, byte length and SHA-256 after a complete
bounded read. Retain no-follow/stat/ACL behavior. Limit value allocation to 64 MiB,
aggregate values to 128 MiB and names to 16 MiB; errors/timeouts remain refusals.
Use CommonCrypto CC_SHA256, checked against Apple source and the installed SDK.
This avoids widening the predecessor consumer stdout cap. New artifacts live in
large-metadata; duplication preserves the immutable predecessor experiment.

The one bounded reviewer found two actionable runner gaps: reader invocation
preceded metadata-anchor validation, and replay did not independently reconstruct
archive/build required roots. Tighten the consuming order and compare retained
dependency scan, build-input roots and metadata roots. Add explicit omission
controls. The reader itself had no concrete finding. No second review is needed
for these bounded, executable-checkable corrections.

The omission control now rejects missing archive metadata roots, a header omitted
from the build-input map, and a header omitted from the inner build plan. The
anchored consumer refuses a replaced private reader without executing its sentinel.
The actual runner now validates metadata before invoking the recorded reader and
requires that reader to match the anchored one. The retained dependency scan is
itself a mandatory metadata root. These address both review findings.

Final generation and a separate replay of tools/large-metadata-k234 both pass all
47 named controls, with unchanged predecessor replay. The full 47,514,278-byte
compiler fork matches f5692f26bba95c3f06798cad0a3a849885ea2b24f646404409eb74ad4cccb4c9.
The retained build names Apple Clang 21.0.0 and the SDK's scanned inputs; both
control-interval metadata observations agree. No full toolchain closure, native
admission or signature trust is asserted. k235 remains live, so k233 and all
ancestors remain open. No product decision changed and no ADR update is needed.
