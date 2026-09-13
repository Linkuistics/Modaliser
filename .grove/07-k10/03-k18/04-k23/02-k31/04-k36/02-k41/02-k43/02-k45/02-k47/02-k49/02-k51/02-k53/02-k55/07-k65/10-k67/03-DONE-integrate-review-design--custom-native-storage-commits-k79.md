# custom-native-storage-commits-k79

**Integrates:** custom-native-storage-commits-k78

## Goal
Triage the review's findings on the intact-store persistence candidate and
apply the real ones to the storage spec, the experimental storage model, its
tests, verifier and retained report, the research note, the transaction and
parent specs, the glossary and the consumer bodies, before
custom-native-storage-repair-k77 consumes the mechanism.

## Context
Read the findings from the review leaf's own commit; they are anchored to
`docs/research/rejected-native-editor-storage.md` and
`docs/research/custom-native-storage-commit-evidence/*` at `ca8a23b1`, which
no later change has touched. The producer's decisions are in
custom-native-storage-commits-k76 and the k67 brief; the prior chain is
k73–k75. The review ran nothing and spent no reviewer; this leaf may spend one
narrow reviewer on a non-mechanical change.

## Done when
- Each finding is classified and the accepted ones are applied in place: the
  storage spec's boot-scope, failure-table, settings and alternatives text;
  the model, test module and verifier where a rule or control changes, with
  the storage verifier rerun and the retained report refreshed only then; the
  research note's evidence statements; the transaction spec's ownership
  sentences; and the bodies of k77 and k57 where an obligation is newly
  assigned.
- Rejected findings are recorded with the reason in this leaf's running log,
  not silently dropped.
- The k77, k62, k63 and k57 boundaries are preserved: no repair design,
  runtime bridge, native focus effect, shipping wire method, implementation
  planning or custom-editor waiver is introduced here. Substantial redesign is
  externalised as a new producer review chain beside this leaf rather than
  absorbed.

## Notes
The most severe finding concerns whether k77's charter treats the ordinary
boot rollover as routine work or as repair; settle its assignment before k77
reads the storage candidate's boot scope. The remaining findings correct
divergences between the executable model and the spec's failure table and
narrow what the verifier and note claim. Process-crash atomicity still
certifies neither power-loss ordering nor native quiescence.

## Decisions (running log)

- Read the eight findings from review commit `8953a73f`, against producer
  `ca8a23b1`. Graph startup fails with the active pre-coordination/unverified
  generation error; no project, generation or coverage was established. Use
  bounded direct reads of the named evidence files; no other session is stopped.
- Finding 1 is an unclear/incomplete contract assignment: k77 must design routine
  boot rollover separately from damaged-store repair, including empty,
  LocalRetired, Partial and old Receipt cases and interrupted rollover. Accept
  the assignment, not the suggested phase-only shortcut: an old Partial cannot
  prove no attachment escaped if Bind persistence was lost. Independent freshness
  and the existing durability/quiescence prerequisites must still be established.
  No rollover algorithm is adopted in this integration.
- Finding 2 is a real evidence/contract divergence. Choose the review's explicit
  documentation alternative: pre-ownership refusal leaves no claim, but the
  current experimental owner retains every raised finish outcome for resolution,
  even a pre-BEGIN refusal. Record the extra seal/cancellation cost and add a
  direct oversized owned-write trace. The normative early-validation disposition
  remains required at runtime adoption; this experiment does not establish it.
- Finding 3 is a real trade-off: ambiguous classification permanently cancels the
  affected opening even when committed. Document that cost, with a later explicit
  selection requiring a new opening. No COMMIT retry is added; sole-connection
  serial ownership excludes competing readers/writers in this experiment, and
  any unexpected COMMIT error still takes the conservative ambiguous route.
- Finding 4 is actionable: match the failure source line as well as its message,
  give each mutation a unique assertion marker, require the revision expression
  for omitted COMMIT, and normalize object addresses in retained observations.
- Finding 5 is an unclear evidence claim: provisional refusal is pending-write
  exclusion; separately the committed Waiter guard enforces its peer's hold.
  Assign coordinator reentry during provisional identity contact to k57.
- Finding 6 is actionable deployment work: assign explicit 4096-byte page-size
  creation/validation and a wrong-page-size control to k77. The present probe
  assumes the linked SQLite default; do not claim it verifies page size.
- Findings 7 and 8 are unclear contracts: state DELETE's smaller recovery file
  set as the WAL trade-off, and distinguish Scheme admission policy from native
  atomic enforcement at both transaction ownership summaries. No new ADR is
  warranted before the candidate's unresolved adoption prerequisites are met.
- Final measurement: 48 named cases (43 storage traces plus five verifier checks)
  and all 13 exact-line/message mutation controls pass. A second final run
  reproduces each case/control and the entire report byte-for-byte; all four
  subject digests match current files before and after. The oversized owned
  refusal trace confirms the documented extra seal and sticky cancellation.
- Verifier controls reject wrong/missing lines and unrelated assertions; the
  first mutation run also rejected a real formatter-induced marker mismatch,
  corrected by keeping the marked assertion on one line. Ruff format/check and
  strict Pyright pass (Pyright requires pytest in its isolated tool environment).
  Local citation targets pass with an intentionally missing target rejected;
  the failure table retains all five complete rows. SQLite primary transaction,
  synchronization and WAL documentation supports the narrowed wording.
- No native bridge, ownership transition, repair algorithm or new ADR is adopted.
  No in-session reviewer was needed for these evidence/contract corrections.
  k77 retains the substantial boot/repair design and its required review; k62,
  k63 and k57 remain independent consumers. k67 still has live k77, so retirement
  closes no ancestor and requires no parent-chain cascade.
