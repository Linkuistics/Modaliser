# custom-native-storage-resolution-k84

**Integrates:** custom-native-storage-resolution-k81

## Goal
Triage the review's findings on the live seal-resolution candidate and apply
the real ones to the storage spec, the experimental storage model, its tests,
verifier and retained report, the research note, the transaction spec and the
consumer bodies, before custom-native-storage-enrollment-k82 consumes the
candidate.

## Context
Read the findings from the review leaf's own commit; they are anchored to
`docs/research/rejected-native-editor-storage.md`,
`docs/research/rejected-native-editor-transaction.md` and
`docs/research/custom-native-storage-commit-evidence/*` at `ab194944`, which
no later change has touched. The producer's decisions are in
custom-native-storage-resolution-k80 and the k77 brief; the prior chain is
k76–k79. The review ran nothing and spent no reviewer; this leaf may spend one
narrow reviewer on a non-mechanical change.

## Done when
- Each finding is classified and the accepted ones are applied in place: the
  storage spec's resolution section and transition table; the model, test
  module and verifier where a rule or control changes, with the storage
  verifier rerun and the retained report refreshed only then; the research
  note's evidence statements; the transaction spec where a disposition is
  cross-referenced; and the bodies of k82, k83, k62 or k57 where an
  obligation is newly assigned.
- Rejected findings are recorded with the reason in this leaf's running log,
  not silently dropped.
- The k82, k83, k62, k63 and k57 boundaries are preserved: no enrollment
  mechanism, epoch transition, runtime lease, native completion disposition,
  shipping wire method, implementation planning or custom-editor waiver is
  introduced here. Substantial redesign is externalised as a new producer
  review chain beside this leaf rather than absorbed.

## Notes
The most severe finding concerns what the sticky-cancellation rule leaves
behind for the transitions the resolution section does not name; settle its
assignment before k82 and k83 read the candidate. The remaining findings are
unclear contracts, not rule errors in the seal machine. Process-crash
atomicity still certifies neither power-loss ordering nor native quiescence.

## Decisions (running log)

- Read the k81 findings from commit f18e362a against producer ab194944. The
  working copy starts empty. Graph list_projects refuses the active incompatible
  generation; no project, generation or coverage is established. Bounded reads
  cover the named storage model/tests/verifier and contract artifacts; no other
  graph session or host application is stopped.
- Finding 1 is a real contract gap: committed-but-unreported Arm leaves Armed
  even though cancellation prevents issue. Keep the existing certificate boundary;
  this integration does not invent the synchronized never-issued disposition.
  State Arm and Complete's exact old/new phases and remaining retirement debt.
  Assign the storage-caused armed case to k62's disposition work, k83's actionable
  recovery cost and k57's runtime controls. Add uncertain Arm/Complete cases to
  the existing storage parametrisation. The global send block remains an
  unresolved adoption prerequisite, not an accepted availability trade-off.
- Finding 2 is an unclear contract. Define successful native writer join, retain
  failed/deferred close as a live predecessor, and require the immediate seal
  lock even for an observed no-commit image. SQLite's close and rollback-lock
  contracts support this; the seal detects retained writer locks, not all live
  connections or future work. Assign actual predecessor-alive/close-failure
  controls to k82, preserving the separate executor lease requirement.
- Finding 3 is an unclear contract. The owner makes one immediate synchronous
  resolution attempt after join and before reporting the failed selection.
  Subsequent recovery attempts require explicit recovery action; selections
  arriving while pending are refused, never queued or used as retry triggers.
  After recovery and obligation discharge a fresh selection gets a new opening.
  Keep the experiment's finish/resolve calls separate for injection and state
  inspection; k57 must test the runtime scheduling/report boundary.
- Finding 4 is an unclear contract. Revision exhaustion pauses the entire store,
  preserving all records and pending ownership. A justified new-epoch publication
  must reset revision; another same-epoch seal cannot do it. Charge this exact
  shape to k83 without designing that publication here.
- Verification: the expanded existing parametrisation passes all eight uncertain
  result cases. The full storage verifier passes 73 named cases (68 storage,
  five verifier) and 24 exact-assertion mutations, including rejection of native
  completion without a certificate after a committed-but-unreported Arm. A second
  run matches the full normalized report byte for byte; model, tests, verifier
  and strict configuration digests match before/after and current bytes.
- Ruff format at 100 columns and Ruff E4/E7/E9/F/I pass. An initial broader E
  invocation flags three existing long mutation strings; those are unchanged.
  Pyright is not installed directly; uv's isolated executable initially cannot
  resolve pytest, then passes strict checking with the measured python3 supplied
  via --pythonpath (zero errors/warnings). Local inline file/anchor checks pass
  with missing-file and missing-anchor controls rejected.
- No transition rule or native certificate is added: the executable model change
  only documents its separate finish/resolve step boundary. The tests and retained
  mutation establish the existing conservative behavior. All four findings are
  accepted; none is discarded. The glossary's seal/armed definitions already
  state these distinctions, and the existing ADR set remains current: no storage
  adoption or hard-to-reverse architecture decision is made. Parent-spec and
  models-README summaries now state the same evidence boundary.
- No in-session reviewer is needed for these contract clarifications and covered
  existing transitions; no substantial redesign is absorbed. k82 retains actual
  close/exclusion evidence, k83 actionable recovery/epoch publication, k62 native
  disposition, k63 command confinement and k57 scheduling/native acceptance.
  The admission/Quint artifacts are unchanged; their prior research result stays
  attributed to its original run, not to this integration. No production build,
  GUI, installation or host restart runs.
- Retirement audit: each k81 finding is classified and repaired in the candidate
  or assigned to an existing owning consumer with its unresolved cost explicit.
  k82 and k83 remain live in k77, so this retirement closes no ancestor and
  requires no parent-chain promotion. The candidate still earns neither a
  shipping bridge, implementation planning nor a custom-editor waiver.
