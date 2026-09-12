module editorFocusOwnership_test {
  import editorFocusOwnership.* from "./editorFocusOwnership"

  action selected = init.then(enqueue).then(start).then(navigate).then(navigationSettled)
  action offered = selected.then(offer)
  action permitted = offered.then(readSettled).then(revalidate).then(revalidationSettled)
  action settled = permitted.then(effect).then(effectSettled).then(executorRetired)
  action finished = settled.then(receiveReceipt(1, 1, 1)).then(retire)

  run successfulFocusLifecycleTest = finished.expect(
    s.active == 0 and s.completed == Set(1) and s.effects.length() == 1 and safety)

  run timeoutRetainsNavigationTest = init.then(enqueue).then(start).then(navigate)
    .then(cancel).then(enqueue).expect(not(canRetire(s))).expect(not(canStart(s)))
    .expect(s.active == 1 and s.navPending and safety)
    .then(navigationSettled).then(retire).then(start)
    .expect(s.active == 2 and not(s.cancelled) and safety)

  run latestWaitingRequestTest = init.then(enqueue).then(start).then(navigate)
    .then(enqueue).then(enqueue).expect(s.waiting == 3 and s.active == 1)
    .then(navigationSettled).then(retire).then(start)
    .expect(s.active == 3 and not(s.completed.contains(2)) and safety)

  run waitingFocusLossIsStickyTest = init.then(enqueue).then(start).then(navigate)
    .then(enqueue).then(loseFocus).then(regainFocus)
    .then(navigationSettled).then(retire).then(start)
    .expect(s.active == 2 and s.cancelled)
    .expect(not(valid(s))).then(retire).expect(safety)

  run readyIsNotSettlementTest = offered.then(readSettled).then(cancel)
    .expect(not(canRetire(s))).then(observeNativeCancel).then(executorRetired)
    .expect(not(canRetire(s))).then(receiveReceipt(1, 1, 1)).then(retire).expect(safety)

  run cancelDuringRevalidationTest = offered.then(readSettled).then(revalidate)
    .then(cancel).then(revalidationSettled).expect(not(s.permit))
    .expect(not(canEffect(s))).then(observeNativeCancel).then(executorRetired)
    .then(receiveReceipt(1, 1, 1)).then(retire).expect(safety)

  run pendingSetterSurvivesCancellationTest = permitted.then(effect).then(cancel)
    .then(enqueue).then(observeNativeCancel).expect(s.nativePending)
    .expect(not(canRetire(s))).expect(s.nativePending and s.active == 1 and safety)
    .then(effectSettled).then(executorRetired).then(receiveReceipt(1, 1, 1))
    .then(retire).then(start).expect(s.active == 2 and safety)

  // A reachable counterexample to an unpromised stronger contract: the remote
  // cancellation has happened, but the executor has not observed it yet.
  run permitCancellationRaceTest = permitted.then(cancel).then(effect)
    .expect(s.cancelled and s.effects.length() == 1 and safety)

  run observedNativeCancellationStopsSetterTest = permitted
    .then(observeNativeCancel).expect(not(canEffect(s))).then(executorRetired)
    .expect(s.effects.length() == 0 and safety)

  run changedNativeCorrespondenceTest = permitted.then(invalidateNative)
    .expect(not(canEffect(s))).then(executorRetired)
    .then(receiveReceipt(1, 1, 1)).then(retire)
    .expect(s.effects.length() == 0 and safety)

  run foreignSettlementRefusedTest = settled
    .then(receiveReceipt(2, 1, 1)).expect(s.outstanding and not(s.receiptAccepted))
    .then(receiveReceipt(1, 2, 1)).expect(s.outstanding and not(s.receiptAccepted))
    .then(receiveReceipt(1, 1, 2)).expect(s.outstanding and not(s.receiptAccepted))
    .then(receiveReceipt(1, 1, 1)).then(retire).expect(safety)

  run lostSettlementReceiptTest = settled.then(loseReceipt).then(cancel)
    .then(receiveReceipt(1, 1, 1)).expect(s.outstanding and not(s.receiptAccepted))
    .expect(not(canRetire(s))).expect(not(canEffect(s)))
    .then(replayReceipt).then(receiveReceipt(1, 1, 1)).then(retire).expect(safety)

  run staleReceiptCannotReleaseNewOwnerTest = finished
    .then(enqueue).then(start).then(navigate).then(navigationSettled).then(offer)
    .then(receiveReceipt(1, 1, 1))
    .expect(s.active == 2 and s.outstanding and not(s.receiptAccepted) and safety)

  run duplicateReceiptDoesNotActTest = finished.then(receiveReceipt(1, 1, 1))
    .expect(s.active == 0 and s.effects.length() == 1 and safety)

  run disposalDrainsPendingWorkTest = permitted.then(effect).then(dispose)
    .expect(not(canEnqueue(s))).expect(not(canRetire(s))).then(observeNativeCancel)
    .then(effectSettled).then(executorRetired).then(receiveReceipt(1, 1, 1))
    .then(retire).expect(not(canStart(s))).expect(s.disposed and s.active == 0 and safety)

  run cancellationBeforeOfferTest = selected.then(cancel).expect(not(valid(s)))
    .then(retire).expect(s.nativeRequest == 0 and safety)
  // fail() is terminal: Quint 0.32's TypeScript backend does not assign the
  // following state for a successful failed-action assertion.
  run cannotRetirePendingNavigationTest = init.then(enqueue).then(start)
    .then(navigate).then(cancel).then(retire.fail())
  run cannotRetirePendingNativeTest = permitted.then(effect).then(cancel).then(retire.fail())
  run cannotStartAlongsideOwnerTest = offered.then(enqueue).then(start.fail())
  run cannotSetAfterLocalCancelTest = permitted.then(observeNativeCancel).then(effect.fail())
  run cannotRetirePendingExecutorTest = permitted.then(effect).then(executorRetired.fail())
  run cannotEnqueueAfterDisposeTest = init.then(dispose).then(enqueue.fail())
}
