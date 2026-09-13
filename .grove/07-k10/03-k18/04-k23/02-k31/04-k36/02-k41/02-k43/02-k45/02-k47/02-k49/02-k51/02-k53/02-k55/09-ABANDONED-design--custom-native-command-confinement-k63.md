# custom-native-command-confinement-k63

## Goal
Establish whether old companion-issued workbench commands can affect a successor
after peer replacement, and complete the native-admission/drain contract for
that exact effect boundary.

## Context
Consume k60's current native-transaction spec and k61's review/integration.
Native admission releases on durable native retirement, not remote done.
A same-peer worker still awaits actual navigation/layout promises. Before an
offer, cancellation can leave an old command pending while the native executor
retires without issuing native work.

The lifecycle model retains old command records and updates only their old
bookkeeping when a callback arrives. It does not establish that the actual
workbench command stays physically confined when the extension host restarts
inside the same surviving window. A replaced socket peer is not a destroyed
native window. Source evidence must carry that distinction.

Start with editorActivation.ts's fixed command set and the pinned Code command
handlers/RPC paths, including focusNextGroup, next/previousEditorInGroup,
focusActiveEditorGroup and the public layout read. The original supported
minimum and installed revision are recorded in the parent evidence; verify
against the source actually used rather than an arbitrary current version.

## Done when
- Trace command dispatch, completion, cancellation and window selection through
  the actual workbench. Distinguish effectful navigation from read-only layout.
  Determine what an extension-host restart or window close does to an already
  dispatched command, including same-window successor peers and another window.
- Establish the required conflict scope before permitting successor native
  work. If original-window confinement and fresh route checks are insufficient,
  design the smallest executable command-drain fence or revise admission;
  do not restore a global dependency on remote done without its own argument.
- Specify positive lifetime/confinement evidence, stale callback refusal, lost
  replies and the later explicit-selection progress path. A socket failure,
  peer-generation counter or callback tombstone cannot stand for physical
  command quiescence.
- Reconcile the current spec and lifecycle abstraction in place. Extend and
  verify the actual property claimed with deterministic interrupted traces and
  falsification controls, stating what source/runtime evidence remains outside
  the model. Commission review of substantial redesign before k57 consumes it.
- If a native experiment is needed, use a newly owned TestAnyware clone and
  stop only that clone. No host GUI, installation, new Code permissions or
  automatic keyboard-delivery claim. Preserve all ancestor acceptance criteria.

## Notes
k62 owns AX effect quiescence and executor-lifetime recovery. This leaf owns
workbench-command effects only. k57 still owns the complete actual-overlay
image matrix and any later implementation planning.

## Integration constraints
Integration k64 adds a specific adversarial interleaving: an old extension
host dispatches focusNextGroup; its peer is replaced in the surviving window;
the command lands after the successor's ready/public revalidation. The marker,
selected image strip and native content route may remain unchanged while the
active public group moves. Check both trusted Space and workbench-keybinding
destination. A fresh route comparison is not an active-group check. Establish
physical exclusion or a concrete command-drain fence before k57 consumes it.
Dead-peer replay reclamation belongs to custom-native-recovery-storage-k65 and
must not be confused with command completion.

## Human scope decision

The human removed crash recovery from Modaliser during k91: "We don't need any
crash recovery for modaliser - that is way over-engineered!" The recovery work
and completion requirements above are withdrawn, not outstanding obligations
to recreate. This branch closes by abandonment of unfinished work. Completed
experiments remain historical evidence; no recovery design is adopted. The
remaining live handoff and normal-operation checks stay in
custom-native-transaction-overlay-k57 under k55.
