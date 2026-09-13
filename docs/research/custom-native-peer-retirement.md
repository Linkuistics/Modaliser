# Native peer retirement and bounded receipt reclamation

This is retained evidence for the rejected crash-recovery proposal.
Its recovery prerequisites no longer bind the editor handoff; see
[Editor actions use live state](../adr/editor-actions-use-live-state.md).
Frozen reports record the earlier subjects and contract, not current acceptance.

The candidate [transaction contract](rejected-native-editor-transaction.md#peer-lifetime-binding-and-terminal-reclamation)
now separates a new peer address from positive evidence that an old peer process
ended. An explicit selection sweeps eligible terminal receipts locally before
capacity refusal. This is a design and headless process/socket experiment,
not an installed bridge or an actual-overlay focus result.

## Source basis and rejected shortcut

Source inspection used XNU revision
`f6217f891ac0bb64f3d375211650a4c1ff8ca1ea`, with URLs and SHA-256 identities
in the [source manifest](custom-native-peer-retirement-evidence/sources.json).
That is an inspected upstream revision, not a claim that these bytes built the
running kernel. The native run separately identifies macOS 26.6.2 and Node
26.8.2. The installed SDK exposes the three capture APIs used by the probe.

The Unix-socket token operation looks up the process associated with the
connected socket's last PID. It is not an immutable connection-birth token.
The proposed binding therefore captures kernel identity, generates a fresh
challenge, checks its response, then captures and compares identity again.
The server must own its sockets without transferring them. See
[the socket implementation](https://github.com/apple-oss-distributions/xnu/blob/f6217f891ac0bb64f3d375211650a4c1ff8ca1ea/bsd/kern/uipc_usrreq.c).
The accepted socket inherits the listener's last-owner PID in
[socket creation](https://github.com/apple-oss-distributions/xnu/blob/f6217f891ac0bb64f3d375211650a4c1ff8ca1ea/bsd/kern/uipc_socket2.c);
[owner updates](https://github.com/apple-oss-distributions/xnu/blob/f6217f891ac0bb64f3d375211650a4c1ff8ca1ea/bsd/kern/uipc_socket.c)
write the socket used by the calling process. Under the no-transfer condition,
the first capture need not wait for a response to observe the listener owner.
The headless server uses Node's ordinary Unix-domain socket listener, as the
companion does; it asserts the captured PID equals its owned child PID.

The public audit-token path function checks the PID version. However, its
`ESRCH` result is ambiguous: the underlying path implementation also returns
it for missing/recycled executable vnodes or an unmount. This rejects an
ESRCH-only retirement detector. The probe uses only successful path validation
when capturing a live binding. See the
[wrapper](https://github.com/apple-oss-distributions/xnu/blob/f6217f891ac0bb64f3d375211650a4c1ff8ca1ea/libsyscall/wrappers/libproc/libproc.c)
and [process-info implementation](https://github.com/apple-oss-distributions/xnu/blob/f6217f891ac0bb64f3d375211650a4c1ff8ca1ea/bsd/kern/proc_info.c).

The stored birth stamp is copied from the kernel process's retained start
metadata, initialized on process creation; an exec can retain it. The detector
only needs unequal stamps at the same PID to exclude the old process. It does
not assume stamps are globally unique, so equal stamps conservatively retain.
See [process creation](https://github.com/apple-oss-distributions/xnu/blob/f6217f891ac0bb64f3d375211650a4c1ff8ca1ea/bsd/kern/kern_fork.c)
whose `in_exec` branch copies the parent's start stamp, and the process-info
source above. The copy is in `kern_fork.c`, not `kern_exec.c`.

For an already bound **positive PID**, the inspected zero-signal path returns
`ESRCH` when neither a live process nor a zombie occupies it, returns denied
access as `EPERM`, and skips signal delivery for zero. This supplies a precise
absence observation without requiring PID non-reuse: a reused PID either has a
different birth or is conservatively retained. It supplies no native-effect
completion. See the
[signal implementation](https://github.com/apple-oss-distributions/xnu/blob/f6217f891ac0bb64f3d375211650a4c1ff8ca1ea/bsd/kern/kern_sig.c).
The similarly named audit-token signal function was not used:
[`psignal_by_audit_token` in proc_info.c](https://github.com/apple-oss-distributions/xnu/blob/f6217f891ac0bb64f3d375211650a4c1ff8ca1ea/bsd/kern/proc_info.c#L3564-L3575),
reached through `proc_signal_with_audittoken`, rejects signal zero.

The probe passes argument zero to `PROC_PIDTBSDINFO`, so its birth read excludes
zombies. A zombie's successful zero-signal check combined with that unavailable
birth read classifies as unknown and retains the entry. This is a source-derived
case, not a native zombie trial. Reclamation after exit depends on reaping;
the owned fixture reaps promptly, while actual extension-host reaping still
needs observation. The same process-info source exposes unique-ID and version
queries; the candidate's [alternatives](rejected-native-editor-transaction.md#alternatives-considered)
record why they do not replace the tested conservative predicate here.

Local source fallback read the companion's `activate`/teardown and socket
`createServer`, plus the two existing ownership models and their verifiers.
The companion closes/unlinks its listener on teardown; that action does not
prove process death or drain workbench commands. Its shipping server still
handles one line per connection. The identity opening and framed native
transaction are candidate additions only.

Graph startup reported an incompatible active generation. No graph project,
generation, pagination or coverage was established; no graph service or other
session was stopped. This is bounded direct-source evidence.

## Headless experiment

Run from the repository root on macOS with Node, Python 3 and the Xcode tools:

```sh
node docs/research/custom-native-peer-retirement-evidence/verify-peer-lifetime.mjs
```

The [driver](custom-native-peer-retirement-evidence/verify-peer-lifetime.mjs)
compiles the [C probe](custom-native-peer-retirement-evidence/peer_lifetime.c)
and runs the [owned Node fixture](custom-native-peer-retirement-evidence/verify_peer_lifetime.py).
All sockets, compiled files and processes are private to temporary directories.
It never opens VSCode, invokes accessibility, drives a desktop, or sends a
nonzero signal through the lifetime probe. Failure cleanup terminates only
children that the fixture created.

The parent remains alive through 24 child replacements. Each original socket
binding is established with a fresh post-capture nonce. Every receipt
acknowledgement is omitted by the fixture; entries are assumed terminal so this
isolates the retirement predicate.

| Control | Observed result |
|---|---|
| Live child, original bound socket | Retain in all 24 trials. |
| Listener closed and pathname absent, child still alive | Retain in all 24 trials. |
| New address in the same child process | Same kernel identity; retain the old entry in all 24 trials. |
| Child exited and reaped | Positive absence; eligible for reclamation in all 24 trials. |
| Zombie, not yet reaped | Source-derived unknown/retain; not exercised by this native fixture. |
| Later explicit selection | Local sweep removes the prior ended peer before reserving the next slot. |
| Full table of 16 captured, exited processes | Examine 16 entries and retain none. |
| Current live PID paired with a prior real birth stamp | Detect the mismatch in 23 constructed PID-reuse controls. |
| Missing binding or injected observation/permission failures | Unknown; no retirement inference. |

The [native report](custom-native-peer-retirement-evidence/verification.json)
retains each trial's PID, version, birth stamp and sweep outcome, boot identity,
input digests, and three rejected mutations. Ignoring birth changes fails the
constructed PID-reuse assertion; ignoring kernel absence fails the exited-peer
assertion; treating other observation errors as death fails the failure
classifier assertion. The mutated C must compile and reach its named Python
assertion; compiler errors do not count. The driver checks its three source
digests before and after the run.

PID reuse was constructed at the observation seam; this short run did not
exhaust the OS PID namespace. Permission failures were injected classifier
inputs, not an experiment changing host permissions. The “retain” result is
conservative, not a universal proof that the original program still executes.
No real `EPERM` was produced. The 16-entry native pass contains only processes
already exited and reaped; it is not a mixed live/ended/unknown sweep. Each
successive replacement examines at most one prior entry. Mixed retention is
checked only in the capacity-two lifecycle model, including
`unknownProbeRetainsFullTableTest`, not in a native full-capacity pass.
The table and its terminal status are in-memory fixtures, not a durable-store
implementation. The complete nonce/address vocabulary, boot guard and
pre-reservation ordering still need the actual runtime's framing/seam checks.

## Ownership checks

The [lifecycle model](../specs/models/editorExecutorLifecycle.qnt) now has separate
address-replacement, actual-peer-exit and unavailable-observation events.
An explicit request sweeps reclaimable terminal entries before admission.
Unknown probes retain even a truly ended peer; peer exit never clears a native
reservation, pending call or effect debt.

`replacementAddressIsNotRetirementTest` failed against the prior model with
`QNT511`: eviction succeeded after address replacement alone. It passes after
separating those events. A retained mutation restores that erroneous predicate.
The new 20-replacement trace omits every receipt acceptance, admits every
successor, and retains only the last terminal entry; its small capacity is two.
The full-table trace separately requires reclamation before capacity refusal.

The [model report](../specs/models/editor-executor-verification.json) records
37 named traces, 19 rejected mutations, and broad/steady/interruption samples.
The [model README](../specs/models/README.md) states every witness count, bound,
and exclusion. These are sampled consistency checks, not exhaustive checking
or a liveness proof. Actual peer exit and truthful native completion remain
environment assumptions in Quint. Its atomic deletion models an already
successful durable mutation; disk failure is outside this slice.

## Remaining design and runtime obligations

The normative [Validation contract](rejected-native-editor-transaction.md#validation-and-adoption-boundary)
owns the opening phase/deadline, descriptor-capture and active/waiting stream
checks, including crashes around reservation and the sweep/replay ordering.
These are required future checks, not results of the echo fixture. Neither
ownership model supplies those complete wire/queue compositions or disk failures.
In particular, expiry can precede completion of reservation storage while no
companion activation identity exists. Live retirement and crash recovery for
that record require the separate custom-native-opening-retirement-k70 design
and review before k67; the headless binding run establishes neither.

Actual-companion checks must bind the extension host in Modaliser's intended
runtime and exercise host reload in a surviving Code window. The headless
parent/child control illustrates that lifetime shape, but does not perform that
reload. The live experiment custom-native-transaction-overlay-k57 owns those
checks and the corresponding k65/k55 runtime condition. Old workbench commands
can still affect a surviving window after peer
death; reclamation never certifies their drain.

First initialization, missing/corrupt/unavailable records, atomic persisted
deletion/reservation ordering, and recovery across a different boot remain the
storage design's obligations. An unknown binding is not permission to delete a
record. Same-process renewal without acknowledgements can require a
user-controlled extension-host/VSCode restart; it is not automatically forced.
Native AX result/completion dispositions and automatic image keyboard delivery
remain their existing separate prerequisites. This producer requires design
review before any downstream runtime consumption.
