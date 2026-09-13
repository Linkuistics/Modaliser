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

## Findings

Read against commit 3a27937 (custom-native-storage-encoding-k90). Line
anchors are into that commit's files. Findings only; no artifact was changed.
Severity: material findings first.

1. **Material — the format cannot represent the cached-preparation path.**
   The transaction lets the native worker skip the preparation write on a
   valid cache hit (`docs/research/rejected-native-editor-transaction.md:850-856`:
   "A valid cache hit skips the write"; it is journaled only "before issue").
   An invocation that skips preparation therefore never arms the preparation
   cell, so it stays Absent. The fixed format then forbids any focus cell
   (`docs/research/rejected-native-editor-storage.md:165` "A present focus cell
   requires Accounted preparation"; `format_model.py:171-175`), and the only
   entry into a cell is Arm on an Absent cell (`storage.md:168-169`), so no
   transition can reach an Armed focus, and `focus-observed` is unreachable
   (`storage.md:186`). The alternatives are both wrong under the format's own
   words: writing Accounted for a write this invocation never armed
   contradicts "Accounted records its established completion disposition for
   possibly issued work" (`storage.md:158-159`), and NotIssued means
   initiation was disabled, not skipped. Either the format needs a third
   non-Armed disposition for a skipped preparation, or the transaction's cache
   policy needs restating; the two artifacts currently disagree and no test
   exercises a cache-hit invocation.

2. **Application-lifetime evidence domain is underspecified.** Effect cells
   require the 44-byte process evidence shaped as eight audit-token words plus
   birth stamp with word 5 a positive PID (`storage.md:143-147, 154-156`;
   `format_model.py:90-97`). That shape comes from the socket peer capture
   (`LOCAL_PEERTOKEN`, `transaction.md:742`). The application lifetime is
   captured "from the host's running-application metadata"
   (`transaction.md:833-835`), which yields a PID and birth stamp but no audit
   token. The spec never says what fills the other seven words for the Code
   application, so two runtimes could encode the same capture differently,
   and "both cells must name the same application lifetime" (`storage.md:166`)
   is a byte comparison over undefined bytes. Fix the domain (zero fill as the
   canonical non-socket encoding, or a distinct 12-byte application field).

3. **No positive control for the multi-record states the transaction
   requires.** Every accepted image in `test_format.py` is one record plus
   fifteen empties (`image_for`, `:64-65`) or sixteen Receipts for sixteen
   distinct peers (`:416-435`). The cross-record invariants are exercised only
   as refusals (`:205-232`). A `validate_slots` that refused every same-peer
   Active + Waiter pair, a same-peer Waiter + Receipt, or a new peer's Partial
   beside an old peer's Receipt would pass the whole suite, yet the transaction
   requires all three (`transaction.md:131-134, 147-153, 152-153`; storage
   `:193-196`). Add accepted two-record images as the positive half of the
   cross-record controls.

4. **Immutable receipt equality is asserted, not measured.** The codec
   compares outcome for a retained Receipt (`format_model.py:617-618`,
   "conflicting immutable receipt") and the spec says equality "compares the
   entire typed value, including outcome" and that member order and whitespace
   are immaterial (`storage.md:209-213`). No test sends a conflicting outcome
   for a retained Receipt: the `outcome` variant uses an out-of-domain value
   (`test_format.py:398-399`) and is refused by the domain check, not the
   conflict check. No test sends a reordered or whitespace-padded valid
   receipt that must be accepted. A byte-comparing implementation, or one that
   dropped the outcome comparison, passes as written.

5. **Receiver admissibility is encoded with host phases and placed in the
   storage spec.** `read_receipt` branches on `expected.phase == "Receipt"`
   and takes an `unattached` flag (`format_model.py:540, 617-623`); the
   first-unattached test builds the companion's expected tuple from a host
   LocalRetired record (`test_format.py:448-451`). On the host a LocalRetired
   key never yields a wire receipt (`transaction.md:347-349, 445`); the
   unattached-retired descriptor is companion state (`CONTEXT.md:911-915`).
   The rule itself sits in the storage spec (`storage.md:213-216`) although it
   belongs to the transaction's receiver table (`transaction.md:541,
   546-551`). The seam is one notch too low: the storage format should fix
   the receipt value's domain and equality; which receipts a receiver state
   admits should be stated once, on the receiver side, and tested with a
   receiver-state fixture rather than a borrowed host phase.

6. **The "recovered page size" recheck is not post-recovery, and no control
   could tell.** The code comment and spec step 1 say page size is rechecked
   against recovered state before the ceiling (`format_model.py:438-443`;
   `storage.md:222-223`). By my reading of SQLite's pragma and btree code,
   `PRAGMA page_size` returns the header value cached at open and starts no
   read transaction, and hot-journal playback first happens inside the
   `max_page_count` pragma's schema verification, so the recheck precedes
   recovery. I have not run this; the suite injects no hot journal
   (`custom-native-storage-encoding.md:96-97`), so the claim is unmeasured
   either way. Separately, `size % 4096 == 0` (`format_model.py:428`) refuses
   before SQLite recovery and is not in the spec's step 1 text
   (`storage.md:220-223`): a torn final page that the rollback journal would
   have repaired becomes a repair case, an availability cost k83 inherits
   without being told.

7. **Structural tags read as evidence.** The retirement tag is fully derived
   from the cells ("NoNativeWork exactly when both cells are Absent, otherwise
   NativeQuiescent", `storage.md:184`; `format_model.py:215-218`), so
   NativeQuiescent carries no information a reader could not compute, while
   its name suggests a k62 witness. The effect disposition domain is a closed
   binary (NotIssued, Accounted) fixed before k62 names its result classes
   (`transaction.md:472-474`; k62 "Name what each result class proves"), with
   a versioned format change as the stated cost. State that both tags are
   structural, or reserve the domain for k62's classes; do not let the tag
   name stand in for the witness.

8. **Report and note claims not carried by the report.** Ruff and strict
   Pyright passes are claimed in the note and the task log but recorded
   nowhere in `verification.json`. Parametrized refusal cases are identified
   by opaque hashes (`test_format.py:95, 147`), so the report cannot say
   which field each case refused, and every refusal test accepts any
   `InvalidFormat`, so a case may refuse through an unintended check (for
   example, two Armed cells are refused by the focus-requires-Accounted rule,
   `format_model.py:171-175`, before the "at most one Armed" rule at
   `:180-183` is ever reached). Mutants run only their named case (stated,
   `custom-native-storage-encoding.md:69`). The hashes in the report do match
   the committed subjects; the 119-case count matches the collected list.

9. **Bounds-before-copy spans separate autocommit statements.** The shape
   check and the image fetch are separate statements with no read transaction
   between them (`format_model.py:466-491`, `isolation_level=None`). Under the
   sole-owner premise this is harmless; the reader is also the thing that
   would detect a foreign writer k87 has not yet excluded. One `BEGIN` or a
   single statement closes it.

10. **Accepted-set coverage gap.** The note claims literal records cover
    "both roles where valid" (`custom-native-storage-encoding.md:80`), but
    LocalRetired with LiveNoAttachment appears only with role Active
    (`test_format.py:85-86`); the Waiter form the spec permits
    (`storage.md:183`) is never accepted by a test.

Assessed and not findings: k91, k87, k83, k62, k63, k55 and k57 retain their
obligations as the k86 brief and the note's "Remaining boundary" state; no
ancestor closes on codec evidence; the six mutations are discriminating, in
particular the 1-KiB control, where disabling both page-size observations is
the only route to acceptance; the 4096-byte header check precedes the
1024-page ceiling; the ADR stance (no storage ADR while unadopted) passes the
three-part test, with the agreement point named.

## Decisions (running log)

- Bootstrapped from the mandate without graph tooling; read the producer's
  commit by handle and the current tree directly. No in-session reviewer: a
  review spends none.
- Findings 1 through 4 are worth acting on, so an integration is cut with the
  bare stem, carrying this review's handle and not the findings. The first
  live sibling after this review in k86 is the allocation design k91, so the
  integration is inserted ahead of it rather than appended.
