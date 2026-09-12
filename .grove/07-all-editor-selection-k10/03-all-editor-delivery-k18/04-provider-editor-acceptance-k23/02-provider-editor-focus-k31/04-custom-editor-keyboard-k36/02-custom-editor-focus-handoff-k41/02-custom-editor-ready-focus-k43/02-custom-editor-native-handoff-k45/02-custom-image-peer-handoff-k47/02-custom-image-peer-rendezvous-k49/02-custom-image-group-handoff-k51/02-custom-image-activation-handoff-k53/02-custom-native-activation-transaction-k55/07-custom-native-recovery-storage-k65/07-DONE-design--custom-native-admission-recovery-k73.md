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

## Decisions (running log)

- Use the existing candidate and inert runtime seams. Graph startup fails with
  the incompatible active-generation diagnostic; no project, generation or
  coverage was established. Exact model/source reads provide bounded evidence.
  The initial jj change was empty. No GUI or host installation is needed.
- Persist Active/Waiter admission with reservation and atomically promote a
  waiter before attachment. Full Waiter after predecessor exclusion retires
  locally; Full Active remains attachment-possible. Promotion waits for durable
  predecessor retirement and same-peer receipt discharge/reclamation. Reject a
  separate attach-commit write: it adds a flush but cannot eliminate the
  commit-to-send receipt window. Delayed tuple binding loses the useful durable
  waiter identity and still needs promotion ordering.
- Retain exact cancelled/unattached tuples in two bounded dialog cells after
  stream closure, plus one retired receipt. Later begin frames carry the host's
  bounded retained-tuple snapshot; only unretained, unstarted cells/history may
  be evicted. Order begins by a companion-issued opening ticket, so a delayed
  older begin cannot apply stale retention. This adds bounded correlation data,
  not another native action or a query to reconstruct a missing activation.
- Extend the existing opening slice's mandatory live no-send disposition and
  add a composed admission/receiver abstraction. Plain Quint models durable
  commits, send/delivery, actor loss and conditional effect completion separately.
  Exact storage, power-loss barriers, stream fencing, physical slots and native
  effects remain external assumptions. The required tree review owns adversarial
  review; no competing in-session reviewer will be launched.
- A composed trace exposed a late-drain eviction: after receipt acceptance and
  durable host deletion, a new active tuple could recover while an old command
  still drained; that old drain overwrote the newer receipt history. Preserve
  history by companion ticket order, not completion order. The named trace
  failed before this change and passes after it. Keep the old command owned
  independently of both receipt acceptance and newer no-effect recovery.
- Preserve the explicit waiter-first recovery order in the composed guards:
  after predecessor exclusion, reclaim that predecessor's Waiter before
  emitting the Active receipt. A separate trace with effect completion already
  established contests the order, so it is not masked by the armed-effect guard.
  The model also checks retained receiver state before receipt creation and at
  most one unreclaimed same-peer receipt.
- The candidate, parent spec and glossary now use one role/phase vocabulary.
  k67 carries concrete reserve/Bind/promotion/reclamation and power-loss duties;
  k57 carries the retained-snapshot/ticket, receiver, stream and late-drain checks.
  Inserted same-stem review custom-native-admission-recovery-k74 before k67.
  No ADR is adopted for this unshipped candidate; the adoption checklist names
  the new retention/admission decision and its alternatives.
- Final contract/model comparison tightened startup admission: a successor
  cannot open a new waiter behind an unrecovered predecessor Active. That rule
  has its own named refusal trace and mutation, separate from promotion guards.
- Verification completed with Quint 0.32.0: the admission verifier passes 45
  named traces, rejects all 22 named mutations and samples 2,000 bounded traces;
  the changed opening verifier passes 35 named traces, rejects 13 mutations and
  samples 6,000 traces. Both retain before/after subject hashes. The README
  records unreached sampled witnesses and explicit platform/queue exclusions.
  Recomputed hashes and changed-byte controls confirm the report subjects and
  complete mutation test partitions. Documentation/diff checks pass; no
  production source, GUI or installation changed. k74 and k67 remain live in
  k65, so no parent-chain closure is due.
