# custom-native-storage-application-k99

**Reviews:** custom-native-storage-application-k96


## Goal
Adversarially inspect the application-binding design and its fixed-format
representation before cache semantics or allocation relies on it.



## Context
Read the producer's committed artifact by its handle and the original k94 parent
contract. Review the storage/transaction specs, glossary, encoding research,
codec/capture fixture, tests, verifier and frozen report. Read the cited AppKit
source contract when evaluating the capture/equality design.

## Done when
- Re-derive whether the host-owned binding, original-executor namespace,
  invalidation/equality, byte domains and successor restrictions fit the
  application-lifetime requirement without granting target or quiescence
  authority to stored labels. Inspect possible retained-context/cache conflicts.
- Check version separation, cross-record binding consistency, positive controls,
  and attribution/limits of the capture and encoding measurements. Distinguish
  modeled observations from actual platform evidence and preserve outstanding
  native completion, cache-transition and companion receiver requirements.
- Record findings against the producer artifact. If integration is warranted,
  insert a same-stem integrate-review-design before the first live sibling
  consumer (currently custom-native-storage-cache-k97); its charter references
  this review by handle rather than copying its findings as obligations.

## Notes
No fixes in this review. k97/k98 retain cache transitions and receipt admission;
k95/k91/k87/k83/k62/k63/k55/k57 retain their existing evidence boundaries.
Reviewing this child does not close k94 or any ancestor.

## Findings

Read against commit b480e7d (custom-native-storage-application-k96). Line
anchors are into that commit's files, which the working tree still equals.
Findings only; no artifact was changed. Ordered by severity.

1. **Design — the serialized PID has no reader, and it is the field the note's
   own rationale rejects.** The binding stores executor, ordinal and PID
   (`docs/research/rejected-native-editor-storage.md:163-169`;
   `docs/research/custom-native-storage-encoding-evidence/format_model.py:113-127`).
   Live equality compares the *retained* observation's PID (`format_model.py:185`;
   `docs/research/rejected-native-editor-transaction.md:851-853`), never the stored
   copy, and executor plus ordinal already identify a capture because an
   ordinal is never reused inside an executor (`storage.md:176`). The only code
   that reads the stored PID is the cross-record "one executor/ordinal pair, one
   PID" check (`format_model.py:388`), an invariant that exists only because the
   PID is stored and that detects ordinal reuse only when the PID happens to
   differ. The research note rejects "serializing PID/launch-date metadata"
   because it "would invite recovery to use an unproved process key"
   (`custom-native-storage-encoding.md:83-85`), yet the PID is serialized and
   protected by prose alone (`storage.md:186-190`). Under k94's "no new
   peer-supplied target authority" and this review's charter, a stored PID is
   the one datum a careless successor could turn into target authority. Either
   state the PID's purpose (a partial self-consistency check, or repair-time
   human correlation) and its non-use by code explicitly, or drop it to a
   24-byte executor/ordinal binding. Dropping it is a format change and so an
   integration decision, not a review fix.

2. **Design — the retained capture entry's lifetime is tied to "the native
   owner", but the executor identity's lifetime is not pinned to it.** The spec
   asserts "A successor has a new executor namespace and starts without any live
   application entry. No serialized value can load one" (`transaction.md:868-869`)
   and lists the entry's invalidation triggers as application change, PID change,
   termination, unsupported, unavailable and explicit invalidation
   (`transaction.md:864-867`), not executor change. The same spec contemplates
   "replacing the engine" after graceful reload (`transaction.md:481`) and "a new
   engine does not replace a still-draining runtime" (`transaction.md:108`),
   while the glossary defines an executor instance as "one Modaliser lifetime"
   (`CONTEXT.md:858`) and the storage owner as sharing "the exclusive executor
   runtime's lifetime" (`storage.md:327`). If the executor identity can change
   without the native owner dying, the entry (namespaced under the old executor)
   outlives its namespace: the next capture reuses a binding whose executor no
   longer equals the record's, or reuses a prepared-cache entry across
   executors. The fixture proves the successor property only by constructing a
   fresh `ApplicationCaptures` (`test_format.py:276-284`), not by a rule. State
   which holds: executor identity equals process lifetime (and reconcile the
   engine-replacement sentences), or executor change is an invalidation trigger
   and the entry is keyed by executor.

3. **Evidence — the digest-domain separation claim is asserted, not measured.**
   The spec says "the versioned digest domain prevents cross-format image
   interpretation" (`storage.md:195-197`). No test pins `MDLSTR02`
   (`format_model.py:460`) independently: `create_fixture` and `read_store` share
   `digest()`, the only SHA-256 uses in the tests are file hashes and case IDs,
   and the old-format control (`test_format.py:454-466`) exercises only the
   `user_version` gate on a v2 image. A regression of the domain string, or a v1
   image with a forged `user_version=2`, is invisible to all 167 cases. A golden
   digest vector, or a v1-shaped fixture with forged version refused at
   "digest", would measure the claim.

4. **Evidence — two of the three "differing binding" cases refuse through other
   guards, and no mutation covers the same-binding rule.**
   `test_distinct_application_bindings_cannot_share_effects`
   (`test_format.py:178-181`) flips bytes 260, 276 and 284 of a Full record.
   Byte 260 is the focus binding's executor, refused first by "foreign
   application binding" (`format_model.py:258`); byte 284 is the PID, which
   "different application bindings" (`format_model.py:269`) catches but which
   the cross-record check (`format_model.py:388`) would also catch if that rule
   were removed. Only byte 276 (the ordinal) discriminates, and none of the
   nineteen mutations targets `self.preparation.application ==
   self.focus.application`. The research table nonetheless lists "differing
   preparation/focus binding" among the binding refusals
   (`custom-native-storage-encoding.md:135`). Same class as the note's own
   general caveat, but here it is claimed as a named control.

5. **Design — the prepared-cache entry's key is unstated, and its coupling to
   the capture entry is one-directional.** "Invalidating that entry also
   invalidates reuse of any preparation success associated with it"
   (`transaction.md:872-873`) and "a single last-prepared-application entry for
   that exact live instance" (`transaction.md:904`) leave open whether the cache
   is keyed by the binding (executor, ordinal) or by the retained object. Keyed
   by object, a re-capture of the same physical application after invalidation
   takes a new ordinal but could hit the old cache, so the focus cell would
   carry a binding under which no preparation was ever recorded. Keyed by
   binding, the sentence at line 872 follows by construction. k97 owns the cache
   transitions, but the coupling sentence is k96's; say which key.

6. **Modeled versus platform — the fixture checks only the fresh observation's
   flags.** The rule requires that "both must remain supported and not
   terminated" (`transaction.md:851-852`), but `ApplicationObservation` is
   frozen and `capture()` tests only `observed.supported` and `observed.running`
   (`format_model.py:170-177`); the retained side cannot change state in the
   model. The validation paragraph (`transaction.md:1075-1083`) correctly routes
   termination to runtime acceptance, but the research table's
   "unavailable/unsupported/terminated observations"
   (`custom-native-storage-encoding.md:136`) reads as covering both sides. State
   that the retained-side clause is unmodeled.

7. **Terminology — one "application lifetime" survives the rename.** "the same
   supported bundle/application lifetime still frontmost" (`transaction.md:843`)
   sits eight lines above the equality rule that replaces the lifetime notion;
   the glossary defines no such term and now defines the binding. `CONTEXT.md`
   is load-bearing against exactly this drift.

8. **Placement — the rejected alternatives and the exhaustion disposition live in
   the wrong artifact or nowhere.** The reasons for not serializing a launch date
   or borrowing the audit representation are only in `docs/research`
   (`custom-native-storage-encoding.md:83-90`), which the repo defines as
   evidence and never current behaviour; the transaction spec's "Alternatives
   considered" (`transaction.md:1223`) lists every other candidate choice but not
   this one, and the storage spec states the rule (`storage.md:182-185`) without
   its trade-off. Separately, "Allocation exhausts without wrapping"
   (`transaction.md:867`) states no disposition, unlike the ticket counter's
   "refuses new openings" (`transaction.md:680`); the codec invalidates the entry
   and refuses the capture (`format_model.py:170-190`). Practically unreachable,
   but the spec should say what the codec does.

9. **Visible trade-off, for k97 to price.** Any unsupported or unavailable
   observation drops the retained object and the prepared cache
   (`transaction.md:864-867`), and the single-entry design means two live Code
   processes alternately invalidate each other; each costs a cold preparation.
   The note names the cost ("conservative equality costs cache misses"); the
   number of repeated `AXManualAccessibility` writes this produces in ordinary
   use is what k97's cache design has to measure, since the transaction already
   requires that "repeated-write cost must be tested" (`transaction.md:900-901`).

Assessed and not findings: the Apple attributions hold (the `processIdentifier`
documentation says "Do not rely on this for comparing processes, instead compare
NSRunningApplication instances using isEqual(_:)"; the class documentation
carries the run-loop policy and the instance-valid-after-exit sentences); the
cited header hash `b7fa5d5b…` matches
`/Library/Developer/CommandLineTools/SDKs/MacOSX26.5.sdk/System/Library/Frameworks/AppKit.framework/Versions/C/Headers/NSRunningApplication.h`
(the file is byte-identical in the 15.4 SDK, so the version is accurate but
not distinguishing) and its line 106 carries "an application's pid may change
if it is automatically terminated", which is the rationale for PID agreement in
the live rule; the report's `subjects_before` and `subjects_after` match the
committed subjects, 167 cases pass, 19 controls each record rejected wrong-line
and wrong-message probes, and the recorded lines are the `assert` statement
lines; version separation is coherent (user version 2 refused at 1 and 3
without rewriting, receipt version 1 carries no binding); the cross-record
consistency rule is enforced and tested with an exact-reason assertion;
successor restrictions preserve k62/k63 (no successor native work, binding
never target authority); k97 and k98 retain cache transitions and receiver
admission, and the spec introduction and "Remaining boundary" were updated
coherently; no ADR is earned, consistent with the three-part test and the
k90/k93 stance.

## Decisions (running log)

- Bootstrapped from the mandate; read the producer's commit by handle against
  a clean tree. No in-session reviewer: a review spends none. Verified the
  Apple citations through the documentation JSON endpoints and the SDK header
  on disk rather than accepting the note's attribution.
- Findings 1 through 3 are worth acting on (a byte-domain decision, a lifetime
  rule, an unmeasured claim), so an integration is cut with the bare stem,
  carrying this review's handle and not the findings. The first live sibling
  after this review in k94 is the cache design k97, so the integration is
  inserted ahead of it. k94, k97 and k98 remain live; no node closes.
