# custom-native-storage-receivers-k107

**Integrates:** custom-native-storage-receivers-k106

## Goal
Triage the findings of custom-native-storage-receivers-k106 against the typed
receipt codec, bounded companion receiver and completed semantics reconciliation
committed by custom-native-storage-receivers-k98, and apply the real ones before
custom-native-storage-read-validation-k95 or custom-native-storage-allocation-k91
consumes the artifacts.

## Context
Read the review's findings from its own commit, by its handle; they are anchored
to commit f9d5afb's files, which the review's working tree equalled on an empty
jj change. The reviewed artifacts are the receiver table, retention section and
admission rules of the transaction spec, the framed-receipt section of the
storage spec, the two receiver glossary entries, the encoding research note and
its typed codec, companion receiver model, receiver traces, verifier and frozen
report, the models README, and the Quint admission model with its traces,
verifier and report. The reviewed k96/k99/k100 application binding and the
k103/k104/k105 cache policy are consumed unchanged. The reviewer recomputed
every frozen digest against the tree, compared case, control, trace and
mutation identities and simulation witnesses to the ee1c548 reports by name,
and traced both receiver instruments by hand; graph tooling was not used.

## Done when
- Every finding is classified: applied, rejected with a stated reason, or a
  visible trade-off recorded where it lands. Rejecting a finding is a
  legitimate outcome and needs only its reason.
- Any change to the receiver's dialog-lifecycle, admission, recording or
  capacity rules is reconciled across the transaction spec's receiver table
  and retention section, the storage spec, the glossary, the research note,
  the models README and both executable receiver instruments, with the
  encoding report regenerated from frozen subjects and the admission report
  regenerated if the Quint model changes. Where the two instruments state the
  same rule, they agree; where one is silent, say which binds. A change to
  accepted field combinations revises the format version and digest domain
  rather than reinterpreting version 4; k93's, k96/k100's, k97's, k103/k105's
  and k98's case and control identities remain by name, with any retarget
  explained in the report.
- The typed value/domain/equality codec stays independent of host phase and
  receiver state, admissibility stays normative in the transaction table, and
  the successor's lack of receiver, cache, target and completion authority is
  preserved or its change is a stated trade-off.
- k95 and k91 still retain read validation and allocation; k87, k83, k62, k63,
  k55 and k57 retain publication, recovery, native and runtime acceptance. No
  parent closes on codec, trace or model evidence.
- Substantial redesign is externalised as a new producer review chain beside
  this leaf rather than absorbed here.

## Notes
This session may spend one narrow in-session reviewer. Do not infer a native
certificate, a live capture, runtime exclusion or wire/worker composition from
valid values or finite traces, and do not let a host LocalRetired record become
a receipt source. The review also lists evidence limits that are not defects;
carry them forward rather than closing them here. k94 and every ancestor stay
live while this leaf and its consumers remain.
