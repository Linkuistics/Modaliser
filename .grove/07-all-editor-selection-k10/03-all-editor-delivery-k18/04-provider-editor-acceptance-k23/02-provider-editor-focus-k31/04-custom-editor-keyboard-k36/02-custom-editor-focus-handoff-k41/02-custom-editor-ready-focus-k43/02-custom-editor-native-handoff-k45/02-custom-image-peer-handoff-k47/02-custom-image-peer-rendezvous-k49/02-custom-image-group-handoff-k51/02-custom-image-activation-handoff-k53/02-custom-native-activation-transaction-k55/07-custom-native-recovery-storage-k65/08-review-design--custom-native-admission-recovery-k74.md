# custom-native-admission-recovery-k74

**Reviews:** custom-native-admission-recovery-k73

## Goal
Adversarially inspect the durable admission and bounded receipt-discharge
candidate before custom-native-storage-recovery-k67 consumes it.

## Context
Read the producer's committed diff, candidate transaction spec, parent spec,
glossary and models README. Inspect editorAdmissionRecovery.qnt, its test module,
verifier and retained report, plus the changed live no-send rule in the opening
slice. No in-session reviewer was spent. This is a conditional protocol design,
not a shipping bridge or native-effect proof.

## Done when
- Contest the receiver's two descriptor cells and one retired receipt: first
  executor-lost after unattached EOF, lost ACK, conflicting/foreign/unknown
  receipts, permitted eviction, another same-peer opening and an old command
  draining after a newer receipt. Verify exact tuple/ticket correlation and
  that old callbacks cannot overwrite newer history or cancel a successor.
- Contest retained-tuple snapshots under delayed, dropped, reordered and
  peer-first-closed streams. Check the host's Bind-or-retire fence, peer-issued
  ticket ordering, duplicate/invalid lists, cell/stream bounds and whether a
  legitimate unresolved Full Active receipt can ever lose its receiver.
- Contest durable Active/Waiter roles, atomic promotion, crash/expiry around
  reserve, Bind, promotion, send, retirement and deletion. Include an armed
  Active plus Full Waiter, late journal completion and acknowledgement whose
  durable deletion failed. Verify local waiter retirement never releases the
  Active slot and live no-send retirement stays mandatory.
- Check the alternatives and their costs: separate attach commitment, delayed
  tuple binding, durable admission and receipt retention. Reject any inference
  that process exit, a model event or storage callback supplies disk durability,
  native quiescence or physical command drain.
- Read predicates and mutation anchors, not only trace names. Check complete
  test partitions, subject hashes, sampled witness gaps and that the composed
  slice's restrictions/external assumptions are represented honestly. The old
  worker/lifecycle models are not imported; do not infer full composition.
- Verify concrete storage transitions reach k67 and runtime stream/queue checks
  reach k57. Preserve k62/k63 and actual-companion binding/reload requirements.
  Produce findings only; if needed, insert integration before k67.

## Notes
No in-session reviewer, GUI work, implementation planning, installation or
custom-editor waiver. The fresh-context review owns the remaining design doubt.
