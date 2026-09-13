# custom-native-live-completion-k123


## Goal
Establish an executable live completion exchange across real local sockets,
the ordered host prototype and the companion's actual activation adapter.



## Context
Consume k121's host coordinator and the current live-state handoff spec. This
child owns the socket lifecycle, not actual Modaliser or native target wiring.

## Done when
- A bounded in-memory current invocation survives loss of its result connection
  until its activation task actually returns; no command or focus effect replays.
- Exercise lost opening and return replies, disconnect during navigation and
  the native hook, late start frames, cancellation/focus loss, native failure,
  disposal and latest-waiting host work through real temporary Unix sockets.
- Keep native return independently owned by the host. A peer hook may return
  after disconnect without asserting that the host's native call returned.
- State unavailable-peer and repeated-disconnect liveness limits and exact
  evidence boundaries. Reconcile the current spec and retain reproducible checks.
- Leave every native/GUI and actual host integration obligation in k122 and the
  following design. No production implementation planning or host installation.

## Notes
The inherited requirements and test seams are already agreed. Use strict
TypeScript and existing node:test conventions; run controls before crediting
them. A native-effect model cannot replace the GUI matrix. No VM is needed for
local socket and inert command-seam checks.

## Decisions (running log)

- Opening allocates only a live invocation; navigation needs a separate start
  on that same connection. Once started, the invocation remains addressable
  until actual return is acknowledged. A replacement drain connection first
  closes dispatch on the old connection, then observes the retained task.
- Retain one current invocation, including a returned result until release.
  Cancellation closes the old connection before a replacement reader observes
  the task. The peer hook may unwind while native work is still pending; the
  host independently retains that native promise. No effect is replayed.
- A failed drain attempt parks the current cancelled invocation. Another explicit
  selection can retry that retirement while remaining the latest waiting value.
  This conditional liveness is exercised over sockets; actual host feedback,
  focus subscriptions and transport observation deadlines remain k124's work.
  No timeout, missing marker or process-replacement inference settles a call.
- The first drain control exposed an early returned frame and a second exposed
  unstarted-slot deletion during drain. Both are corrected at the carrier seam.
  The supersession mutation also exposed a test that stalled on a missing event;
  it now fails a synchronous cancellation assertion instead of timing out.
- The bounded artifact is recorded in `docs/research/custom-native-live-completion.md`.
  One fresh-context reviewer reported no violations of its socket contract.
  The final checker passes 19 integrated carrier, 26 existing companion and
  16 existing host cases, plus six isolated assertion-failing mutations with
  independent passing controls and unchanged named subjects. No second reviewer.
  The prototype remains reversible and unshipped, so it earns no new ADR.
