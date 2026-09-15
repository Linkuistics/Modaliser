# custom-native-permission-freeze-receipts-k221

## Goal
Deliver an executable immutable input-freeze writer and consumer, with real
predecessor receipt inputs and discriminating filesystem controls. No guest.

## Done when
The writer enumerates declared recursive roots and exact files, binds the plan,
predeclared output exclusions, before/after inventories and an external completed
receipt without self-reference. The reader verifies an externally anchored receipt
against current bytes and a caller-owned startup time. Controls reject changed,
missing, added, symlinked, self-referential and late inputs and receipt corruption.
Preserve predecessor bytes; revalidate lifecycle k220 and composition k213.
Publish runnable controls and clear nativeAdmission=false scope.

## Implementation plan
- Create tools/freeze/freeze.test.mjs with real temporary filesystem cases; run
  it against a missing implementation and retain the failure before implementation.
- Create tools/freeze/freeze.mjs: createFreeze(planPath, outputDirectory),
  verifyFreeze(receiptPath, expectedDigest, startedAtMs, publishedAtMs). SHA-256 inventories
  include paths, types, modes and bytes; reject symlinks and overlapping roots.
  Exact exclusions are declared output subtrees, not implicit glob rules.
- Create tools/freeze/controls.mjs to freeze the actual lifecycle/composition
  input artifacts, revalidate their prior controls between before/after checks,
  and retain an external control result with per-case tests and source digests.
- Document the interface and its limits in tools/freeze/FREEZE.md. Run tests,
  generation and read-only revalidation after final edits. Review the invariant
  that completion cannot precede input enumeration or be self-referential.

## Scope
This is the declared-file integrity mechanism, not automatic dependency discovery
or full native closure. k222 must enumerate every host/build/toolchain/guest
input; k223 must implement the startup branches, receipts and conditional result.
No result from this slice admits native execution.

## Decisions and evidence

The first writer test failed because the executable exports did not exist.
The initial filesystem suite then passed. One bounded fresh-context reviewer
found two actionable issues: dangling output symlinks passed existsSync, and
the internal completion timestamp preceded final receipt publication. Both were
reproduced by failing tests. lstat now distinguishes dangling links from absence;
the independent returned anchor carries a post-write/post-hash publication time,
required by verification alongside the original startup time. Receipt mtime may
not exceed that publication. All 18 tests pass, including those regressions.
No second reviewer is required: these fixes have direct executable controls.

The retained tools/freeze-k221 root was generated only after all tool and document
edits. It binds actual lifecycle/archive/composition source and receipt inputs,
the k203 root and Node bytes before and after successful predecessor revalidation.
The earlier /tmp trial is developmental evidence only, not the retained result.
Read tools/freeze/FREEZE.md for exact commands, anchor trust, quiescence and
regular-file-only limits. Every current result keeps native admission false.

Graph Tier 2 generation 2026-09-15T14:51:10Z had no results for the new lifecycle
scope; coverage of new freeze/lifecycle files was not_tracked. Direct source was
used, without interpreting zero graph results as absence. k203 verification
source had matching metadata. No production code or predecessor receipt changed.
