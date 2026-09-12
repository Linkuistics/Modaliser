// Ownership abstraction for vscode-native-editor-transaction.md.
// One activation service and external executor events, not a wire implementation.
// The three-request bound limits this instance's exploration, not the protocol.
// Local/native cancellation are separate observations: a sent permit can race
// remote cancellation. Identity booleans do not prove actual native correspondence.
// No claims about wall-clock time, framing, process death, status rendering,
// native focus or the truthfulness of a production settlement receipt.
module editorFocusOwnership {
  type NativePhase = None | Reading | Ready | Setting | Finished
  type State = {
    active: int, waiting: int, newest: int,
    cancelled: bool, waitingCancelled: bool, focused: bool, disposed: bool,
    selected: bool, navPending: bool, layoutPending: bool,
    outstanding: bool, nativeRequest: int, nativePhase: NativePhase,
    nativePending: bool, nativeCancelled: bool, nativeRetired: bool,
    permit: bool, nativeChecks: bool, receipt: int, receiptAccepted: bool,
    receipts: Set[int],
    completed: Set[int], effects: List[(int, bool)],
  }
  var s: State

  action init = s' = {
    active: 0, waiting: 0, newest: 0,
    cancelled: false, waitingCancelled: false, focused: true, disposed: false,
    selected: false, navPending: false, layoutPending: false,
    outstanding: false, nativeRequest: 0, nativePhase: None,
    nativePending: false, nativeCancelled: false, nativeRetired: true,
    permit: false, nativeChecks: true, receipt: 0, receiptAccepted: false,
    receipts: Set(),
    completed: Set(), effects: List(),
  }

  pure def canEnqueue(x: State): bool = not(x.disposed) and x.newest < 3
  pure def enqueued(x: State): State = { ...x,
    newest: x.newest + 1, waiting: x.newest + 1,
    waitingCancelled: not(x.focused),
    cancelled: x.cancelled or x.active != 0,
  }
  action enqueue = all { canEnqueue(s), s' = enqueued(s) }
  pure def canStart(x: State): bool = x.active == 0 and x.waiting != 0 and
    not(x.disposed) and not(x.navPending) and not(x.outstanding)
  pure def started(x: State): State = { ...x,
    active: x.waiting, waiting: 0, cancelled: x.waitingCancelled or not(x.focused),
    selected: false, receiptAccepted: false,
  }
  action start = all { canStart(s), s' = started(s) }

  pure def valid(x: State): bool =
    x.active != 0 and x.focused and not(x.cancelled) and not(x.disposed)
  action navigate = all {
    valid(s), not(s.selected), not(s.navPending), not(s.outstanding),
    s' = { ...s, navPending: true },
  }
  action navigationSettled = all {
    s.navPending, not(s.layoutPending),
    s' = { ...s, navPending: false, selected: true },
  }
  action cancel = all {
    s.active != 0, not(s.cancelled), s' = { ...s, cancelled: true },
  }
  action loseFocus = all {
    s.focused,
    s' = { ...s, focused: false, cancelled: true, waitingCancelled: true },
  }
  action regainFocus = all {
    not(s.focused), s' = { ...s, focused: true },
  }
  action dispose = all {
    not(s.disposed),
    s' = { ...s, disposed: true, cancelled: true, waiting: 0 },
  }
  pure def canRetire(x: State): bool = x.active != 0 and
    not(x.navPending) and not(x.outstanding) and
    (x.cancelled or (x.nativeRequest == x.active and x.nativeRetired))
  pure def retired(x: State): State = { ...x,
    active: 0, selected: false, completed: x.completed.union(Set(x.active)),
  }
  action retire = all { canRetire(s), s' = retired(s) }

  // Offering reserves the worker even before delivery is known. Reading
  // represents an outstanding read or one the emitted offer can still start.
  action offer = all {
    valid(s), s.selected, not(s.navPending), not(s.outstanding),
    s.nativeRequest != s.active,
    s' = { ...s, outstanding: true, nativeRequest: s.active,
      nativePhase: Reading, nativePending: true, nativeRetired: false,
      nativeCancelled: false, permit: false, receipt: 0 },
  }
  action readSettled = all {
    s.nativePending, s.nativePhase == Reading,
    s' = { ...s, nativePending: false, nativePhase: Ready },
  }
  action revalidate = all {
    valid(s), s.outstanding, s.nativePhase == Ready, not(s.nativeCancelled),
    not(s.nativePending), not(s.navPending), not(s.permit),
    s' = { ...s, navPending: true, layoutPending: true },
  }
  // Final public layout/selector revalidation includes an await. A cancellation
  // during that await prevents permission even if selection later looks valid.
  action revalidationSettled = all {
    s.layoutPending,
    s' = { ...s, navPending: false, layoutPending: false,
      permit: valid(s) and not(s.nativeRetired) },
  }
  action invalidateNative = all {
    s.nativeChecks, s' = { ...s, nativeChecks: false },
  }
  // The executor observes cancellation independently. It never reads the
  // companion's cancellation bit in effect(), so a sent permit can race it.
  action observeNativeCancel = all {
    s.outstanding, not(s.nativeCancelled),
    s' = { ...s, nativeCancelled: true },
  }
  pure def canEffect(x: State): bool = x.permit and x.nativePhase == Ready and
    not(x.nativePending) and not(x.nativeRetired) and
    not(x.nativeCancelled) and x.nativeChecks
  pure def effected(x: State): State = { ...x,
    nativePhase: Setting, nativePending: true, permit: false,
    effects: x.effects.append((x.nativeRequest, x.nativeCancelled)),
  }
  action effect = all { canEffect(s), s' = effected(s) }
  // This abstracts setter + any bounded confirmation reads into one pending
  // native operation. It says nothing about AXFocused or the key destination.
  action effectSettled = all {
    s.nativePending, s.nativePhase == Setting,
    s' = { ...s, nativePending: false, nativePhase: Finished },
  }
  action executorRetired = all {
    s.outstanding, not(s.nativePending), not(s.nativeRetired),
    s.nativePhase == Finished or s.nativeCancelled or not(s.nativeChecks),
    s' = { ...s, nativeRetired: true, permit: false, receipt: s.nativeRequest,
      receipts: s.receipts.union(Set(s.nativeRequest)) },
  }
  action loseReceipt = all {
    s.receipt != 0,
    s' = { ...s, receipt: 0, receipts: s.receipts.exclude(Set(s.receipt)) },
  }
  action replayReceipt = all {
    s.nativeRetired, s.nativeRequest != 0, s.receipt == 0,
    s' = { ...s, receipt: s.nativeRequest,
      receipts: s.receipts.union(Set(s.nativeRequest)) },
  }
  // One addressed peer and executor instance; 2 represents a foreign identity.
  // Refusal is an observable transition. Receipt truthfulness is assumed at
  // emission, not derived from wire input by a mythical native-state read.
  pure def matches(x: State, peer: int, actor: int, request: int): bool =
    peer == 1 and actor == 1 and request == x.active and
    request != 0 and x.receipts.contains(request) and x.outstanding
  pure def received(x: State, peer: int, actor: int, request: int): State =
    if (matches(x, peer, actor, request))
      { ...x, outstanding: false, receiptAccepted: true }
    else { ...x, receiptAccepted: false }
  action receiveReceipt(peer: int, actor: int, request: int): bool =
    s' = received(s, peer, actor, request)

  // Check properties from actual pending/retired state, not only owner flags.
  val ownsExternalWork = not(s.nativeRetired) implies
    (s.active == s.nativeRequest and s.outstanding)
  val ownsNavigation = s.navPending implies s.active != 0
  val noOverlappingCalls = not(s.navPending and s.nativePending)
  val noEffectAfterLocalCancel = s.effects.foldl(true, (ok, e) => ok and not(e._2))
  val oneSetterPerRequest =
    s.effects.foldl(Set(), (requests, e) => requests.union(Set(e._1))).size() == s.effects.length()
  val safety = ownsExternalWork and ownsNavigation and noOverlappingCalls and
    noEffectAfterLocalCancel and oneSetterPerRequest

  action step = any {
    enqueue, start, navigate, navigationSettled, cancel,
    loseFocus, regainFocus, dispose, retire,
    offer, readSettled, revalidate, revalidationSettled, invalidateNative,
    observeNativeCancel, effect, effectSettled, executorRetired,
    loseReceipt, replayReceipt,
    receiveReceipt(1, 1, s.receipt),
    receiveReceipt(2, 1, s.receipt),
    receiveReceipt(1, 2, s.receipt),
    receiveReceipt(1, 1, 0),
  }
  val witnessedEnqueue = s.waiting != 0
  val witnessedNavigation = s.navPending
  val witnessedSelected = s.selected
  val witnessedOffer = s.outstanding
  val witnessedRevalidation = s.layoutPending
  val witnessedPermit = s.permit
  val witnessedEffect = s.effects.length() > 0
  val witnessedDrain = s.cancelled and s.outstanding and s.nativePending
  val witnessedLostReceipt = s.nativeRetired and s.outstanding and s.receipt == 0
  val witnessedReceipt = s.receiptAccepted
  val witnessedRetirement = s.completed.size() > 0

  // A strict subset of step, used only to expose deep successful paths that
  // early cancellation/disposal starve in unfocused random sampling.
  action steadyStep = any {
    enqueue, start, navigate, navigationSettled, retire,
    offer, readSettled, revalidate, revalidationSettled,
    effect, effectSettled, executorRetired, receiveReceipt(1, 1, s.receipt),
  }
}
