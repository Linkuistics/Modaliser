# custom-native-storage-cache-k97


## Goal
Make cached preparation and its focus/retirement paths representable without
inventing a write or forgetting an earlier possible effect.



## Context
Consume custom-native-storage-application-k96 and its review/integration before
using the application binding. Read k94's original criteria and k93's recorded
classifications, plus the current encoding and transaction candidates.

## Done when
- Compare an explicit cached disposition with changing preparation policy;
  preserve the cache contract unless a reviewed trade-off changes it. A skipped
  write is neither Accounted nor NotIssued. Define exact durable entry/exit
  transitions and their phase/receipt combinations.
- Cover cache establishment only after real success and accounted earlier work,
  invalidation, cancellation, cache-hit success, uncertain storage completion,
  and successor recovery. Preserve possibly issued earlier preparation/focus
  effects. A stored application binding or cache tag supplies no live cache,
  target authority or native completion witness to a successor.
- Model the changed ownership/transition rules at the codec/storage seam with
  success and interruption traces and discriminating mutations; valid bytes
  alone are insufficient. Preserve k93's positive controls and k96's binding
  controls; reconcile both specs, glossary, research and frozen encoding report.
- Cut a same-stem review-design naming this producer before k98 or k95/k91
  consumes the changed design. Any resulting integration precedes consumption.

## Notes
No production adoption, native witness, GUI, receipt receiver redesign, read
ordering, enrollment, allocation or epoch repair. k98 retains the receiver seam;
k91/k95/k87/k83/k62/k63/k55/k57 keep their existing boundaries. k94 stays live.

## Decisions (running log)

- Read k96 and its k99/k100 review/integration, retaining the complete-binding
  cache key and process-owned capture allocator. Verify-tier graph startup and
  coverage refuse the incompatible active generation; no project, generation
  or coverage is established. Use the named experimental sources directly and
  leave other sessions alone. The initial Jujutsu change is empty.
- Preserve the single-entry preparation cache. Compare always preparing with
  an explicit Cached disposition: choose Cached so repeated eligible selections
  can avoid an additional persistent native write without labelling a skipped
  write Accounted or NotIssued. Cached is preparation-only, retains its binding
  through retirement, and supplies no successor cache or native authority.
  The existing Python codec is the experiment seam; extend it with bounded
  ownership/commit traces and isolated mutations, not production code or a
  second formalism detached from these bytes. Tree review owns the independent
  read required before the next consumer.
- Cached enters only from Absent preparation on the current Full Active after
  offer and a live cache check. It cannot overwrite Armed, NotIssued or
  Accounted, and invalidation cancels instead of rewriting its provenance.
  Cache publication, Arm, accounting and receipt commits share the expected-
  image/uncertainty fence. A cache-only receipt uses NoNativeWork; a cached
  invocation with a journalled focus cell uses NativeQuiescent. Neither summary
  retires another record. Version 3 and MDLSTR03 distinguish the new tag and
  field combinations; binding bytes and receipt version 1 stay unchanged.
- The transition controls distinguish returned success, independent completion
  evidence, durable accounting and a positive focus observation. The failed
  accounting trace rejected an incorrect NotIssued test disposition after focus
  had actually run; retain its Accounted certificate while storage stays Armed.
  Cancellation and uncertain storage discard reuse without erasing either cell.
- Verification passes all 234 named cases and all 36 assertion-specific
  mutations, including the 21 prior controls. Ruff, formatting and strict
  Pyright pass. The regenerated report's six subject hashes equal current bytes;
  prior case identities remain, with only the unknown-version case advancing
  from 3 to 4. The literal MDLSTR03 digest was independently computed by OpenSSL.
  Local documentation targets resolve. The cache traces are finite simulations
  over codec images, not SQLite crash injection, a native certificate or GUI
  acceptance; the unchanged ownership/SQLite models are not credited as reruns.
- No ADR is earned by this reversible, unadopted candidate. Keep the current
  design and trade-off in the existing specs. The required tree review supplies
  the fresh-context adversarial read before k98 consumes the result; an
  in-session reviewer would duplicate that chartered work. k94 remains live.
- Queued custom-native-storage-cache-k101 as the required same-stem review
  immediately before receiver producer k98 and recorded the handoff in k94.
  The original cache criteria are met by this candidate and its frozen report;
  k101 and k98 remain live, so no parent-chain retirement is warranted.
