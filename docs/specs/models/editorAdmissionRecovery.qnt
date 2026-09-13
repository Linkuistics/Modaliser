// Admission and bounded receiver composition, not a transport implementation.
// One peer, four never-reused opening tickets/keys, two storage slots, two
// descriptor cells/streams and one receipt-history cell. The actual store has
// 16 slots. Identity capture, journal durability/serialization, predecessor
// exclusion and effect completion are assumptions. No physical slot reuse,
// cross-boot inference, AX behavior or physical command confinement is proved.
module editorAdmissionRecovery {
  type Disk = Empty | Partial | Full | Armed | LocalRetired | Receipt
  type Role = Neither | Active | Waiter
  type Write = Idle | Reserve | Bind | Promote | RetireLocal | RetireReceipt | Delete
  type PeerPhase = Missing | Unattached | Attached | UnattachedRetired | Received
  type Job = {
    owner: int, held: bool, role: Role, intended: Role, disk: Disk, write: Write,
    stopped: bool, joined: bool, sentBegin: bool, keep: Set[int],
    sentAttach: bool, phase: PeerPhase, peerStopped: bool, command: bool, navigated: bool,
    effectDone: bool, outcome: int, reply: bool, ack: bool, local: bool,
    retiredBy: int,
  }
  type State = {
    executor: int, alive: bool, excluded: Set[int], next: int,
    active: int, waiter: int, jobs: int -> Job, streams: Set[int],
    cells: Set[int], history: int, historyOutcome: int, lastBegin: int,
    refused: bool,
  }
  pure val blank: Job = {
    owner: 0, held: false, role: Neither, intended: Neither, disk: Empty, write: Idle,
    stopped: false, joined: false, sentBegin: false, keep: Set(),
    sentAttach: false, phase: Missing, peerStopped: false, command: false, navigated: false,
    effectDone: false, outcome: 0, reply: false, ack: false, local: false,
    retiredBy: 0,
  }
  var s: State
  action init = s' = {
    executor: 1, alive: true, excluded: Set(), next: 0, active: 0, waiter: 0,
    jobs: 0.to(4).mapBy(_ => blank), streams: Set(), cells: Set(),
    history: 0, historyOutcome: 0, lastBegin: 0, refused: false,
  }
  pure def idle(x: State): bool = x.jobs.keys().forall(k => x.jobs.get(k).write == Idle)
  pure def capacity(x: State): int = x.jobs.keys().filter(k => x.jobs.get(k).held).size()
  pure def unresolved(x: State): bool = x.jobs.keys().exists(k =>
    x.jobs.get(k).held and x.jobs.get(k).disk == Receipt)
  pure def canRequest(x: State): bool = x.alive and idle(x) and
    capacity(x) < 2 and x.streams.size() < 2 and x.next < 4 and x.waiter == 0 and
    not(unresolved(x)) and (x.active == 0 or
      (x.jobs.get(x.active).owner == x.executor and
        (x.jobs.get(x.active).disk == Full or x.jobs.get(x.active).disk == Armed)))
  pure def requested(x: State): State = {
    val k = x.next + 1
    val role = if (x.active == 0) Active else Waiter
    { ...x, next: k, active: if (role == Active) k else x.active,
      waiter: if (role == Waiter) k else 0, streams: x.streams.union(Set(k)),
      jobs: (if (role == Waiter) x.jobs.set(x.active,
        { ...x.jobs.get(x.active), stopped: true }) else x.jobs).set(k,
        { ...blank, owner: x.executor, intended: role,
        held: true, write: Reserve }), refused: false }
  }
  action request = all { canRequest(s), s' = requested(s) }
  action refuseRequest = all { not(canRequest(s)), s' = { ...s, refused: true } }
  pure def sending(x: State, k: int): bool = x.alive and
    x.jobs.get(k).owner == x.executor and x.jobs.get(k).held and
    not(x.jobs.get(k).stopped) and not(x.jobs.get(k).joined)
  pure def retained(x: State): Set[int] = x.jobs.keys().filter(k => {
    val j = x.jobs.get(k)
    j.held and (j.disk == Full or j.disk == Armed or j.disk == Receipt)
  })
  pure def sendableBegin(x: State, k: int): bool = sending(x, k) and idle(x) and
    x.jobs.get(k).disk == Partial and not(x.jobs.get(k).sentBegin)
  action sendBegin(k: int): bool = all {
    sendableBegin(s, k),
    s' = { ...s, jobs: s.jobs.set(k,
      { ...s.jobs.get(k), sentBegin: true, keep: retained(s) }) },
  }
  pure def evictable(x: State, k: int): Set[int] = x.cells.filter(old =>
    not(x.jobs.get(k).keep.contains(old)) and
    (x.jobs.get(old).phase == Unattached or x.jobs.get(old).phase == UnattachedRetired))
  pure def canBegin(x: State, k: int): bool = x.jobs.get(k).sentBegin and
    x.streams.contains(k) and k > x.lastBegin and
    x.cells.exclude(evictable(x, k)).size() < 2
  pure def begun(x: State, k: int): State = {
    val evicted = evictable(x, k)
    val cancelled = x.jobs.keys().mapBy(old => {
      val j = x.jobs.get(old)
      if (x.cells.contains(old)) { ...j, peerStopped: true,
        phase: if (j.phase == Unattached) UnattachedRetired else j.phase }
      else j
    })
    { ...x, cells: x.cells.exclude(evicted).union(Set(k)),
      streams: x.streams.exclude(evicted), lastBegin: k,
      history: if (x.jobs.get(k).keep.contains(x.history)) x.history else 0,
      jobs: cancelled.set(k, { ...x.jobs.get(k), phase: Unattached }) }
  }
  action deliverBegin(k: int): bool = all { canBegin(s, k), s' = begun(s, k) }
  action refuseBegin(k: int): bool = all {
    s.jobs.get(k).sentBegin, not(canBegin(s, k)),
    s' = { ...s, refused: true },
  }
  action bind(k: int): bool = all {
    sending(s, k), idle(s), s.cells.contains(k),
    s.jobs.get(k).phase == Unattached, s.jobs.get(k).disk == Partial,
    s' = { ...s, jobs: s.jobs.set(k, { ...s.jobs.get(k), write: Bind }) },
  }
  pure def canPromote(x: State, k: int): bool = sending(x, k) and idle(x) and
    x.waiter == k and x.active == 0 and not(unresolved(x)) and
    x.jobs.get(k).disk == Full and x.jobs.get(k).role == Waiter
  action promote(k: int): bool = all {
    canPromote(s, k),
    s' = { ...s, jobs: s.jobs.set(k, { ...s.jobs.get(k), write: Promote }) },
  }
  action sendAttach(k: int): bool = all {
    sending(s, k), s.active == k, s.jobs.get(k).role == Active,
    s.jobs.get(k).disk == Full, idle(s), not(s.jobs.get(k).sentAttach),
    s' = { ...s, jobs: s.jobs.set(k, { ...s.jobs.get(k), sentAttach: true }) },
  }
  action deliverAttach(k: int): bool = all {
    s.jobs.get(k).sentAttach, s.streams.contains(k), s.cells.contains(k),
    s.jobs.get(k).phase == Unattached, not(s.jobs.get(k).peerStopped),
    s' = { ...s, jobs: s.jobs.set(k, { ...s.jobs.get(k), phase: Attached }) },
  }
  action command(k: int): bool = all {
    s.jobs.get(k).phase == Attached, s.cells.contains(k),
    not(s.jobs.get(k).navigated), not(s.jobs.get(k).peerStopped),
    s.jobs.keys().forall(old => not(s.jobs.get(old).command)),
    s' = { ...s, jobs: s.jobs.set(k,
      { ...s.jobs.get(k), command: true, navigated: true }) },
  }
  pure def finished(x: State, k: int): State = {
    val done = x.jobs.get(k).phase == Received
    val remember = done and k > x.history
    { ...x, cells: if (done) x.cells.exclude(Set(k)) else x.cells,
      streams: if (done) x.streams.exclude(Set(k)) else x.streams,
      history: if (remember) k else x.history,
      historyOutcome: if (remember) x.jobs.get(k).outcome else x.historyOutcome,
      jobs: x.jobs.set(k, { ...x.jobs.get(k), command: false }) }
  }
  action finishCommand(k: int): bool = all {
    s.jobs.get(k).command, s' = finished(s, k),
  }
  // Abstract durable arming with a possibly outstanding native effect.
  action arm(k: int): bool = all {
    sending(s, k), idle(s), s.active == k, s.jobs.get(k).role == Active,
    s.jobs.get(k).disk == Full, s.jobs.get(k).phase == Attached,
    s.jobs.get(k).navigated, not(s.jobs.get(k).command),
    s' = { ...s, jobs: s.jobs.set(k, { ...s.jobs.get(k), disk: Armed }) },
  }
  action certifyEffect(k: int): bool = all {
    s.jobs.get(k).disk == Armed,
    s' = { ...s, jobs: s.jobs.set(k, { ...s.jobs.get(k), effectDone: true }) },
  }
  action stop(k: int): bool = all {
    k > 0, k <= s.next,
    s' = { ...s, jobs: s.jobs.set(k, { ...s.jobs.get(k), stopped: true }) },
  }
  action join(k: int): bool = all {
    s.jobs.get(k).stopped,
    (s.alive and s.jobs.get(k).owner == s.executor) or
      s.excluded.contains(s.jobs.get(k).owner),
    s' = { ...s, jobs: s.jobs.set(k, { ...s.jobs.get(k), joined: true }) },
  }
  // Remote EOF/expiry can precede host observation, including a buffered send.
  action peerClose(k: int): bool = all {
    s.streams.contains(k),
    s' = { ...s, streams: s.streams.exclude(Set(k)),
      jobs: s.jobs.set(k, { ...s.jobs.get(k), peerStopped: true,
        phase: if (s.jobs.get(k).phase == Unattached) UnattachedRetired
          else s.jobs.get(k).phase }) },
  }
  pure def localEvidence(x: State, k: int): bool = {
    val j = x.jobs.get(k)
    if (j.owner == x.executor) not(j.sentAttach)
    else x.excluded.contains(j.owner) and (j.disk == Partial or j.role == Waiter)
  }
  pure def canLocal(x: State, k: int): bool = {
    val j = x.jobs.get(k)
    x.alive and idle(x) and j.held and j.stopped and j.joined and
    (j.disk == Partial or j.disk == Full) and localEvidence(x, k)
  }
  action retireLocal(k: int): bool = all {
    canLocal(s, k),
    s' = { ...s, jobs: s.jobs.set(k, { ...s.jobs.get(k), write: RetireLocal }) },
  }
  pure def recoveryWaitersCleared(x: State, owner: int): bool =
    x.jobs.keys().forall(k => {
      val j = x.jobs.get(k)
      not(j.held and j.owner == owner and j.role == Waiter)
    })
  pure def canReceipt(x: State, k: int): bool = {
    val j = x.jobs.get(k)
    x.alive and idle(x) and x.active == k and j.role == Active and
    j.stopped and j.joined and (j.disk == Full or j.disk == Armed) and
    (j.disk != Armed or j.effectDone) and
    (if (j.owner == x.executor) j.sentAttach else x.excluded.contains(j.owner) and
      recoveryWaitersCleared(x, j.owner))
  }
  action retireReceipt(k: int): bool = all {
    canReceipt(s, k),
    s' = { ...s, jobs: s.jobs.set(k, { ...s.jobs.get(k), write: RetireReceipt }) },
  }
  action delete(k: int): bool = all {
    s.alive, idle(s), s.jobs.get(k).held,
    s.jobs.get(k).disk == LocalRetired or
      (s.jobs.get(k).disk == Receipt and s.jobs.get(k).ack),
    s' = { ...s, jobs: s.jobs.set(k, { ...s.jobs.get(k), write: Delete }) },
  }
  pure def committed(x: State, k: int): State = {
    val j = x.jobs.get(k)
    val terminal = j.write == RetireLocal or j.write == RetireReceipt
    val disk = match j.write {
      | Reserve => Partial | Bind => Full | RetireLocal => LocalRetired
      | RetireReceipt => Receipt | Delete => Empty | _ => j.disk
    }
    { ...x,
      active: if (j.write == Promote) k
        else if (terminal and x.active == k) 0 else x.active,
      waiter: if (j.write == Promote or (terminal and x.waiter == k)) 0 else x.waiter,
      jobs: x.jobs.set(k, { ...j, disk: disk, write: Idle,
        role: if (j.write == Reserve) j.intended else if (j.write == Promote) Active else j.role,
        held: if (j.write == Delete) false else j.held,
        local: j.local or j.write == RetireLocal,
        retiredBy: if (terminal) x.executor else j.retiredBy }) }
  }
  action commit(k: int): bool = all {
    s.jobs.get(k).write != Idle, s' = committed(s, k),
  }
  action rejectWrite(k: int): bool = all {
    s.jobs.get(k).write != Idle, s.jobs.get(k).write != Reserve,
    s' = { ...s, jobs: s.jobs.set(k, { ...s.jobs.get(k), write: Idle }) },
  }
  // Receiver reads its own bounded cells/history, never the host's durable role.
  // Payload 1 abstracts executor-lost/no-effect; 2 is a focus-success control.
  // Live assigned tuples assume truthful host outcomes, not independent native
  // validation; only UnattachedRetired restricts a first payload to no-effect.
  pure def accepts(x: State, k: int, owner: int, payload: int): bool =
    x.jobs.get(k).owner == owner and (
      (x.cells.contains(k) and
        (x.jobs.get(k).phase != UnattachedRetired or payload == 1) and
        (x.jobs.get(k).outcome == 0 or x.jobs.get(k).outcome == payload)) or
      (x.history == k and x.historyOutcome == payload))
  pure def received(x: State, k: int, owner: int, payload: int): State =
    if (accepts(x, k, owner, payload)) {
      val drain = x.jobs.get(k).command
      val remember = not(drain) and k > x.history
      { ...x, refused: false,
        cells: if (drain) x.cells else x.cells.exclude(Set(k)),
        streams: if (drain) x.streams else x.streams.exclude(Set(k)),
        history: if (remember) k else x.history,
        historyOutcome: if (remember) payload else x.historyOutcome,
        jobs: x.jobs.set(k, { ...x.jobs.get(k), outcome: payload, phase: Received,
          peerStopped: true, reply: true }) }
    } else { ...x, refused: true }
  action receipt(k: int, owner: int, payload: int): bool =
    s' = received(s, k, owner, payload)
  action acknowledge(k: int): bool = all {
    s.jobs.get(k).reply, s.jobs.get(k).disk == Receipt,
    s' = { ...s, jobs: s.jobs.set(k, { ...s.jobs.get(k), ack: true }) },
  }
  action crash = all { s.alive, s' = { ...s, alive: false } }
  action excludePredecessor = all {
    not(s.alive), s' = { ...s, excluded: s.excluded.union(Set(s.executor)) },
  }
  action restart = all {
    not(s.alive), idle(s), s.excluded.contains(s.executor), s.executor < 3,
    s' = { ...s, alive: true, executor: s.executor + 1 },
  }
  val witnessedRequest = s.next > 0
  val witnessedWaiter = s.jobs.keys().exists(k => s.jobs.get(k).role == Waiter)
  val witnessedPromotion = s.jobs.keys().exists(k =>
    s.jobs.get(k).intended == Waiter and s.jobs.get(k).role == Active)
  val witnessedRetiredReceiver = s.cells.exists(k => s.jobs.get(k).phase == UnattachedRetired)
  val witnessedReceipt = s.jobs.keys().exists(k => s.jobs.get(k).reply)
  val witnessedDeletion = s.jobs.keys().exists(k => s.jobs.get(k).ack and not(s.jobs.get(k).held))
  val witnessedLiveLocal = s.jobs.keys().exists(k => {
    val j = s.jobs.get(k)
    j.local and j.retiredBy == j.owner
  })
  val witnessedRecoveredLocal = s.jobs.keys().exists(k => {
    val j = s.jobs.get(k)
    j.local and j.retiredBy != j.owner
  })
  val witnessedArmed = s.jobs.keys().exists(k => s.jobs.get(k).disk == Armed)
  val capacityBound = capacity(s) <= 2 and s.streams.size() <= 2 and s.cells.size() <= 2
  val localHasNoEffect = s.jobs.keys().forall(k => {
    val j = s.jobs.get(k)
    j.local implies (not(j.sentAttach) and not(j.navigated))
  })
  val ownerRetained = s.jobs.keys().forall(k => {
    val j = s.jobs.get(k)
    (j.disk == Partial or j.disk == Full or j.disk == Armed) implies
      (j.held and (s.active == k or s.waiter == k))
  })
  val waiterCannotAttach = s.jobs.keys().forall(k =>
    s.jobs.get(k).sentAttach implies s.jobs.get(k).role == Active)
  val receiptDischargeable = s.jobs.keys().forall(k => {
    val j = s.jobs.get(k)
    (j.held and j.disk == Receipt and not(j.ack)) implies
      (s.cells.contains(k) or (s.history == k and s.historyOutcome == 1))
  })
  val armedOwnsAdmission = s.jobs.keys().forall(k =>
    s.jobs.get(k).disk == Armed implies s.active == k)
  val singleUnresolvedReceipt = s.jobs.keys().filter(k =>
    s.jobs.get(k).held and s.jobs.get(k).disk == Receipt).size() <= 1
  val potentialReceiptRetained = s.jobs.keys().forall(k => {
    val j = s.jobs.get(k)
    (j.held and j.role == Active and (j.disk == Full or j.disk == Armed)) implies
      (s.cells.contains(k) or s.history == k)
  })
  val safety = capacityBound and localHasNoEffect and ownerRetained and
    waiterCannotAttach and receiptDischargeable and armedOwnsAdmission and
    singleUnresolvedReceipt and potentialReceiptRetained
  action progressStep = {
    nondet k = 1.to(4).oneOf()
    any { request, commit(k), sendBegin(k), deliverBegin(k), bind(k), promote(k),
      sendAttach(k), deliverAttach(k), command(k), finishCommand(k), arm(k),
      certifyEffect(k), retireLocal(k), retireReceipt(k), delete(k),
      all { s.jobs.get(k).disk == Receipt, receipt(k, s.jobs.get(k).owner, 1) },
      acknowledge(k), join(k),
      all { s.jobs.get(k).sentAttach, stop(k) },
      all { s.jobs.get(k).joined, peerClose(k) } }
  }
  action step = {
    nondet k = 1.to(4).oneOf()
    any { progressStep, stop(k), peerClose(k), rejectWrite(k),
      crash, excludePredecessor, restart }
  }
}
