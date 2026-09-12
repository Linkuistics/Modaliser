# custom-native-storage-commits-k78

**Reviews:** custom-native-storage-commits-k76

## Goal
Adversarially inspect the intact-store persistence candidate and its retained
evidence before custom-native-storage-repair-k77 consumes the mechanism.

## Context
Find the producer commit by its stable handle. Read the storage and transaction
specs, parent-spec changes, glossary, research note, experimental storage model,
test module, verifier/configuration and report under
docs/research/custom-native-storage-commit-evidence. Read the unchanged admission
model's scope; its report was reproduced byte-for-byte, not composed with SQLite.

## Done when
- Contest complete-image atomicity, expected epoch/revision/digest/key/phase
  updates, physical position reuse, bounded image/capacity and provisional claims.
  Try a stale callback with a terminal replacement, not only a phase mismatch.
- Contest Active/Waiter promotion, acknowledgement-before-deletion, failed waiter
  deletion before Active recovery, cancelled Bind completion and both serialized
  orderings of foreign admission versus same-peer replacement. Distinguish
  storage-side refusal from actual queue/send fencing and supplied witnesses.
- Inspect known no-commit, COMMIT error, lost result, joined reopen and same-image
  seal. Ask what a failed/ambiguous seal, failed rollback or stale complete image
  permits next, and whether k77's boundary is sufficient rather than a hidden
  permanent-refusal policy. Native effect/executor exclusion stays k62.
- Check DELETE/EXTRA/fullfsync against cited primary contracts, and ensure the
  process-kill experiment is not presented as power-loss or native-adapter proof.
  Inspect format/identity validation and physical journal bounds left to k77.
- Read all 42 named test cases and the 13 mutation targets/messages, including
  the setup-sensitive omitted-COMMIT control and combined foreign-admission
  guards, and committed Reserve whose result was lost (one capacity position,
  not two). Check subject digests, version attribution and README limitations.
  Reject failure-at-setup or an unrelated exception as a claimed discriminator.
- Verify that k67 retains every original requirement, that k77 carries actual
  initialization/all-marker-loss and actionable repair, and that k62/k63/k57
  remain separate prerequisites. Produce findings only; if needed, insert
  integration before k77. Do not add an in-session reviewer or implementation.

## Notes
This conditional design is not a shipping protocol, actual native lease,
quiescence witness, GUI acceptance, implementation plan or custom-editor waiver.
