# custom-native-opening-retirement-k70

## Goal
Define retirement and recovery of a reserved native dialog that never obtained
a companion activation identity, without losing obligations or requiring an
otherwise healthy executor to exit.

## Context
Consume k69's committed narrow-review finding and the current candidate spec's
opening, durable ordering and recovery sections. Reservation precedes begin;
expiry can close the stream while its storage write is pending. A later
successful write leaves a live executor with a durable record but no complete
tuple. Existing terminal receipt and predecessor-exit rules do not supply
that phase's outcome. The opening/attachment composition is excluded from
both existing ownership abstractions.

## Done when
- Establish the owned representation and retirement conditions for
  provably-unsent begin, uncertain begin delivery and acceptance lost before
  attachment. Distinguish a live synchronized no-send witness from what a
  successor can establish from durable state after a crash.
- Preserve reserve-before-begin, no navigation before attachment, bounded
  capacity and exact old-owner correlation. Define local durable retirement
  without inventing a companion activation or receipt obligation when none
  exists. A timeout alone cannot delete a record or settle pending storage.
- Reconcile phase/recovery tables, glossary, parent spec and k67/k57 consumers.
  State atomic storage requirements for k67 without absorbing its initialization
  and damaged-storage design. Contest changed ownership rules with a bounded
  executable abstraction and discriminating interruption controls, or explain
  the separate executable seam that checks them.
- Cut a same-stem review-design leaf naming this producer before k67 consumes
  the changed contract; insert it at the first live sibling after this producer.
  No in-session reviewer duplicates that scheduled review.

## Boundaries
k67 owns storage initialization, durable mechanics and damaged-record repair;
k62 owns executor lease/effect quiescence; k63 owns physical command drain;
k57 owns actual-companion binding/reload and automatic keyboard delivery.
No shipping bridge, protocol adoption, installation, implementation planning
or custom-editor waiver. Substantial further work is externalized.
