# custom-native-storage-application-k100

**Integrates:** custom-native-storage-application-k99

## Goal
Triage the findings of custom-native-storage-application-k99 against the
application-binding design committed by custom-native-storage-application-k96,
and apply the real ones before custom-native-storage-cache-k97 consumes the
binding.

## Context
Read the review's findings from its own commit, by its handle; they are
anchored to commit b480e7d's files. The reviewed artifacts are the
application-binding sections of the storage and transaction specs, the
glossary entry, the encoding research note and its codec, bounded capture
fixture, tests, verifier and frozen report. Graph tooling was unavailable to
both producer and reviewer; the reviewer verified the Apple citations against
the documentation JSON endpoints and the SDK header on disk.

## Done when
- Every finding is classified: applied, rejected with a stated reason, or a
  visible trade-off recorded where it lands. Rejecting a finding is a
  legitimate outcome and needs only its reason.
- Any change to the binding's bytes, the capture entry's lifetime rule, the
  cache-entry key or the specs' wording is reconciled across the storage spec,
  the transaction spec, the glossary, the research note and the executable
  representation, and the verifier's report is regenerated from frozen
  subjects. A byte change revises the format version and digest domain rather
  than reinterpreting version 2.
- k97 and k98 still retain cache transitions and receiver admission;
  k95, k91, k87, k83, k62, k63, k55 and k57 retain read validation,
  allocation, publication, recovery, native and runtime acceptance. No parent
  closes on codec evidence.
- Substantial redesign is externalised as a new producer review chain beside
  this leaf rather than absorbed here.

## Notes
This session may spend one narrow in-session reviewer. Do not infer a native
certificate from valid bytes, invent a kernel capture, or grant a stored label
target or quiescence authority.
