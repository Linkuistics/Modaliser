module editorExecutorLifecycle_test {
  import editorExecutorLifecycle.* from "./editorExecutorLifecycle"

  action attached = init.then(request(1)).then(attach(1))
  action offered = attached.then(navigate(1)).then(commandSettled(1)).then(offer(1))
  action preparing = offered.then(arm(1, Preparing)).then(issue(1))
  action prepared = preparing.then(nativeCompleted(1))
  action ready = prepared.then(read(1)).then(nativeCompleted(1))
  action permitted = ready.then(permit(1))
  action focusing = permitted.then(arm(1, Focusing)).then(issue(1))
  action retired = focusing.then(nativeCompleted(1)).then(retireNative(1))

  run nativeReleaseRetainsReceiptTest = retired
    .expect(s.slot == 0 and s.jobs.get(1).stored and s.records.contains(1))
    .then(crash).then(restart)
    .expect(s.slot == 0 and s.jobs.get(1).stored and safety)

  run lostDoneDoesNotBlockOtherPeerTest = retired.then(request(2))
    .expect(s.reply == Admitted and s.slot == 2 and s.peers.get(1).active == 1)
    .expect(not(s.jobs.get(1).accepted) and safety)
    .then(attach(2)).then(offer(2)).then(arm(2, Preparing)).then(issue(2))
    .expect(s.jobs.get(2).pending == Preparing and safety)

  run localCommandDrainIsSeparateTest = attached.then(navigate(1)).then(cancel(1))
    .then(retireNative(1)).then(receipt(1, 1, 1, 1))
    .expect(s.reply == ReceiptAccepted and s.jobs.get(1).command)
    .then(request(2)).expect(s.reply == Admitted and s.slot == 2)
    .then(commandSettled(1)).then(drain(1))
    .expect(s.peers.get(1).active == 0 and s.peers.get(2).active == 2 and safety)

  run lateOfferAfterEarlyNativeRetirementTest = attached.then(cancel(1))
    .then(retireNative(1)).then(offer(1))
    .expect(s.jobs.get(1).outstanding and not(canArm(s, 1, Preparing)))
    .then(request(2)).expect(s.reply == Admitted and s.slot == 2)
    .then(receipt(1, 1, 1, 1)).then(drain(1))
    .expect(s.peers.get(2).active == 2 and safety)

  run cannotDrainPendingCommandTest = attached.then(navigate(1)).then(cancel(1))
    .then(retireNative(1)).then(receipt(1, 1, 1, 1)).then(drain(1).fail())

  run busyDoesNotCancelUnrelatedSelectionTest = init.then(request(2)).then(attach(1))
    .then(navigate(1)).then(cancel(1)).then(retireNative(1)).then(request(1))
    .then(request(2)).expect(s.reply == Busy and s.peers.get(2).active == 1)
    .expect(s.jobs.get(1).command and not(s.jobs.get(1).peerCancelled) and safety)

  run unarmedCrashRecoveryKeepsOriginalTupleTest = offered.then(crash).then(restart)
    .expect(s.executor == 2 and s.slot == 1).then(retireNative(1))
    .then(receipt(1, 1, 2, 1)).expect(s.reply == Refused)
    .then(receipt(1, 1, 1, 1)).expect(s.reply == ReceiptAccepted)
    .then(drain(1)).then(evictReceipt(1)).then(request(1))
    .expect(s.jobs.get(2).executor == 2 and s.recovered == Set(1) and safety)

  run liveDisconnectedExecutorCannotBeReplacedTest = preparing.then(disconnect(1))
    .then(restart.fail())

  run crashAfterArmingIsNotQuiescenceTest = offered.then(arm(1, Preparing))
    .then(crash).then(restart).expect(not(canRetire(s, 1)))
    .then(request(2)).expect(s.reply == Busy and s.diskSlot == 1 and safety)
    .then(certifyQuiescence(1)).then(retireNative(1))
    .expect(s.recovered == Set(1) and safety)

  run pendingEffectOutlivesExecutorTest = preparing.then(crash).then(restart)
    .expect(s.jobs.get(1).debt and s.diskSlot == 1)
    .then(request(2)).expect(s.reply == Busy)
    .then(lateEffect(1)).expect(not(canRetire(s, 1)))
    .then(certifyQuiescence(1)).then(retireNative(1)).then(request(2))
    .expect(s.reply == Admitted and s.delivered == Set(1) and safety)

  run cannotCertifyUndeliveredEffectTest = preparing.then(crash).then(restart)
    .then(certifyQuiescence(1).fail())

  run pendingFocusOutlivesExecutorTest = focusing.then(crash).then(restart)
    .expect(s.jobs.get(1).debt and not(canRetire(s, 1)))
    .then(lateEffect(1)).expect(not(canRetire(s, 1)))
    .then(certifyQuiescence(1)).then(retireNative(1))
    .expect(s.jobs.get(1).focusUsed and s.recovered == Set(1) and safety)

  run preparationCancellationRetainsCallTest = preparing.then(cancel(1))
    .expect(not(canRetire(s, 1))).then(request(2)).expect(s.reply == Busy)
    .then(nativeCompleted(1)).then(retireNative(1))
    .expect(s.slot == 0 and s.jobs.get(1).prepared and safety)

  run timeoutReturnDoesNotSettleEffectTest = focusing.then(returnUncertain(1))
    .expect(s.jobs.get(1).pending == NoCall and s.jobs.get(1).debt)
    .expect(not(canRetire(s, 1))).then(lateEffect(1))
    .expect(not(canRetire(s, 1))).then(certifyQuiescence(1)).then(retireNative(1))
    .expect(safety)

  run permitWaitExpiryRetiresTest = ready.then(expire(1)).then(retireNative(1))
    .expect(s.slot == 0 and not(s.jobs.get(1).focusUsed) and safety)

  run expiryCannotReleasePendingPreparationTest = preparing.then(expire(1))
    .then(retireNative(1).fail())

  run foreignReceiptRefusedTest = retired
    .then(receipt(2, 1, 1, 1)).expect(s.reply == Refused)
    .then(receipt(1, 2, 1, 1)).expect(s.reply == Refused)
    .then(receipt(1, 1, 2, 1)).expect(s.reply == Refused)
    .expect(s.peers.get(1).active == 1 and s.jobs.get(1).outstanding and safety)

  run closedPeerDoesNotReleaseNativeTest = preparing.then(replacePeer(1))
    .then(peerExited(1, 1))
    .then(request(2)).expect(s.reply == Busy and s.diskSlot == 1)
    .then(cancel(1)).then(nativeCompleted(1)).then(retireNative(1))
    .then(receipt(1, 1, 1, 1)).expect(s.reply == Refused)
    .then(evictReceipt(1)).then(request(2)).expect(s.reply == Admitted and safety)

  run replacedPeerAfterRetirementNeedsNoDoneTest = retired.then(replacePeer(1))
    .then(peerExited(1, 1))
    .then(evictReceipt(1)).then(request(2))
    .expect(s.reply == Admitted and s.records == Set(2) and safety)

  run replacementAddressIsNotRetirementTest = retired.then(replacePeer(1))
    .then(evictReceipt(1).fail())

  run laterExplicitSelectionReplaysReceiptTest = retired.then(request(1))
    .expect(s.reply == Busy).then(receipt(1, 1, 1, 1))
    .then(drain(1)).then(receipt(1, 1, 1, 1)).expect(s.reply == FullyRetired)
    .then(evictReceipt(1)).then(request(1)).expect(s.reply == Admitted and s.slot == 2)
    .then(receipt(1, 1, 1, 1))
    .expect(s.peers.get(1).active == 2 and not(s.jobs.get(2).accepted) and safety)

  run boundedReceiptCapacityTest = retired.then(request(2)).then(cancel(2))
    .then(retireNative(2)).then(replacePeer(1)).then(replacePeer(2))
    .then(request(1)).expect(s.reply == Busy and s.records == Set(1, 2))
    .then(peerExited(1, 1)).then(evictReceipt(1)).then(request(1))
    .expect(s.reply == Admitted and s.records == Set(2, 3) and safety)

  run evictedCompanionReceiptCannotChangeNewerHistoryTest = retired
    .then(receipt(1, 1, 1, 1)).then(drain(1)).then(evictReceipt(1))
    .then(request(1)).then(cancel(2)).then(retireNative(2))
    .then(receipt(1, 1, 1, 2)).then(drain(1))
    .then(receipt(1, 1, 1, 1))
    .expect(s.reply == Refused and s.peers.get(1).recent == 2 and safety)

  run cannotEvictUnsettledRecordTest = preparing.then(evictReceipt(1).fail())

  run staleNativeCallbackCannotAffectSuccessorTest = retired
    .then(receipt(1, 1, 1, 1)).then(drain(1)).then(evictReceipt(1))
    .then(request(1)).then(attach(2)).then(offer(2)).then(issue(1).fail())

  run observedCancellationPreventsWriteTest = permitted.then(arm(1, Focusing))
    .then(cancel(1)).then(issue(1).fail())

  run latePermitAfterCancellationTest = ready.then(cancel(1)).then(permit(1))
    .expect(s.jobs.get(1).permit and not(canArm(s, 1, Focusing)))
    .then(retireNative(1)).expect(not(s.jobs.get(1).focusUsed) and safety)

  run cannotRepeatFocusTest = retired.then(arm(1, Focusing).fail())

  run cannotRepeatOfferTest = offered.then(offer(1).fail())

  run certificateBeforeIssueDoesNotCoverLaterEffectTest = offered
    .then(arm(1, Preparing)).then(certifyQuiescence(1)).then(issue(1))
    .then(returnUncertain(1)).then(lateEffect(1))
    .expect(not(canRetire(s, 1))).then(certifyQuiescence(1)).then(retireNative(1))
    .expect(safety)

  run oldCommandCallbackKeepsNewPeerTest = attached.then(navigate(1)).then(cancel(1))
    .then(retireNative(1)).then(replacePeer(1)).then(peerExited(1, 1)).then(evictReceipt(1))
    .then(request(1)).then(attach(2)).then(commandSettled(1))
    .expect(s.peers.get(1).active == 2 and not(s.jobs.get(2).peerCancelled) and safety)

  run socketLossDoesNotReclaimReceiptTest = retired.then(disconnect(1))
    .then(replacePeer(1)).then(request(2))
    .expect(s.records.contains(1) and not(s.jobs.get(1).accepted))
    .then(evictReceipt(1).fail())

  run fullTableReclaimsDeadBeforeRefusalTest = retired.then(request(2))
    .then(cancel(2)).then(retireNative(2))
    .then(replacePeer(1)).then(replacePeer(2))
    .expect(s.records == Set(1, 2))
    .then(peerExited(1, 1)).then(request(1))
    .expect(s.reply == Admitted and s.records == Set(2, 3) and safety)

  run unknownProbeRetainsFullTableTest = retired.then(request(2))
    .then(cancel(2)).then(retireNative(2))
    .then(replacePeer(1)).then(replacePeer(2))
    .then(peerExited(1, 1)).then(probeUnavailable(1, 1)).then(request(1))
    .expect(s.reply == Busy and s.records == Set(1, 2))
    .then(probeAvailable(1, 1)).then(request(1))
    .expect(s.reply == Admitted and s.records == Set(2, 3) and safety)

  run peerExitDoesNotSettleEffectTest = focusing.then(peerExited(1, 1))
    .then(replacePeer(1)).then(request(2))
    .expect(s.reply == Busy and s.diskSlot == 1 and s.records == Set(1))
    .expect(s.jobs.get(1).debt and s.jobs.get(1).pending == Focusing and safety)
    .then(evictReceipt(1).fail())

  run twentyReplacementsWithLostReceiptsTest = init.then(20.reps(i =>
    request(1).expect(s.reply == Admitted and s.next == i + 1)
      .then(attach(s.slot)).then(cancel(s.slot)).then(retireNative(s.slot))
      .expect(s.records.size() == 1 and not(s.jobs.get(i + 1).accepted) and safety)
      .then(peerExited(1, s.peers.get(1).generation)).then(replacePeer(1))
  )).expect(s.next == 20 and s.reclaimed.size() == 19 and s.records == Set(20))

  run deadCurrentAddressIsRefusedTest = init.then(peerExited(1, 1)).then(request(1))
    .expect(s.reply == Busy and s.next == 0 and safety)
}
