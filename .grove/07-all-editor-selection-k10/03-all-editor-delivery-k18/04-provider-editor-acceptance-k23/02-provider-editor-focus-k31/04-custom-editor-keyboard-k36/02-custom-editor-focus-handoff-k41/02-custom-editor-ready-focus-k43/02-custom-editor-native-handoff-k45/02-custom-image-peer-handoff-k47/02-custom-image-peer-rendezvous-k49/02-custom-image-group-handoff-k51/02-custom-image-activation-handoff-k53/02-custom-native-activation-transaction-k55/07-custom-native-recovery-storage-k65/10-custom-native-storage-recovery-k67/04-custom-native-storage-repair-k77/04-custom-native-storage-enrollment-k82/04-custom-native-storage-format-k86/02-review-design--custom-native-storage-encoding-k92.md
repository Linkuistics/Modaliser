# custom-native-storage-encoding-k92

**Reviews:** custom-native-storage-encoding-k90


## Goal
Adversarially inspect the fixed native-storage encoding and its evidence before
custom-native-storage-allocation-k91 and publication consume it. Produce findings;
do not fix the artifact in this review session.



## Context
Read the producer's committed diff by its handle. Its artifacts are the fixed
format section of the storage candidate, the transaction receipt projection,
the encoding research note and its adjacent codec/tests/verifier/report. The
parent k86 charter retains peak journal and total allocation; k90 covers exact
encodings and page/schema controls only. Graph startup/coverage was unavailable;
the producer used direct reads of named sources and no in-session reviewer.

## Done when
- Contest every field/phase/role/effect combination against the transaction,
  especially independent preparation/focus history, Full after accounted work,
  live versus successor local retirement, first unattached receipts and immutable
  receipt equality. Identify any combination the format cannot represent or
  wrongly permits; distinguish structural tags from k62's unproved witnesses.
- Inspect exact schema/version handling, fixed offsets/endian/identity domains,
  field bounds before decoding/copying, complete singleton validation and the
  4096-byte check before the 1024-page ceiling. Challenge the valid 1-KiB fixture
  and mutation for a refusal through an unintended check.
- Check that named tests and six mutation controls actually measure their
  claims, including report subject identities, exact assertion attribution and
  limits on enumeration. The Python-linked SQLite evidence is not the deployed
  native library, a lease, a callback fence or power-loss evidence.
- Inspect the reconciliation and decomposition: k91 must retain all peak
  journal/allocator/seal-pair obligations, and k87/k83/k62/k63/k55/k57 retain
  publication, recovery, native and actual-runtime acceptance. No parent closes
  on codec evidence. Assess whether the candidate's ADR/seam decisions are earned.

## Notes
Do not infer an encoding flaw solely from a future allocation premise assigned
to k91, or infer a native certificate from valid bytes. Findings that would make
the format unsafe or incomplete under its own contract remain material. Any
integration must precede the first live sibling consumer and carry this review's
handle rather than transcribing the findings as its charter.
