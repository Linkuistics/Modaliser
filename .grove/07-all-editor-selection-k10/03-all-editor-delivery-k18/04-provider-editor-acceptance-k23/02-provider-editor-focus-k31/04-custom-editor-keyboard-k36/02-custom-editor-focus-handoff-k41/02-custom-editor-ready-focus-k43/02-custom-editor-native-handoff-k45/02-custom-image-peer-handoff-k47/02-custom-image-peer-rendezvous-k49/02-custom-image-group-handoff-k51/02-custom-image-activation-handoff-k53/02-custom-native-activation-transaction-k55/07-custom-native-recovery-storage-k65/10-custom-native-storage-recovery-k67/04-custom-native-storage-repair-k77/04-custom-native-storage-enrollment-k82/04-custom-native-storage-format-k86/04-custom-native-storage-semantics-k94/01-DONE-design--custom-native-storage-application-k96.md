# custom-native-storage-application-k96


## Goal
Define a canonical host-owned application binding for native effect records,
separate from the socket peer's kernel audit evidence.



## Context
Read the k94 parent, current storage/transaction specs and encoding experiment.
The existing Effect stores Process audit words although capture only obtains an
NSRunningApplication. No kernel token may be invented from a PID or launch date.

## Done when
- State the exact live capture/equality rule, owner namespace, canonical bytes,
  invalidation and successor limits. Keep target authority in the host.
- Reconcile both specs, glossary and encoding research with the executable
  byte representation and bounded capture fixture. Test equal/different live
  observations, PID changes, invalid domains, unused bytes and old-format refusal.
- Preserve k93's positive multi-record/Waiter and receipt equality controls;
  regenerate the encoding report from frozen subjects with live mutation controls.
- Cut a same-stem review-design naming this producer before cache/receiver work
  consumes it. Keep k94 and every ancestor live.

## Notes
No native capture, native completion witness, cache-transition redesign,
companion receiver implementation, read recovery, allocation or production use.
The subsequent cache and receiver producers retain k94's remaining criteria.

## Decisions (running log)

- Apple directs process comparison through NSRunningApplication.isEqual rather
  than PID; its PID may change and its object survives termination. Use retained
  live application equality plus unchanged positive PID and supported/running
  checks. A host-owned ordinal labels that retained capture under the original
  executor identity. It is not a kernel process-lifetime certificate and cannot
  reconstitute a live application in a successor.
- Serialize original executor (16 bytes), capture ordinal (8), captured PID (4)
  and 16 zero bytes in each present effect's 44-byte application binding. The
  ordinal never repeats in that executor and exhaustion refuses. A fresh binding
  after invalidation may name the same physical process conservatively. Version
  the experimental store to 2, with digest domain MDLSTR02, so old audit-shaped
  effect bytes are never silently reinterpreted. The receipt projection stays 1.
- Keep socket peer Process evidence unchanged. Use the current Python codec and
  a bounded capture fixture for the mapping; AppKit equality, metadata freshness
  and actual AX target association remain runtime evidence, not modeled facts.
  Tree review owns the adversarial read; no in-session reviewer is added.
- The canonical application-byte positive control fails against the prior
  Process decoder, then passes with the separated ApplicationBinding type.
  The frozen encoding verifier passes all 167 collected cases and kills all
  18 named mutations at their exact case/message/assertion line. Ruff, format
  checking and strict Pyright pass; the report retains the four before/after
  subject digests. Prior multi-record, Waiter and receipt equality controls remain.
- custom-native-storage-application-k99 reviews this producer before k97's
  cache-transition model and k98's bounded receiver fixture. Native AppKit
  observations and native completion remain runtime prerequisites. No Quint
  transition changed or was rerun; the capture fixture is the new bounded seam.
- Added a direct ordinal-recycling control at explicit invalidation, beyond
  clearing the retained entry. The final frozen run passes the same 167 cases
  and all 19 assertion-specific mutations, including that control; quality
  checks remain green. No producer source changed during either measurement.
- Retirement check: k99, k97 and k98 remain live under k94, so no node closes
  and no parent cascade is due. The canonical binding, source-bounded live
  equality contract, representation and report complete this child; cache
  transitions, receiver admission and downstream evidence remain explicit.
