// Bounded opening ownership abstraction; not a storage or transport adapter.
// Identity capture has already succeeded. Storage commits and notifications are
// separate events; completion may race expiry or executor crash. Exclusion of
// a dead predecessor and truthful, serialized journal commits are assumptions.
// This slice stops before native offers. Queue composition, platform durability,
// damaged storage, executor/peer identity witnesses and AX effects are excluded.
module editorOpeningRetirement {
  type Disk = Empty | Partial | Full | LocalRetired | NativeReceipt
  type Write = NoWrite | Reserve | Bind | RetireLocal | RetireNative | Reclaim
  type Job = {
    owner: int, held: bool, disk: Disk, pending: Write,
    cancelled: bool, closed: bool, beginIssued: bool, accepted: bool,
    attachIssued: bool, attached: bool, navigated: bool, peerClosed: bool,
    peerCancelled: bool, acknowledged: bool, localRetired: bool,
  }
  type State = {
    executor: int, alive: bool, excluded: Set[int], next: int, active: int,
    jobs: int -> Job, refused: bool,
  }
  pure val emptyJob: Job = {
    owner: 0, held: false, disk: Empty, pending: NoWrite,
    cancelled: false, closed: false, beginIssued: false, accepted: false,
    attachIssued: false, attached: false, navigated: false, peerClosed: false,
    peerCancelled: false, acknowledged: false, localRetired: false,
  }
  var s: State
  action init = s' = {
    executor: 1, alive: true, excluded: Set(), next: 0, active: 0,
    jobs: 0.to(3).mapBy(_ => emptyJob), refused: false,
  }
  pure def journalIdle(x: State): bool =
    x.jobs.keys().forall(id => x.jobs.get(id).pending == NoWrite)
  pure def capacity(x: State): int =
    x.jobs.keys().filter(id => x.jobs.get(id).held).size()
  pure def canRequest(x: State): bool = x.alive and x.active == 0 and
    journalIdle(x) and capacity(x) < 2 and x.next < 3
  pure def requested(x: State): State = if (canRequest(x)) {
    val id = x.next + 1
    { ...x, next: id, active: id, refused: false,
      jobs: x.jobs.set(id, { ...emptyJob, owner: x.executor, held: true,
        pending: Reserve }) }
  } else { ...x, refused: true }
  action request = s' = requested(s)
  pure def liveOwner(x: State, id: int): bool = x.alive and
    x.active == id and x.jobs.get(id).owner == x.executor
  pure def canSend(x: State, id: int): bool = liveOwner(x, id) and
    not(x.jobs.get(id).cancelled) and not(x.jobs.get(id).closed)
  action stop(id: int): bool = all {
    id > 0, id <= s.next,
    s' = { ...s, jobs: s.jobs.set(id, { ...s.jobs.get(id), cancelled: true }) },
  }
  // Joined stream work cannot initiate sends, but buffered begin/attached bytes
  // may still be delivered until the peer processes EOF. Closure is not an ACK.
  action joinStream(id: int): bool = all {
    s.jobs.get(id).cancelled,
    liveOwner(s, id) or s.excluded.contains(s.jobs.get(id).owner),
    s' = { ...s, jobs: s.jobs.set(id, { ...s.jobs.get(id), closed: true }) },
  }
  action sendBegin(id: int): bool = all {
    canSend(s, id), s.jobs.get(id).disk == Partial,
    not(s.jobs.get(id).beginIssued),
    s' = { ...s, jobs: s.jobs.set(id, { ...s.jobs.get(id), beginIssued: true }) },
  }
  action deliverBegin(id: int): bool = all {
    s.jobs.get(id).beginIssued, not(s.jobs.get(id).accepted),
    not(s.jobs.get(id).peerClosed),
    s' = { ...s, jobs: s.jobs.set(id, { ...s.jobs.get(id), accepted: true }) },
  }
  // Receiving accepted initiates tuple persistence, not attachment. The
  // activation ID is abstracted by accepted; Full is its durable binding to K.
  action learnAccepted(id: int): bool = all {
    canSend(s, id), s.jobs.get(id).accepted,
    s.jobs.get(id).disk == Partial, journalIdle(s),
    s' = { ...s, jobs: s.jobs.set(id, { ...s.jobs.get(id), pending: Bind }) },
  }
  action sendAttached(id: int): bool = all {
    canSend(s, id), s.jobs.get(id).disk == Full,
    not(s.jobs.get(id).attachIssued),
    s' = { ...s, jobs: s.jobs.set(id, { ...s.jobs.get(id), attachIssued: true }) },
  }
  action deliverAttached(id: int): bool = all {
    s.jobs.get(id).attachIssued, s.jobs.get(id).accepted,
    not(s.jobs.get(id).peerClosed), not(s.jobs.get(id).peerCancelled),
    s' = { ...s, jobs: s.jobs.set(id, { ...s.jobs.get(id), attached: true }) },
  }
  action navigate(id: int): bool = all {
    s.jobs.get(id).attached, not(s.jobs.get(id).peerCancelled),
    not(s.jobs.get(id).peerClosed),
    s' = { ...s, jobs: s.jobs.set(id, { ...s.jobs.get(id), navigated: true }) },
  }
  action peerEOF(id: int): bool = all {
    s.jobs.get(id).closed,
    s' = { ...s, jobs: s.jobs.set(id,
      { ...s.jobs.get(id), peerClosed: true, peerCancelled: true }) },
  }
  pure def canRetireLocal(x: State, id: int): bool = {
    val j = x.jobs.get(id)
    x.alive and x.active == id and j.held and journalIdle(x) and
    j.cancelled and j.closed and (j.disk == Partial or j.disk == Full) and
    (if (j.owner == x.executor) not(j.attachIssued)
     else x.excluded.contains(j.owner) and j.disk == Partial)
  }
  action retireLocal(id: int): bool = all {
    canRetireLocal(s, id),
    s' = { ...s, jobs: s.jobs.set(id, { ...s.jobs.get(id), pending: RetireLocal }) },
  }
  // Full on disk after a crash is attachment-possible even if the hidden
  // execution history happens to say no attachment was sent. Use a receipt.
  pure def canRetireNative(x: State, id: int): bool = {
    val j = x.jobs.get(id)
    x.alive and x.active == id and j.disk == Full and journalIdle(x) and
    j.cancelled and j.closed and
    (if (j.owner == x.executor) j.attachIssued else x.excluded.contains(j.owner))
  }
  action retireNative(id: int): bool = all {
    canRetireNative(s, id),
    s' = { ...s, jobs: s.jobs.set(id, { ...s.jobs.get(id), pending: RetireNative }) },
  }
  pure def canReclaim(x: State, id: int): bool = {
    val j = x.jobs.get(id)
    x.alive and journalIdle(x) and j.held and
      (j.disk == LocalRetired or (j.disk == NativeReceipt and j.acknowledged))
  }
  action reclaim(id: int): bool = all {
    canReclaim(s, id),
    s' = { ...s, jobs: s.jobs.set(id, { ...s.jobs.get(id), pending: Reclaim }) },
  }
  // Every commit targets the original immutable key. A write in flight can
  // finish after stop/crash; no later write starts until its outcome is joined.
  pure def committed(x: State, id: int): State = {
    val j = x.jobs.get(id)
    val terminal = j.pending == RetireLocal or j.pending == RetireNative
    val disk = match j.pending {
      | Reserve => Partial | Bind => Full | RetireLocal => LocalRetired
      | RetireNative => NativeReceipt | Reclaim => Empty | NoWrite => j.disk
    }
    { ...x, active: if (terminal) 0 else x.active,
      jobs: x.jobs.set(id, { ...j, disk: disk, pending: NoWrite,
        localRetired: j.localRetired or j.pending == RetireLocal,
        held: if (j.pending == Reclaim) false else j.held }) }
  }
  action completeWrite(id: int): bool = all {
    s.jobs.get(id).pending != NoWrite,
    s' = committed(s, id),
  }
  // Known no-commit failures only, with the earlier record still valid.
  // Ambiguous outcomes keep pending ownership; corruption is outside this model.
  action rejectRetirementWrite(id: int): bool = all {
    s.jobs.get(id).pending == RetireLocal or s.jobs.get(id).pending == Reclaim,
    s' = { ...s, jobs: s.jobs.set(id, { ...s.jobs.get(id), pending: NoWrite }) },
  }
  action receipt(id: int, originalOwner: int): bool = all {
    s.jobs.get(id).disk == NativeReceipt,
    s.jobs.get(id).owner == originalOwner,
    s' = { ...s, jobs: s.jobs.set(id,
      { ...s.jobs.get(id), acknowledged: true, peerCancelled: true }) },
  }
  action crash = all {
    s.alive,
    s' = { ...s, alive: false },
  }
  // Positive exclusion is deliberately distinct from timeout or disconnection.
  action excludePredecessor = all {
    not(s.alive),
    s' = { ...s, excluded: s.excluded.union(Set(s.executor)) },
  }
  action restart = all {
    not(s.alive), s.excluded.contains(s.executor), journalIdle(s), s.executor < 3,
    s' = { ...s, executor: s.executor + 1, alive: true },
  }

  val witnessedReservation = s.next > 0
  val witnessedLateReserve = s.jobs.keys().exists(id =>
    s.jobs.get(id).cancelled and s.jobs.get(id).disk == Partial)
  val witnessedAcceptedLocalRetirement = s.jobs.keys().exists(id =>
    s.jobs.get(id).accepted and s.jobs.get(id).localRetired)
  val witnessedCancelledFullTuple = s.jobs.keys().exists(id =>
    s.jobs.get(id).cancelled and s.jobs.get(id).disk == Full)
  val witnessedAttachment = s.jobs.keys().exists(id => s.jobs.get(id).attached)
  val witnessedLocalRetirement = s.jobs.keys().exists(id => s.jobs.get(id).localRetired)
  val witnessedReclamation = s.jobs.keys().exists(id =>
    s.jobs.get(id).localRetired and not(s.jobs.get(id).held))
  val witnessedRestartWithRetirement = s.executor > 1 and witnessedLocalRetirement
  val witnessedReceipt = s.jobs.keys().exists(id => s.jobs.get(id).disk == NativeReceipt)
  val witnessedRefusal = s.refused
  val capacityBound = capacity(s) <= 2
  val attachmentRequiresTuple = s.jobs.keys().forall(id => {
    val j = s.jobs.get(id)
    j.attachIssued implies (j.disk == Full or j.disk == NativeReceipt or j.acknowledged)
  })
  val localRetirementHasNoEffects = s.jobs.keys().forall(id => {
    val j = s.jobs.get(id)
    j.localRetired implies (not(j.attachIssued) and not(j.attached) and not(j.navigated))
  })
  val navigationRequiresAttachment =
    s.jobs.keys().forall(id => s.jobs.get(id).navigated implies s.jobs.get(id).attached)
  val obligationsRetained = s.jobs.keys().forall(id => {
    val j = s.jobs.get(id)
    (j.disk == Partial or j.disk == Full or j.pending != NoWrite) implies j.held
  })
  val pendingOpeningOwnsAdmission = s.jobs.keys().forall(id => {
    val j = s.jobs.get(id)
    (j.pending == Reserve or j.pending == Bind or j.disk == Partial or j.disk == Full)
      implies s.active == id
  })
  val safety = capacityBound and attachmentRequiresTuple and
    localRetirementHasNoEffects and navigationRequiresAttachment and
    obligationsRetained and pendingOpeningOwnsAdmission
  action steadyStep = {
    nondet id = 1.to(3).oneOf()
    any { request, completeWrite(id), sendBegin(id), deliverBegin(id),
      learnAccepted(id), sendAttached(id), deliverAttached(id), navigate(id),
      retireLocal(id), retireNative(id), reclaim(id), peerEOF(id),
      receipt(id, s.jobs.get(id).owner),
      all { s.jobs.get(id).attached, stop(id) }, joinStream(id) }
  }
  action step = {
    nondet id = 1.to(3).oneOf()
    any { steadyStep, stop(id), joinStream(id), rejectRetirementWrite(id),
      crash, excludePredecessor, restart }
  }
}
