# Editor focus ownership checks

These files accompany the [native transaction design](../vscode-native-editor-transaction.md).
They are an executable **ownership abstraction**, not an implementation of the
dialog or a model of the complete system. Keep that distinction when changing
the design or consuming the results.

Run from the repository root with Quint 0.32.0 and Node:

```sh
node docs/specs/models/verify-editor-focus.mjs
```

The verifier typechecks, checks every named deterministic test, samples both
transition sets, and checks eight deliberate mutations in private temporary
copies. It requires each mutation to typecheck and fail its named behavioral
assertion. It compares SHA-256 digests of the two Quint subjects and its own
source before/after, then prints their identities and all per-item results.
Neither the runner nor the model opens a socket, starts a GUI or imports VSCode.

## Scope and observations

The main state groups one activation owner's bookkeeping and abstract external
executor events. A sent offer reserves ownership even before a delivery outcome
is known; external cancellation is observed separately from companion
cancellation. A terminal receipt may be delayed, lost, replayed or received with
another peer, executor or request identity. Emitted old receipts remain possible
inputs after a new activation starts. Three symbolic requests bound this model
instance; production request identities must not recycle.

The model assumes cooperating actors and truthful terminal receipts: the
executor retires only after native work settles, and never acts after retirement.
It does not derive that fact from a wire message. `nativeChecks` is an abstract
external observation, not a native resolver or proof of selector identity.
Setter and confirmation work share one abstract pending interval.

The sampled invariants check ownership of navigation and external work,
non-overlapping modeled calls, at most one setter per request, and no setter
after cancellation observed by the executor. A deterministic trace intentionally
allows a setter after companion cancellation while its permit is already in
flight: the design does not promise synchronous remote revocation.

The model does **not** cover the dialog codec, initial attachment, the surviving
coordinator admission gate across peer replacement, recovery acknowledgments,
crash recovery, native tree completeness, marker exposure, public selector/layout
revalidation, wall-clock or observation-count budgets, actual focus, scrolling
or image zoom. Those need the design review and actual-runtime controls. In
particular the attachment/admission changes from the design review are outside
this model; a green result cannot validate them.

The dialog's explicit late-frame and permit-wait expiry rules also remain
outside this abstraction. `revalidate` consults the executor's private
`nativeCancelled` bit, so it excludes starting public revalidation after that
observation. It does not exclude every permit-after-native-cancel ordering:
`revalidate → observeNativeCancel → revalidationSettled` can still produce a
permit, which `canEffect` refuses. There is no separate permit-delivery event.
`nativeChecks` never recovers after invalidation within this model instance;
successful observations after invalidation are not sampled.

The recorded cancellation bit in each effect makes
`noEffectAfterLocalCancel` follow directly from `canEffect`'s guard. The
`ignore-native-cancellation` mutation and `cannotSetAfterLocalCancelTest` supply
the falsification control for that guard; the green invariant alone does not.
There is no dedicated mutation/test for repeating an offer in one activation.
`oneSetterPerRequest` does not itself establish the stronger one-offer rule.
Executor death, coordinator release and accessibility preparation need the
separate lifecycle design and its own verification before runtime consumption.

The verified run uses seed `0x56`, the TypeScript backend and at most 60 steps
per sample. All 22 named deterministic tests pass; all eight faulty variants are
rejected. The initial failed test-harness attempt used `fail()` mid-trace, which
leaves the next state unassigned in this backend. Failed-action assertions now
end their own tests. They do not change the model to make forbidden actions run.

| Witness | Unfocused `step`, 10,000 samples | `steadyStep`, 1,000 samples |
|---|---:|---:|
| Offer | 10 | 1,000 |
| Public revalidation pending | 1 | 911 |
| Permit | 1 | 897 |
| Setter issued | 0 | 897 |
| Cancellation while native work is pending | 8 | 71 |
| Lost terminal receipt | 5 | 0 |
| Receipt accepted | 10 | 897 |
| Owner retired | 2,457 | 910 |

No invariant violation was sampled. This is not exhaustive model checking or a
liveness proof. The broad run never reaches the setter; its green safety result
therefore supplies no setter-path evidence. `steadyStep` is a strict subset of
the same actions, omitting disruptive environment steps so the successful path
can be reached. Its cancellation witnesses come from superseding enqueues.
The deterministic tests supply the specific interruption and lost-receipt traces
the successful subset omits. Terminal or stalled traces may be shorter than 60
steps; the bound is a maximum, not a minimum claimed depth.

The faults remove pending-navigation ownership, pending-native ownership,
observed native cancellation, current-request correlation, peer correlation,
executor correlation, waiting-focus history and latest-waiting replacement.
They must each fail their named test. This challenges the central owner rule
and its surrounding checks; it does not exhaust all possible model errors.

## Updating the design

Update the ownership abstraction before relying on it for a changed ownership
rule, and rerun the verifier. Adding a wire or native feature does not put it
inside this model's scope automatically. Extend the abstraction deliberately or
keep that feature's separate verification named in the design. Preserve witnesses
that reach the relevant behavior and mutations that falsify its claimed guards.
