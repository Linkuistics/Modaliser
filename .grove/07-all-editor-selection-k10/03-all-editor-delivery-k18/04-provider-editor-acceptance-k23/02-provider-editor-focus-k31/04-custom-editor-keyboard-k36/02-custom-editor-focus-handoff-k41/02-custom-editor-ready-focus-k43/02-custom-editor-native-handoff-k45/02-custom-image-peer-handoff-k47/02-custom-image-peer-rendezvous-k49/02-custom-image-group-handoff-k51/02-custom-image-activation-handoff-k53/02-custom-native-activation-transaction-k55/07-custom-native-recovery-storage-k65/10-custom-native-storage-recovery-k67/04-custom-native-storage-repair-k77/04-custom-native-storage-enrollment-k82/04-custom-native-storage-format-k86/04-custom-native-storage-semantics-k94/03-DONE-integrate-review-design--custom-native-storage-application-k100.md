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


## Decisions (running log)

- Read k99's findings from commit 229d5627 against producer b480e7d2.
  Verify-tier graph startup refuses the active incompatible generation; no
  project, generation or coverage is available. Use bounded source reads of
  the named specs and encoding experiment; do not stop other sessions.
- Finding 1 is an unclear contract and a visible trade-off: retain version 2's
  PID as a partial cross-record consistency check, with no targeting or live
  equality use. It cannot detect ordinal reuse at the same PID. Correct the
  research alternative to reject PID/launch-date as identity, not all PID bytes.
- Finding 2 is an unclear contract: executor identity belongs to one Modaliser
  process, not a Scheme engine. Graceful engine replacement joins the runtime
  but preserves the host namespace and ordinal allocator. A successor process
  starts a fresh capture owner. State this premise in the fixture; actual host
  lifecycle enforcement remains k87/k57 evidence.
- Findings 3 and 4 are real evidence gaps: add an independent literal digest
  vector and an ordinal-only differing-binding control, with isolated mutations
  that fail at their intended assertions. Keep the foreign-executor and PID
  variants as general refusals rather than claiming guard attribution for them.
- Finding 5 is an unclear contract: preparation reuse is keyed by the complete
  application binding and requires its still-valid capture. Object equality
  after recapture cannot hit an old cache. Cache transitions remain k97's work.
- Findings 6 and 7 are wording defects: explicitly exclude changing retained-side
  flags from the frozen observation model and use the defined capture/equality
  terminology in eligibility checks.
- Finding 8 is an unclear contract: put rejected identity alternatives and
  capture-exhaustion refusal in the specs. Exhaustion clears the last entry and
  refuses new captures without resetting the allocator or stored obligations.
  These repairs of an unadopted candidate earn no ADR under the three-part test.
- Finding 9 is an accepted visible cost: a single entry loses preparation reuse
  across unavailable/unsupported observations and alternating Code processes.
  Preserve repeated/cold-write measurement as k97/runtime work, not codec proof.
  All nine findings can be repaired without substantial redesign or a new chain.

- Verification: the frozen verifier passes all 169 named cases and 21 mutations,
  including the literal OpenSSL digest vector and isolated ordinal difference.
  Every mutation rejects wrong-line and wrong-message probes. Ruff, formatting
  and strict Pyright pass; all four report subject digests match current files.
  No codec behavior or bytes changed. Decline an in-session reviewer under the
  doubt skill: executable mutations directly contest the evidence repairs, while
  a fresh prose read cannot establish host allocator lifetime or retained AppKit
  freshness; those remain explicitly assigned to runtime acceptance.
- k97 and k98 remain live under k94, so retirement closes no parent. The current
  ADR set remains applicable; the repaired reversible candidate rules and their
  trade-offs live in the existing specs. All downstream evidence owners remain.
