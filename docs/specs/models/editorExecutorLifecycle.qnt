// Extends the ownership checks with two peer slots and executor restart.
// Abstract delivery events, not a wire implementation or OS liveness detector.
// certifyQuiescence is a REQUIRED external fact, not a timer or process-exit
// synonym. Its implementation remains an evidence prerequisite in the spec.
// Commands remain addressed to their originating peer/window; this model does
// not prove workbench confinement or physical focus atomicity across windows.
module editorExecutorLifecycle {
  type Call = NoCall | Preparing | Reading | Focusing
  type Reply = Idle | Admitted | Busy | ReceiptAccepted | FullyRetired | Refused
  type Peer = { generation: int, active: int, recent: int }
  type Job = {
    peer: int, generation: int, executor: int,
    attached: bool, command: bool, offered: bool, outstanding: bool,
    prepared: bool, ready: bool, permit: bool, focusUsed: bool,
    cancelled: bool, peerCancelled: bool, expired: bool,
    pending: Call, armed: Call, debt: bool, certified: bool,
    retired: bool, stored: bool, accepted: bool,
  }
  type State = {
    executor: int, alive: bool, dead: Set[int], next: int,
    slot: int, diskSlot: int, records: Set[int],
    peers: int -> Peer, jobs: int -> Job, reply: Reply,
    writes: List[(int, Call, bool)], delivered: Set[int],
    uncertainReturns: Set[int], recovered: Set[int],
    endedPeers: Set[(int, int)], unknownPeers: Set[(int, int)], reclaimed: Set[int],
  }
  // Exploration bounds; native probe separately exercises capacity 16.
  pure val requestBound = 20
  pure val generationBound = 21
  pure val emptyJob: Job = {
    peer: 0, generation: 0, executor: 0,
    attached: false, command: false, offered: false, outstanding: false,
    prepared: false, ready: false, permit: false, focusUsed: false,
    cancelled: false, peerCancelled: false, expired: false,
    pending: NoCall, armed: NoCall, debt: false, certified: false,
    retired: true, stored: false, accepted: false,
  }
  var s: State
  action init = s' = {
    executor: 1, alive: true, dead: Set(), next: 0,
    slot: 0, diskSlot: 0, records: Set(),
    peers: Set(1, 2).mapBy(_ => { generation: 1, active: 0, recent: 0 }),
    jobs: 0.to(requestBound).mapBy(_ => emptyJob), reply: Idle,
    writes: List(), delivered: Set(), uncertainReturns: Set(), recovered: Set(),
    endedPeers: Set(), unknownPeers: Set(), reclaimed: Set(),
  }
  pure def canAdmit(x: State, peer: int): bool = x.alive and
    not(x.endedPeers.contains((peer, x.peers.get(peer).generation))) and
    x.slot == 0 and x.diskSlot == 0 and x.peers.get(peer).active == 0 and
    x.records.size() < 2 and x.next < requestBound
  pure def admitted(x: State, peer: int): State = {
    val id = x.next + 1
    val p = x.peers.get(peer)
    { ...x, next: id, slot: id, diskSlot: id, reply: Admitted,
      records: x.records.union(Set(id)),
      peers: x.peers.set(peer, { ...p, active: id }),
      jobs: x.jobs.set(id, { ...emptyJob, peer: peer, generation: p.generation,
        executor: x.executor, retired: false }) }
  }
  // Busy is observable and changes no activation or cancellation state.
  pure def canReclaim(x: State, id: int): bool = {
    val j = x.jobs.get(id)
    j.stored and (j.accepted or
      (x.endedPeers.contains((j.peer, j.generation)) and
       not(x.unknownPeers.contains((j.peer, j.generation)))))
  }
  // One bounded local sweep on an explicit request, before testing capacity.
  // endedPeers is actual environment truth; unknownPeers models a failed probe.
  // This is conditional OS evidence, not a detector implemented by Quint.
  pure def swept(x: State): State = {
    val eligible = x.records.filter(id => canReclaim(x, id))
    { ...x, records: x.records.exclude(eligible),
      reclaimed: x.reclaimed.union(eligible) }
  }
  action request(peer: int): bool = {
    val x = swept(s)
    s' = if (canAdmit(x, peer)) admitted(x, peer) else { ...x, reply: Busy }
  }
  pure def currentPeer(x: State, id: int): bool = {
    val j = x.jobs.get(id)
    val p = x.peers.get(j.peer)
    p.generation == j.generation and p.active == id and
      not(x.endedPeers.contains((j.peer, j.generation)))
  }
  pure def liveNative(x: State, id: int): bool = {
    val j = x.jobs.get(id)
    x.alive and x.slot == id and j.executor == x.executor and
      not(j.retired) and not(j.cancelled)
  }
  action attach(id: int): bool = all {
    liveNative(s, id), currentPeer(s, id), not(s.jobs.get(id).attached),
    s' = { ...s, jobs: s.jobs.setBy(id, j => { ...j, attached: true }) },
  }
  action navigate(id: int): bool = all {
    currentPeer(s, id), s.jobs.get(id).attached,
    not(s.jobs.get(id).peerCancelled), not(s.jobs.get(id).command),
    not(s.jobs.get(id).offered),
    s' = { ...s, jobs: s.jobs.setBy(id, j => { ...j, command: true }) },
  }
  // A late command settlement updates ONLY its old record, even after a new
  // peer generation exists. Physical workbench effects need separate evidence.
  action commandSettled(id: int): bool = all {
    s.jobs.get(id).command,
    s' = { ...s, jobs: s.jobs.setBy(id, j => { ...j, command: false }) },
  }
  action offer(id: int): bool = all {
    // The companion cannot read the executor's private retirement state.
    // A late offer can escape before its terminal receipt is delivered.
    currentPeer(s, id), s.jobs.get(id).attached,
    not(s.jobs.get(id).command), not(s.jobs.get(id).peerCancelled),
    not(s.jobs.get(id).offered),
    s' = { ...s, jobs: s.jobs.setBy(id, j => {
      ...j, offered: true, outstanding: true }) },
  }
  pure def canArm(x: State, id: int, call: Call): bool = {
    val j = x.jobs.get(id)
    liveNative(x, id) and currentPeer(x, id) and j.offered and
      j.pending == NoCall and j.armed == NoCall and not(j.debt) and
      ((call == Preparing and not(j.prepared)) or
       (call == Focusing and j.ready and j.permit and not(j.focusUsed)))
  }
  // Persist BEFORE issue; a crash in this gap remains conservatively armed.
  action arm(id: int, call: Call): bool = all {
    canArm(s, id, call),
    s' = { ...s, jobs: s.jobs.setBy(id, j => {
      ...j, armed: call, certified: false }) },
  }
  pure def canIssue(x: State, id: int): bool = {
    val j = x.jobs.get(id)
    liveNative(x, id) and currentPeer(x, id) and j.pending == NoCall and
      not(j.debt) and j.armed != NoCall and
      (j.armed != Focusing or (j.permit and not(j.focusUsed)))
  }
  action issue(id: int): bool = all {
    canIssue(s, id),
    s' = { ...s,
      writes: s.writes.append((id, s.jobs.get(id).armed, s.jobs.get(id).cancelled)),
      jobs: s.jobs.setBy(id, j => { ...j, pending: j.armed, debt: true, certified: false,
        focusUsed: j.focusUsed or j.armed == Focusing,
        permit: if (j.armed == Focusing) false else j.permit }) },
  }
  action read(id: int): bool = all {
    liveNative(s, id), currentPeer(s, id),
    s.jobs.get(id).prepared, not(s.jobs.get(id).ready),
    s.jobs.get(id).pending == NoCall, s.jobs.get(id).armed == NoCall,
    s' = { ...s, jobs: s.jobs.setBy(id, j => { ...j, pending: Reading }) },
  }
  // A PROVEN completion, not "some AX result returned". The concrete result
  // classification and target-side completion witness are not supplied here.
  action nativeCompleted(id: int): bool = all {
    s.alive, s.jobs.get(id).executor == s.executor,
    s.jobs.get(id).pending != NoCall,
    s' = { ...s, jobs: s.jobs.setBy(id, j => { ...j,
      prepared: j.prepared or j.pending == Preparing,
      ready: j.ready or j.pending == Reading,
      pending: NoCall, armed: NoCall, debt: false, certified: true }) },
  }
  action returnUncertain(id: int): bool = all {
    s.alive, s.jobs.get(id).executor == s.executor,
    s.jobs.get(id).pending != NoCall, s.jobs.get(id).debt,
    s' = { ...s, uncertainReturns: s.uncertainReturns.union(Set(id)),
      jobs: s.jobs.setBy(id, j => {
        ...j, pending: NoCall, cancelled: true, peerCancelled: true }) },
  }
  // External delivery can happen after a client return or after executor exit.
  // It does not notify either owner or certify quiescence.
  action lateEffect(id: int): bool = all {
    s.jobs.get(id).debt,
    s' = { ...s, delivered: s.delivered.union(Set(id)),
      jobs: s.jobs.setBy(id, j => { ...j, debt: false }) },
  }
  action permit(id: int): bool = all {
    currentPeer(s, id), s.jobs.get(id).ready,
    not(s.jobs.get(id).peerCancelled), not(s.jobs.get(id).permit),
    not(s.jobs.get(id).focusUsed),
    s' = { ...s, jobs: s.jobs.setBy(id, j => { ...j, permit: true }) },
  }
  action peerCancel(id: int): bool = all {
    not(s.jobs.get(id).peerCancelled),
    s' = { ...s, jobs: s.jobs.setBy(id, j => { ...j, peerCancelled: true }) },
  }
  action cancel(id: int): bool = all {
    not(s.jobs.get(id).cancelled),
    s' = { ...s, jobs: s.jobs.setBy(id, j => { ...j, cancelled: true }) },
  }
  action expire(id: int): bool = all {
    not(s.jobs.get(id).expired),
    s' = { ...s, jobs: s.jobs.setBy(id, j => {
      ...j, expired: true, cancelled: true, peerCancelled: true }) },
  }
  action disconnect(id: int): bool =
    s' = { ...s, jobs: s.jobs.setBy(id, j => {
      ...j, cancelled: true, peerCancelled: true }) }

  // Truthful external evidence is an assumption. A socket close, PID reuse,
  // executor exit, marker disappearance or elapsed time cannot take this step.
  action certifyQuiescence(id: int): bool = all {
    s.jobs.get(id).pending == NoCall, not(s.jobs.get(id).debt),
    not(s.jobs.get(id).certified),
    s' = { ...s, jobs: s.jobs.setBy(id, j => { ...j, certified: true }) },
  }
  pure def quiet(x: State, id: int): bool = {
    val j = x.jobs.get(id)
    j.pending == NoCall and not(j.debt) and
      (j.armed == NoCall or j.certified)
  }
  pure def canRetire(x: State, id: int): bool = {
    val j = x.jobs.get(id)
    x.alive and x.slot == id and not(j.retired) and quiet(x, id) and
      (j.executor == x.executor or x.dead.contains(j.executor)) and
      (j.cancelled or j.focusUsed)
  }
  pure def retiredState(x: State, id: int): State = { ...x,
    slot: 0, diskSlot: 0,
    jobs: x.jobs.setBy(id, j => { ...j, retired: true, stored: true,
      armed: NoCall, permit: false }),
    recovered: if (x.jobs.get(id).executor != x.executor)
      x.recovered.union(Set(id)) else x.recovered,
  }
  // Durable terminal storage precedes release, abstracted as one transition.
  // Peer receipt acceptance/command draining do not occur in this transition.
  action retireNative(id: int): bool = all {
    canRetire(s, id), s' = retiredState(s, id),
  }
  action crash = all {
    s.alive,
    s' = { ...s, alive: false, slot: 0, dead: s.dead.union(Set(s.executor)),
      jobs: s.jobs.keys().mapBy(id => {
        val j = s.jobs.get(id)
        if (j.executor == s.executor)
          { ...j, pending: NoCall, cancelled: true }
        else j
      }) },
  }
  // The exclusive lifetime claim is acquired only after the old owner exits.
  // Reading a fresh identity alone never clears the durable reservation.
  action restart = all {
    not(s.alive), s.executor < 3,
    s' = { ...s, alive: true, executor: s.executor + 1, slot: s.diskSlot },
  }
  pure def matches(x: State, peer: int, generation: int, actor: int, id: int): bool = {
    val j = x.jobs.get(id)
    val p = x.peers.get(peer)
    j.stored and not(x.endedPeers.contains((peer, generation))) and
      j.peer == peer and j.generation == generation and
      j.executor == actor and p.generation == generation and
      (p.active == id or p.recent == id)
  }
  action receipt(peer: int, generation: int, actor: int, id: int): bool = {
    val p = s.peers.get(peer)
    s' = if (matches(s, peer, generation, actor, id)) {
      ...s, reply: if (p.active == id) ReceiptAccepted else FullyRetired,
      jobs: s.jobs.setBy(id, j => {
        ...j, accepted: true, outstanding: false, peerCancelled: true })
    } else { ...s, reply: Refused }
  }
  action drain(peer: int): bool = {
    val p = s.peers.get(peer)
    all {
      p.active != 0, not(s.jobs.get(p.active).command),
      not(s.jobs.get(p.active).outstanding),
      s.jobs.get(p.active).peerCancelled or s.jobs.get(p.active).accepted,
      s' = { ...s, peers: s.peers.set(peer, {
        ...p, recent: p.active, active: 0 }) },
    }
  }
  // A new address says nothing about whether the old peer can still exist.
  // Old command records and native obligations survive either event.
  action replacePeer(peer: int): bool = {
    val p = s.peers.get(peer)
    all {
      p.generation < generationBound,
      s' = { ...s, peers: s.peers.set(peer, {
        generation: p.generation + 1, active: 0, recent: 0 }) },
    }
  }
  // Actual old-process retirement, separate from a new peer/address appearing.
  // The detector may still be unavailable; this does not clear native debt.
  action peerExited(peer: int, generation: int): bool = all {
    generation > 0, generation <= s.peers.get(peer).generation,
    not(s.endedPeers.contains((peer, generation))),
    s' = { ...s, endedPeers: s.endedPeers.union(Set((peer, generation))) },
  }
  action probeUnavailable(peer: int, generation: int): bool =
    s' = { ...s, unknownPeers: s.unknownPeers.union(Set((peer, generation))) }
  action probeAvailable(peer: int, generation: int): bool =
    s' = { ...s, unknownPeers: s.unknownPeers.exclude(Set((peer, generation))) }
  action evictReceipt(id: int): bool = all {
    s.records.contains(id), canReclaim(s, id),
    s' = { ...s, records: s.records.exclude(Set(id)),
      reclaimed: s.reclaimed.union(Set(id)) },
  }
  val boundedRecords = s.records.size() <= 2
  val ownsPossibleNative = 1.to(s.next).forall(id => {
    val j = s.jobs.get(id)
    (j.pending != NoCall or j.armed != NoCall or j.debt) implies s.diskSlot == id
  })
  val truthfulReceipts = 1.to(s.next).forall(id => {
    val j = s.jobs.get(id)
    j.stored implies (j.retired and j.pending == NoCall and
      j.armed == NoCall and not(j.debt))
  })
  val liveSlotRestored = s.alive implies s.slot == s.diskSlot
  val noWriteAfterObservedCancel =
    s.writes.foldl(true, (ok, write) => ok and not(write._3))
  val oneFocusPerRequest = 1.to(s.next).forall(id =>
    s.writes.select(w => w._1 == id and w._2 == Focusing).length() <= 1)
  val onlyTerminalReclaimed = s.reclaimed.forall(id => {
    val j = s.jobs.get(id)
    j.stored and (j.accepted or s.endedPeers.contains((j.peer, j.generation)))
  })
  val safety = boundedRecords and ownsPossibleNative and truthfulReceipts and
    liveSlotRestored and noWriteAfterObservedCancel and oneFocusPerRequest and
    onlyTerminalReclaimed
  val witnessedAdmission = s.next > 0
  val witnessedPreparation = s.writes.select(w => w._2 == Preparing).length() > 0
  val witnessedFocus = s.writes.select(w => w._2 == Focusing).length() > 0
  val witnessedUncertainReturn = s.uncertainReturns.size() > 0
  val witnessedLateEffect = s.delivered.size() > 0
  val witnessedRecovery = s.recovered.size() > 0
  val witnessedIndependentPeer = s.slot != 0 and 1.to(s.next).exists(id =>
    s.jobs.get(id).stored and not(s.jobs.get(id).accepted) and
      s.jobs.get(id).peer != s.jobs.get(s.slot).peer)
  val witnessedRetirement = 1.to(s.next).exists(id => s.jobs.get(id).stored)
  val witnessedPeerExit = s.endedPeers.size() > 0
  val witnessedReclamation = s.reclaimed.size() > 0
  action jobStep(id: int): bool = any {
    attach(id), navigate(id), commandSettled(id), offer(id),
    arm(id, Preparing), arm(id, Focusing), issue(id), read(id),
    nativeCompleted(id), returnUncertain(id), lateEffect(id), permit(id),
    peerCancel(id), cancel(id), expire(id), disconnect(id),
    certifyQuiescence(id), retireNative(id), evictReceipt(id),
    receipt(s.jobs.get(id).peer, s.jobs.get(id).generation, s.jobs.get(id).executor, id),
    receipt(1, 1, 3, id),
    peerExited(s.jobs.get(id).peer, s.jobs.get(id).generation),
    probeUnavailable(s.jobs.get(id).peer, s.jobs.get(id).generation),
    probeAvailable(s.jobs.get(id).peer, s.jobs.get(id).generation),
  }
  action step = any {
    request(1), request(2), crash, restart,
    replacePeer(1), replacePeer(2), drain(1), drain(2),
    all { s.next > 0, nondet id = 1.to(s.next).oneOf(); jobStep(id) },
  }
  action steadyStep = any {
    request(1), request(2), drain(1), drain(2),
    all { s.next > 0, nondet id = 1.to(s.next).oneOf(); any {
      attach(id), navigate(id), commandSettled(id), offer(id),
      arm(id, Preparing), arm(id, Focusing), issue(id), read(id),
      nativeCompleted(id), permit(id), retireNative(id), evictReceipt(id),
      receipt(s.jobs.get(id).peer, s.jobs.get(id).generation, s.jobs.get(id).executor, id),
    } },
  }
  // Also a strict subset of step: disruptions become eligible only after a
  // write was reached. The broad run keeps every original ordering.
  action interruptionStep = any {
    steadyStep,
    all { s.writes.length() > 0, any {
      crash, restart, replacePeer(1), replacePeer(2),
      all { nondet id = 1.to(s.next).oneOf(); any {
        peerCancel(id), cancel(id), expire(id), disconnect(id),
        returnUncertain(id), lateEffect(id), certifyQuiescence(id), retireNative(id),
      } },
    } },
  }
}
