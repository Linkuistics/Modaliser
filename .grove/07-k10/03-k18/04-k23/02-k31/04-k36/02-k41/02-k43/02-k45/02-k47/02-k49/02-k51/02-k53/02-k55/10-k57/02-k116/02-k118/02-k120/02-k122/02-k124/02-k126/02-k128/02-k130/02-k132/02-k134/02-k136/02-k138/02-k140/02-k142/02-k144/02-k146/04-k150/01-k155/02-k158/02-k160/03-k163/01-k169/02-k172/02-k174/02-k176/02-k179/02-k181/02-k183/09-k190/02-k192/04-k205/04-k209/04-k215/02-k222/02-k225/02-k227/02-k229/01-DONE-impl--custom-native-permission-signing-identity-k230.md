# custom-native-permission-signing-identity-k230

## Goal
Deliver the executable signature-normalized binary comparison and frozen consumer
for k229 using the exact inherited signature-tail/two-size-field rule.

## Done when
Parse the retained thin little-endian arm64 Mach-O executables; exclude only the
trailing LC_CODE_SIGNATURE payload and zero LC_CODE_SIGNATURE.datasize plus
__LINKEDIT.filesize. Compare every other byte, validate bounds/uniqueness and
reject malformed or changed prefixes. Keep original reference and deployed bytes
and all predecessor receipts unchanged. Read actual retained signed reference pairs
and the k203 instrument without launching any of them. Freeze semantic reads and
tools with k224/k221, independently require them at consumption, exercise missing,
changed, late and omitted inputs through that interface, and retain runnable
controls with external anchors and before/after digests. No code-signature trust,
full environment, new deployment or native feasibility claim. No guest allocation.

## Context
The rule is in docs/specs/native-permission-row-entry.md and its original checker
in docs/research/custom-permission-runtime-evidence/binary-identity.mjs.
The unchanged k226 reference inventory and k228 golden check already revalidated
in this session. k231 retains every remaining original k229/k222 condition.

## Implementation plan
Use tools/signing-identity/ under docs/research/custom-permission-row-evidence.
1. Write byte-fixture controls for allowed tail/size variation, forbidden prefix
   changes, missing/duplicate/truncated commands and unsafe offsets; observe failure.
2. Implement binary.mjs with compareBytes, preserving the exact
   two-field policy. Keep field-layout source citation beside parsing.
3. Write consuming filesystem controls for missing/changed/late and self-consistent
   omitted inputs; implement check.mjs createSigningFreeze/verifySigningFreeze
   using unchanged k224, with the pair specification as an explicitly frozen input.
4. controls.mjs revalidates k226, checks actual retained reference pairs and the
   instrument self-pair (explicitly not deployed), freezes all test/tool inputs,
   compares named TAP cases and writes an exclusive immutable receipt root.
5. Run the bounded adversarial review, reconcile findings, publish SIGNING.md with
   exact commands and limitations, revalidate the retained root, retire and commit.

## Decisions (running log)

The parser compares the exact retained prefix after the two named size fields
are zeroed; it is not a code-signature trust verifier or a general Mach-O loader.
Both retained compiled/deployed reference pairs match their historical normalized
identities. The k203 self-pair establishes parseability and raw identity only,
not deployment. Raw bytes are frozen, including each differing signature tail.

A consuming counterexample showed that requiring only resolved file entries
could accept a smaller freeze omitting a semantic input alias. The reader now
requires each exact declared path AND resolved target as an explicit root, for
semantic files and tools. The regression failed before the change and passes
afterward. k224 and all predecessor files remain unchanged.

The one bounded reviewer found no actionable defect under the byte-identity and
frozen-consumer contract; general loader semantics, signature trust and complete
environment closure were explicitly outside that conclusion. Final local tests
pass all 46 named cases. The actual controls root is published only after all
tool/document edits, with a separate replay against that root before retirement.

The retained tools/signing-k230 root revalidated all 46 named controls, both
historical reference comparisons, the k203 self-pair and unchanged predecessor
checks. CompleteEnvironment, native admission, signature trust and instrument
deployment remain false. k231 is live, so k229 and its ancestor chain do not
close; their original conditions remain binding.
