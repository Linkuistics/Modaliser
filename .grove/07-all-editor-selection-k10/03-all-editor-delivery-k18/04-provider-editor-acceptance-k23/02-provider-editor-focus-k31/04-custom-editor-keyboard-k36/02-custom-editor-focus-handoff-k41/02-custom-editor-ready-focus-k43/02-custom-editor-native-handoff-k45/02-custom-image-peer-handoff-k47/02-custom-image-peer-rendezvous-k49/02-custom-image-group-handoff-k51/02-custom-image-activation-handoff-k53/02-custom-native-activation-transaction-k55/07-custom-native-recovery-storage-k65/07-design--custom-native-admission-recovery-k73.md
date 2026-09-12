# custom-native-admission-recovery-k73


## Goal
Define recoverable admission and bounded receipt discharge for an active opening
and its same-peer unattached waiter, including executor loss before attachment.



## Context
Integration custom-native-opening-retirement-k72 verifies the connected recovery
gaps in review custom-native-opening-retirement-k71 at commit 00779a49. Read the
candidate transaction's opening, recovery, receiver and capacity rules and the
opening model's newly explicit limits. The original producer is
custom-native-opening-retirement-k70. This is a redesign before storage
consumption, not an accepted permanent-refusal cost.

## Done when
- Specify the receiver's first matching executor-lost receipt after it retired
  an unattached activation on EOF/cancel, including lost acknowledgement,
  conflicting/foreign receipt, eviction and later same-peer work. Prove bounded
  retention and safe discharge without assuming the companion always accepts
  or requiring a healthy peer to restart for a no-effect opening.
- Define durable active/waiter distinction and promotion before attachment.
  Evaluate an explicit attachment-commitment write versus delayed tuple binding
  or durable admission. Record the chosen alternative and its cost; a crash
  between commitment and send still needs a discharge rule. Specify recovery
  order for two same-peer records, with an armed active record and Full waiter.
  Waiter retirement must neither release the active native slot nor overrun
  the one-retired-receipt, two-stream and 16-total-slot bounds.
- Keep live no-attachment retirement mandatory when the synchronized witness
  exists. Make the opening abstraction agree: canRetireNative currently allows
  a live Full no-send receipt. Extend or compose the bounded model to contest
  active/waiter recovery and actual receiver refusal/retention, rather than
  modelling unconditional acknowledgement. Add named traces and discriminating
  mutations for the changed rules; rerun relevant verifiers with input digests.
- Cover cancellation/expiry and crash around reserve, bind, promotion,
  attachment commitment/send, local retirement, receipt acceptance and deletion.
  Retain Partial boot/durability assumptions; model events do not prove storage
  persistence, physical slot reuse, native quiescence or command confinement.
- Reconcile candidate spec, parent spec, glossary, model README and the concrete
  transition list for custom-native-storage-recovery-k67 and runtime checks for
  custom-native-transaction-overlay-k57. Keep k62/k63 boundaries.
- Cut a same-stem review-design leaf naming this producer, placed before k67
  consumes its changed contract. No in-session review competes with that planned
  review. Substantial unrelated platform questions remain separate work.

## Notes
Storage initialization, actual durable ordering and damaged-record repair stay
with k67. Native-effect/executor exclusion stays k62; physical command drain
stays k63. No shipping bridge, GUI experiment, installation, implementation plan
or custom-editor waiver is earned by this conditional design.
