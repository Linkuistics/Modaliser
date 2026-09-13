# custom-native-peer-retirement-k68

**Reviews:** custom-native-peer-retirement-k66


## Goal
Adversarially review the peer-process binding and terminal-reclamation design
from the producer's commit before the remaining storage design and k62/k63/k57
consume it.



## Context
Read the producer's committed artifact by handle, the parent k65 charter, the
candidate native transaction spec, peer-retirement evidence and changed
lifecycle model/verifier. Storage initialization and corrupt/unavailable-record
repair remain the live custom-native-storage-recovery-k67 design; do not treat
this producer as completing that separate work.

## Done when
- Contest whether the kernel observations and identity-opening sequence bind
  the exact original peer safely across socket loss, PID reuse, process exec,
  same-process renewal and extension-host replacement. Inspect the pinned source
  and evidence limits rather than treating a green fixture as platform proof.
- Contest the terminal-only sweep, ordering before capacity refusal, unknown
  observations, bounded work and lost acknowledgements across more than 16
  replacements. Keep peer retirement distinct from native-effect completion
  and physical workbench command drain.
- Check the spec, parent spec, glossary, model predicates, mutation targets and
  retained reports agree about what is established and what remains excluded.
  Inspect whether the new identity phase introduces an unowned stream or
  reservation gap in the existing admission/waiter contract.
- Record findings against the producer's committed artifact without fixing it.
  If actionable findings remain, create the matching integrate-review-design
  step before the storage child, carrying this review's handle as its charter.

## Notes
The producer used headless owned processes only and spent no in-session reviewer.
There is no shipping protocol, host installation, native focus result, storage
repair or implementation plan in this slice. The current native and storage
prerequisites remain explicit.

## Decisions (running log)

- Reviewed producer change `493a11c6` (jj `mtwmnsyz`), the k65/k66 working
  copy, which was described but never sealed; sealed it with `jj new` so this
  review lands in its own change. Subjects: the candidate spec, the parent
  spec, `CONTEXT.md`, the lifecycle model, test model, verifier and retained
  report, the research note and its five evidence files, the k55 and k65
  briefs, the live k57/k62/k63 bodies, `server.ts`/`extension.ts` (digests
  match `sources.json`), the seven pinned XNU files (fetched at
  `f6217f89`, SHA-256 matches the manifest) plus `uipc_socket.c`,
  `uipc_socket2.c` and `kern_exit.c` at the same revision for the owner-PID
  and start-time semantics the manifest does not cover. No test, build or
  verifier was run; digests of the evidence and model subjects were computed
  and match both retained reports. No in-session reviewer was spent.
- Findings warrant integration before the storage design consumes the
  contract: cut `integrate-review-design` with `leaf-insert` at
  `custom-native-storage-recovery-k67`, the first live sibling entry after
  this leaf in k65's directory.

## Findings

Line numbers are `docs/research/rejected-native-editor-transaction.md` at
`493a11c6` unless another file is named. Ordered most severe first.

### 1. Medium — the identity-only opening is missing from the spec's phase and receiver tables; its failure vocabulary and the companion-side bound exist only in the non-normative research note, and one prior ordering sentence now contradicts it

Lines 280–283 add `identify`/`identified` to `focus-editor-native`, and 298
says "After the identity-only opening exchange" the sequence is
`accepted → …`. Neither the phase table (287–296) nor the receiver/state
table (307–318) has a row for either frame, so the spec does not answer:

- a companion receiving `identify` while it already holds its active dialog
  and its unattached waiter — the two-stream bound at 392–393 is Modaliser's,
  and the companion's own bound at 341–347 counts active, waiting and retired
  dialogs, none of which an identify-phase stream is;
- `begin` before `identified`; a second `identify` on an identified stream;
  an `identified` whose nonce or echoed address mismatches (388 covers failed
  *captures*, not wrong replies); an `identified` after the 200 ms budget;
  EOF between the two captures; a crash after `identified` and before `begin`;
- a companion-side bound. Lines 330–331 disarm the legacy 5 s idle timeout
  once an initial frame is complete, and `identify` is a complete initial
  frame; nothing then bounds a stream parked between `identified` and `begin`
  at the companion when Modaliser is not running its 200 ms timer. "Refuse
  another acceptance instead of accumulating streams" (346–347) has no
  counterpart for identify-phase streams.

Every one of these cases is listed in
`docs/research/custom-native-peer-retirement.md` under "Remaining design and
runtime obligations", but `CLAUDE.md` defines `docs/research/` as "never a
statement of current behaviour", and `SPEC-FORMAT.md` puts test seams in the
spec. The Validation section (669–674) names the opening only as excluded
from both models, and the Swift seam list (567–572) omits identity capture,
which `vscode-editor-lifetime-native` performs on a descriptor owned by
`vscode-editor-dialog-native` (555–556); the one-runtime sentence (559–561)
covers the coupling, the test-surface sentence does not.

Line 197, "Reserve a replay slot before sending an initial request, including
a same-peer waiter", predates the opening: the first frame now sent is
`identify`, which precedes reservation (389–390, "Only then reserve … and
send the operation's `begin` frame"). The two sentences agree only if
"initial request" means `begin`; say so.

Direction is the integrator's: add the two opening phases and their refusal
rows to both tables, state the companion-side bound, move the runtime
obligations into Validation, and reword 197.

### 2. Medium — the deferred actual-companion binding and surviving-window host-reload check is owned by no live leaf

Lines 460–465: "The actual-runtime experiment must check that binding and a
surviving-window host reload." The k55 brief (117–125) says the same. The
only live runtime-experiment leaf, `custom-native-transaction-overlay-k57`,
was not touched by the producer: its Context cites k60–k63 only and its Done
when covers "later explicit selection after lost acknowledgement using the
supported k62/k63 completion rules" — no k65 contract, no identity binding,
no host reload.

k65's Done when, first bullet, reads "Define and verify positive evidence …
including extension-host reload in a surviving window". The headless run
substitutes a Python parent and Node children for that
(`verification.json` `limits[0]`), which k66's own Done when permitted, so
this is not a defect in the witness. It is a reconciliation gap: at k65's
close that bullet is met only if some leaf performs the actual check, and
today none names it, so the Retire cascade would find the gap late.
Direction: name it in k57's Context and Done when, or cut a bounded evidence
leaf, and say in the spec which owns it.

### 3. Low — pinned-source accuracy and evidence limits the spec and research note should state precisely

Verified against the seven pinned files plus `uipc_socket.c`,
`uipc_socket2.c` and `kern_exit.c` at the same revision:

- `LOCAL_PEERTOKEN` is `proc_find(peerso->last_pid)` at query time
  (`uipc_usrreq.c`, `uipc_ctloutput`). An accepted socket's `last_pid` is
  copied from the listener at connect (`uipc_socket2.c:384`) and updated only
  by that socket's own bind/listen/accept/connect/send/receive/poll/kqueue
  paths (`uipc_socket.c`, `so_update_last_owner_locked` callers); the
  connecting process updates only its own socket. So "capture first" (381)
  reads the listener's owner and is not timing-dependent. Confirmed; the spec
  could say why.
- `kill(pid, 0)`: `proc_find`, else `pzfind` → 0 for a zombie, else `ESRCH`;
  `cansignal` → `EPERM`; no delivery for 0 (`kern_sig.c`, `kill`). Confirmed.
  The "similarly named audit-token signal function" the research note says
  rejects signal zero is `psignal_by_audit_token`, `proc_info.c:3564–3575`
  (`signum > 0` required), reached from `proc_signal_with_audittoken`; it is
  not in the signal file the sentence sits under. Cite it.
- With `arg == 0`, `PROC_PIDTBSDINFO` never consults the zombie list
  (`proc_info.c:2166–2172`), and the probe passes 0. A zombie therefore
  classifies as *unknown* (birth read `ESRCH`, zero-signal 0), not as the
  table's "matching birth … retain" row (415). Same outcome, but the prose at
  423 should say which row, and the research table has no zombie row. Prompt
  reaping by VSCode's launcher is the unstated assumption.
- `p_start` is fresh per created process and copied only on the exec path
  (`kern_fork.c:1124–1132`, `kern_exec.c:2732`), with no write in
  `kern_exit.c` or `kern_proc.c`. So "different birth ⇒ different process"
  holds and equal stamps across processes need a same-microsecond fork; the
  hedge at 419–423 is right and can cite the exec-path copy.
- `proc_pidpathinfo` returns `ESRCH` for a null text vnode, and
  `PIF_COMPARE_IDVERSION` mismatch and an absent PID return the same code
  (`proc_info.c:2176–2189`): three causes, one code. Confirmed.
- Limits not stated: the native "full table" pass observes 16 processes that
  had all exited before the pass; no native pass mixes live, ended and unknown
  entries in one sweep (only the model's `unknownProbeRetainsFullTableTest`
  does, at capacity 2); `sweepExamined` is at most 1 per replacement; the
  classifier-error controls inject errno values and no real `EPERM` was
  produced.

### 4. Low — a stronger kernel identity is in the same pinned file and is neither adopted nor rejected

`PROC_PIDUNIQIDENTIFIERINFO` returns `p_uniqueid` (64-bit, never reused
within a boot) and `p_idversion`, finds zombies when `arg != 0`, and
`PIF_COMPARE_UNIQUEID` sits beside `PIF_COMPARE_IDVERSION`
(`proc_info.c:1505–1515`, `2166–2172`, `2191–2193`). Recording `p_uniqueid` at
binding would make "same process" a positive comparison instead of "matching
birth stamp, not assumed unique", and would classify a same-PID exec (same
birth, new idversion — 422) as ended rather than retained. Not a defect; the
Alternatives section (706–716) should adopt or reject it, since the hedge at
419–423 exists only because the birth stamp is the chosen key.

### 5. Low — sweep write-failure semantics and ordering are under-specified

- 434–442 collect deletions on every explicit selection and "persist the
  deletion batch before reusing capacity. A failed write retains the original
  entries and refuses with storage failure." Whether the write happens when
  the store is not full, and whether its failure refuses a selection that
  needed no capacity, is not stated. One reading turns a cleanup-write failure
  into refusal of every selection; the other defers the batch until capacity
  is needed. Say which.
- The order between the same-peer replay (354–359) and the sweep (394) is not
  stated. They touch disjoint entries except the unknown case; say which runs
  first.

### 6. Low — decisions recorded elsewhere are missing from Alternatives and the adoption list

- Age-bounded eviction was proposed by k61 finding 2 and rejected by k64
  ("No age eviction or unsafe reset is adopted"); Alternatives (706–716)
  records the two other rejections and not this one.
- The adoption list (699–701) names three ADR subjects; binding a kernel
  process identity to a socket peer as retirement evidence is a fourth with
  real rejected alternatives and is not named.
- k62's Done when asks for "the exact old-instance exit witness" for the
  executor; the spec (183–189) now carries a peer witness with concrete kernel
  rules and does not say whether the executor's own predecessor witness reuses
  them. Two lifetime witnesses with different rules would be one seam too
  many; say which.

### Contested and found sound

- The two-capture, fresh-nonce binding: capture one before the nonce, echo,
  capture two equal on token (PID and idversion) and birth ⇒ the echo writer is
  the process bound at capture one, given no descriptor transfer; PID reuse
  between captures is excluded by idversion monotonicity; pre-nonce buffered
  bytes cannot satisfy the echo. The probe implements exactly this
  (`verify_peer_lifetime.py` `bind_identity`; `peer_lifetime.c` `capture_peer`
  requires a successful `proc_pidpath_audittoken`, which closes the race
  between `getsockopt` and `proc_pidinfo`).
- The observation table (411–417) is complete over birth-read outcome × birth
  equality × zero-signal result, and every non-positive combination retains.
  The classifier order (different birth, then `ESRCH`, then present, else
  unknown) is correct under interleavings where the process exits between the
  two syscalls.
- The sweep never touches a non-terminal entry: model `canReclaim` requires
  `stored`, which only `retireNative` sets under `quiet`; the
  `sweep-uncertain-native` mutation and `peerExitDoesNotSettleEffectTest`
  discriminate it. `currentPeer` and `matches` refusing ended generations
  match "no receipt is delivered to the replacement" (447).
- `replacementAddressIsNotRetirementTest` fails against the prior eviction
  guard and `new-address-proves-death` restores it. All five new mutation
  anchors are unique (the verifier asserts it) and each is discriminating for
  its named trace. 37 traces, 19 mutations, the README witness table and the
  retained JSON agree; both retained reports' subject digests match the
  current files.
- The three probe mutations are discriminating and the driver requires an
  `AssertionError`, so a compile failure is not credited; boot identity is
  checked before and after the run.
- Peer retirement is kept distinct from native completion and command drain
  in the spec (444–447), the glossary, the model and the research note.

### Boundary

The original requirements stand. Nothing here is a keyboard-delivery claim or
a custom-editor waiver. k67 keeps storage initialization and repair; k62 and
k63 keep their evidence questions. Findings 1 and 2 warrant integration before
k67 consumes the contract.
