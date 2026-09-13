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

## Decisions (running log)

- Read k106's findings from commit d12e7e77 against k98's f9d5afb artifacts.
  Verify-tier graph startup refuses the incompatible active generation; no
  project, generation or coverage is established. Use bounded named source
  reads without stopping other graph sessions.
- Finding 1 is a real model issue: repair Python supersession, attachment during
  drain and one-shot command initiation to match the existing transaction and
  Quint rules. This is model reconciliation, not a new lifecycle design.
- Finding 2 is an unclear contract: put conditional history recording and
  retained-only duplicate acknowledgement directly in the normative table.
- Finding 3 is a visible trade-off with an unstated premise: keep the existing
  live-tuple truthful-host-outcome premise, state it in the table and qualify
  its rationale. The receiver is not a native success validator. Changing this
  policy is unnecessary to repair the stated contract; no wire/store domains
  or format-4 combinations change.
- Finding 4 is a real evidence issue: retain and label the two-named-retired
  capacity case as a robustness input outside legal host ordering, assert its
  fixed-state witness, and add the reachable unnamed-drain plus named-active
  capacity refusal in both instruments.
- Finding 5 is a real attribution gap: add a dedicated Python first-old-receipt
  history mutation rather than claiming the drain control contests both paths.
- Applied findings 1/2/4/5 and the explicit premise/validation-limit treatment
  of finding 3 across the normative table, retention, storage, glossary,
  research and README. Python now follows the existing Quint lifecycle rules;
  Quint gains the legal capacity trace and a premise comment, with no changed
  transition. No codec domain, digest domain or version changes.
- Four lifecycle tests failed at the intended assertions before the repair.
  The frozen encoding verifier now passes 358 cases and 62 assertion-specific
  mutations, including wrong-line/message rejection and unchanged private
  subjects. Ruff lint/format and strict Pyright pass. The admission verifier
  passes 48 named traces, all 24 retained mutations and both 1,000-sample runs.
  All eight executable and six contract encoding digests and three admission
  digests match current files. Named comparison with d12e7e77 preserves every
  prior case/control/trace identity; simulation witnesses match item by item.
  The new admission trace also fails under omit-retained-tuples and
  reject-first-retired-receipt; those controls retain their original targets.
- The repairs are bounded reconciliation, with lifecycle changes covered by
  red/green tests and restoring mutations; no substantial redesign or extra
  reviewer is needed. The reversible candidate does not earn a new ADR.
  Native/runtime premises and downstream consumers keep their original work.
- Final table pass distinguishes receipt acceptance during drain from
  finalization and scopes one-shot initiation to navigation. Regenerated the
  encoding report after that wording edit; 358/62 still pass and all recorded
  executable/contract/admission digests match the final files.
- Retirement audit discharges all five k94 design conditions through the
  reviewed application, cache and receiver slices plus this integration. k94
  has only this live leaf; its conditional contract is promoted to k86. Close
  custom-native-storage-semantics-k94 when this leaf retires. k86 still has
  live k95/k91 and every wider storage/native/runtime boundary remains open.
