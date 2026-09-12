# custom-native-storage-format-k86

## Goal
Complete the bounded database format and memory/journal allocation contract
against the framed native transaction, independently of publication authority.

## Context
Read k82 and the reviewed storage-resolution/native-join candidates. The existing
SQLite create helper is a fixture, not enrollment.

## Done when
- Specify exact singleton schema and byte-level identities, receipts, evidence
  tags and valid field combinations against the framed contract. Bound inputs
  before decoding/allocation; reject unknown fields and versions.
- Explicitly create 4096-byte pages, validate before the 1024-page ceiling, and
  reject a valid 1-KiB-page wrong-format database. Exercise complete schema,
  identity and receipt validation using temporary files.
- Bound peak rollback-journal space and temporary allocations, including original
  and current-seal before/after images. Final file size and journal_size_limit
  are not in-flight bounds.
- Reconcile candidate, experimental representation and durable evidence. Cut a
  same-stem review before k87 publishes this format.
- Preserve first-use/unknown-loss/publication/exclusion requirements in k87 and
  k82. No production enrollment, epoch repair, host GUI or implementation planning.

## Notes
This independently verifiable format contract grants no authority to create an
empty store or forget prior obligations.
