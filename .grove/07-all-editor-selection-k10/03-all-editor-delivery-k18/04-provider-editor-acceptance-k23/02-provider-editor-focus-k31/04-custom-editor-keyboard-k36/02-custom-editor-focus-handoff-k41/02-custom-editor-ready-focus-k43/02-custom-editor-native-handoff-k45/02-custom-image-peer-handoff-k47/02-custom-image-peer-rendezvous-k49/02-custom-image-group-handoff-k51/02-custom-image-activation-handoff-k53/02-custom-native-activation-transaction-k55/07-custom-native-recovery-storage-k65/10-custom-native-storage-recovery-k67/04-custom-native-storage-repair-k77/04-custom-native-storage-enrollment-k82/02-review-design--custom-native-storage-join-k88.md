# custom-native-storage-join-k88

**Reviews:** custom-native-storage-join-k85

## Goal
Adversarially inspect the native connection-join contract and its evidence before
the remaining enrollment design consumes them.

## Context
Find the producer commit by its stable handle. Read the storage candidate's
join/seal contract, native join research/probe/tests/verifier/report, affected
summary artifacts, and k82's original enrollment obligations and decomposition.
The native controls characterize a premise; they are not a deployed runtime.

## Done when
- Contest native resource destruction versus return-code success and worker
  exclusion, including close failure after COMMIT. Does the chosen ordinary-close
  teardown preserve outcomes and account for every owned resource without
  interpreting cleanup error or delayed notification as rollback or join?
- Inspect the forwarding xClose observer, its lifetime, absence of use after
  deferred/destructive close, and plain comparison runs. Ask whether the measured
  resource states and main-file event support each claimed connection-lifetime
  fact; keep untested resource states and destructor errors explicit.
- Inspect RESERVED/EXCLUSIVE controls, read/BEGIN boundaries, post-join success,
  lock-free zombie and future live old-worker write. Check actual process
  liveness/cleanup, data assertions and the default-sync probe qualification.
  A successful characterization is not registration, callback fencing or a lease.
- Contest the exact testcase inventory, four assertion-specific mutation
  controls, source identities, normalized report and unchanged storage rerun.
  Look for a control that fails during setup or for a different reason than
  claimed, vacuous reporting, or measurement subjects moving during a run.
- Check k82 retains every original enrollment condition across k86/k87, including
  complete format and peak bounds, all-marker loss, path/descriptor replacement,
  actual callback correlation and atomic publication. k87 must cut the required
  whole-enrollment review before k83; k83 retains rollover before full repair.
  Preserve k62/k63 and k55/k57's independent native/runtime requirements.
- Produce findings only. If integration is needed, insert it before the first
  live sibling consumer. No in-session reviewer, production change or GUI.

## Notes
The source/model/native/platform distinctions are part of the contract to
contest. No storage architecture is adopted and no implementation plan is earned.
