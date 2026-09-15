# custom-native-permission-reference-inventory-k226

## Goal
Deliver an executable pre-allocation reference and bootstrap inventory consumed
through the unchanged k224/k221 freeze interfaces.

## Done when
Check both retained original executable identities, exact copied build receipts,
the actual k203 instrument/build identity, all six bootstrap files against both
original before/during maps and instrument before/during maps, and exclusion of
bootstrap replacements. Freeze every file read by this bounded check, including
replacement sources and the consumer itself. Re-enumerate on consumption and
reject missing, changed, late and unenumerated required inputs with executable
controls. Retain actual runnable receipts and predecessor revalidation. Allocate
no guest; report only bounded consistency, with native gates closed.

## Context
Read tools/link-freeze/LINK-FREEZE.md under the row evidence root. Preserve all
predecessors. Full environment closure, copied rejected source, linker/runtime,
xattrs/ACL/resource forks, signing normalization and golden/guest identities stay
with k227; k223 owns startup recipe admission.

## Implementation plan
Use Node built-ins and unchanged k224. Add reference-inventory/check.mjs for
source enumeration, receipt creation and consumption; check.test.mjs for actual
filesystem fixtures and reason-specific refusals; controls.mjs for an immutable
actual-input root and per-case replay. Read-only receipt consumption brackets
semantic checking with the same freeze and original publication/start times.
Write failing controls, implement, run them, then generate and replay retained
receipts after all edits. Document exact bounds and commands in REFERENCES.md.

## Decisions (running log)

The bounded checker consumes exact copied build receipts, not a copied rejected
source corpus. All three retained executables exist and the initial actual run
passes. Preserve the distinction in k227's full environment ownership. The
six-file bootstrap set and replacement sources are enumerated independently of
the freeze plan, so a valid smaller freeze must still refuse at consumption.

The initial consumer compared a canonical k224 receipt path with a lexical
macOS temporary-directory alias. The positive fixture reproduced that mismatch;
canonicalizing the outer receipt directory resolves it and all 16 controls pass.
One bounded adversarial reader is checking the receipt/consumer contract before
final publication. The preliminary actual run is retained under
/tmp/modaliser-k226-first-controls and is not the final revalidation root.

The sole review finding is valid and actionable: subject coverage alone omitted
required implementation/Node root coverage. A new smaller-freeze control failed
with "Missing expected exception" before the fix. The consumer now requires all
implementation roots and an empty exclusion list; all 17 consuming controls
pass. This is conclusively covered by the executable seam, so no second review
is needed. The reviewer supplied no other finding. Full environment enumeration
remains explicitly false.

Final publication is `tools/reference-inventory-k226` under the row evidence root.
It binds the three actual binaries, exact original/copied receipts, bootstrap and
replacement-source inputs, implementation directories and resolved Node bytes.
All 17 named synthetic controls pass within unchanged before/after reference
freezes, and k224 predecessor revalidation passes. The preliminary temporary
root remains historical and cannot revalidate the final changed implementation.
No native subject/setup limit has been established; no guest was allocated.
The immutable actual reference result remains bounded consistency only.
