# custom-native-transaction-contract-k56

## Goal
Specify the activation-owned native exchange and verify its worker-release and
cancellation contract independently of native keyboard delivery.

## Context
Use the existing window-parts spec and k54 execution-context evidence. The current
socket closes after one message; the notification runner consumes no completion.
The activation adapter owns navigation but has no native exchange or disposal
operation. Source fallback covers the actual adapter, peer wiring, dispatch,
server, Scheme runners and native socket primitive.

## Done when
- Compare bounded request/response alternatives and record a concrete candidate
  with peer/request correlation, selector revalidation, native execution locus,
  finite observation budget and a terminal settlement rule.
- Exercise pending navigation/native work, latest waiting, focus cancellation,
  supersession, disposal, lost/foreign/stale settlement and the remote-cancel race
  with executable ownership traces and falsification controls. State model limits.
- Reconcile the existing spec with the unshipped design and keep native delivery
  and VM acceptance in the sibling design. Do not create implementation planning.

## Notes
This contract slice requires no GUI. The parent retains owned-VM use, automatic
actual-overlay keyboard acceptance, browser controls, k32 and k25. No native
focus effect or shipping protocol is established by an ownership model.

## Decisions (running log)

- The candidate is one asynchronous, fixed-phase dialog with a terminal-only
  settlement replay. Independent queries retain the same unresolved-work record
  and require polling or long-polling for navigation. A pre-notification wrapper
  cannot own completion. Record the candidate in the native transaction spec;
  leave the shipped method inventory and ADRs intact until runtime adoption.
- The load-bearing claim is that cancellation, expiry and lost replies cannot
  release the worker while issued external work can still act. Model the single
  activation service's ownership with external completion events in plain Quint;
  do not model a distributed transport or claim native identity from its booleans.
  The companion's cancellation and the executor observing it are separate events.
- The initial sampling does not reach the setter. Add deterministic complete
  traces and a strict-subset steady execution before crediting safety checks.
  Quint's failed-action test step also leaves the next state unassigned; reproduce
  that harness error. Use terminal failed-action checks and intermediate state
  assertions; do not chain a later state after Quint's failed-action step.
- The one in-session adversarial reader found two actionable protocol gaps:
  companion replacement could bypass a per-peer outstanding-work gate, and an
  offer could escape before the executor learned its activation identity. Add
  coordinator admission that survives peer replacement and an explicit attachment
  before navigation/offer. Distinguish receipt acceptance from completed local
  drain during recovery. These are substantive protocol changes outside the
  ownership model; schedule a review-design leaf rather than a second reviewer.
- The ownership verifier passes 22 named deterministic traces and rejects eight
  deliberate faulty variants. At seed 0x56, 10,000 unfocused samples of at most 60 steps
  reach no setter; the strict-subset 1,000-sample run reaches it in 897 traces.
  Neither sampled safety nor those traces establish the revised attachment gate,
  native identity, real timing or keyboard delivery. All three measured model
  and verifier subjects have unchanged before/after digests.
