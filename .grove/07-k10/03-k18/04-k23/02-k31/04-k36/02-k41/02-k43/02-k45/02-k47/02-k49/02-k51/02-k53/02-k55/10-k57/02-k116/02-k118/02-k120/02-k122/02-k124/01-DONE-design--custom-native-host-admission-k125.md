# custom-native-host-admission-k125

## Goal
Verify synchronous ordered admission through the actual Scheme editor
notification seam into a native Swift owner, then specify its concurrency and
worker-lifetime contract.

## Context
Consume k121's host contract and k123's live-completion experiment. Their Node
coordinator does not establish the Scheme-to-Swift port. The parent retains
every real carrier/native/GUI obligation.

## Done when
- Exercise the actual Scheme engine, editor-row operation and notification seam
  with a scratch native library. Preserve peer/token, include every editor
  selection and admit before queued worker execution.
- Verify one active/latest waiting value, displaced waiting cleanup, reentrant
  cancellation, cancellation before/after native dispatch, errors, disposal and
  stale callbacks with controlled concurrent Swift interleavings.
- Keep native call entry in the synchronous claim's extent. Run callbacks and
  blocking work outside the owner mutex. The Scheme entry may synchronously
  signal cancellation, but performs no blocking I/O; signal callbacks must be
  bounded memory operations. Independently retain native return after the
  surrounding runner returns.
- Specify focus-loss consumption for active and waiting requests from admission,
  and cancellation while closed scopes drain. Inert injection does not prove
  macOS notification delivery.
- Retain reproducible source/build identities and meaningful failing controls.
  Update the current spec with exactly the earned boundary. Real transport,
  focus notifications, native binding, feedback, limits and GUI acceptance stay
  with the following design; no implementation planning is earned here.

## Notes
Use the existing inert seams. No host GUI, installation or VM is required.
Generated experiment code is not production source.

## Decisions (running log)
- Use a synchronous native entry and short state mutex for admission and the
  one-shot native claim. Queueing admission onto an actor would put scheduling
  before ownership. Blocking work and callbacks execute outside the mutex.
  Barrier-controlled Swift checks directly challenge this port; no new formal
  model or native focus claim is needed.
- The first behavioral control fails at the synchronous admission assertion
  against the empty owner; the implemented port passes seven initial checks.
  The native primitive runs inside the engine evaluation fence, so synchronous
  cancellation callbacks inherit that fence. Correct the first child's overly
  broad callback wording: callbacks run outside the owner mutex but must do only
  bounded in-memory signaling on the admission path; native I/O and UI feedback
  must be deferred. The parent requires no blocking native I/O under that fence,
  not the absence of every synchronous callback.
- The final inert port passes ten Swift tests through the real Scheme fixture
  and controlled worker/native interleavings. Seven isolated mutations each
  fail the intended behavioral assertion while an independent control passes;
  the reproducible empty owner fails admission as expected. All 2,554 inventoried
  source/resource/package/dependency inputs and each generated test subject
  remain unchanged during their measurements. Strict Swift format lint passes.
- The one fresh bounded ownership review reports no contract violation and
  independently probes callback-capture destruction outside the state mutex.
  There are no findings to classify and no fix requiring another review. Retain
  its scope and limits in `docs/research/custom-native-host-evidence/review.md`.
- `docs/research/custom-native-host-admission.md` and the current handoff spec
  record the earned Scheme-to-Swift admission and independent native lifetime
  boundary. Actual carrier return is still the runner adapter's obligation;
  injected focus loss establishes no macOS notification delivery. The live-state
  ADR remains consistent. No production source, host GUI, VM or installation was
  changed. k126 retains all live integration and acceptance work; k124 remains
  open, and this result earns no production planning.
