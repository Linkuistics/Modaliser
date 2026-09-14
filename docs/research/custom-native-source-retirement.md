# Source cancellation and registration retirement

The k153 experiment qualifies source observations and controller ownership in
the unshipped composed image handoff. The inherited subject begins one
accessibility-enabling write after a cancelled binding reply returns, begins one
additional read after a cancelled read wrapper resumes, and deallocates its
controller with a native job still held. The candidate prevents those three
failures. It retains one controller after Scheme registration release until
actual source and carrier retirement permits replacement.

This result extends [disposed cleanup](custom-native-disposed-cleanup.md), whose
subjects and evidence remain unchanged. The
[current spec](../specs/vscode-native-editor-transaction.md) carries the earned
rules. It does not approve production adoption or complete the k148/k146
acceptance charter. The remaining cancellation matrix is k154, wider binding
k149, acquisition/permission/product limits k150, and final reconciliation k151.

## Ownership and cancellation decision

Use one process-owned slot for the current nonretired controller. The Scheme
library holds a real ARC registration token. Its destructor synchronously closes
source/carrier admission, then queues main-loop detachment. Initialize the
carrier before publishing that token. Synchronous cancellation uses bounded
memory and existing locks, without native calls, socket waits or UI. Feedback
and teardown remain outside the Scheme evaluation fence.

The slot survives registration release, including after the source worker has
returned and only weak carrier/timer/callback routes remain. It cannot admit
another owner while old work is retained. A listing or refused row routes one
explicit cleanup request to that old owner; it creates no waiting selection.
When source and carrier work have returned and watchers are removed, clear the
slot. The next explicit listing can acquire a fresh registration. No abandoned
owner list or background retry loop is introduced.

```mermaid
flowchart LR
  Registration[Scheme registration token] -->|strong until release| Controller
  Slot[One process slot] -->|strong until retirement| Controller
  Worker[Source worker and main completion] -->|strong through return| Controller
  Controller --> Watchers[Native subscriptions and callback route]
  Controller --> Carrier[Carrier and owned native work]
  Carrier -. weak callbacks .-> Controller
```

Each source observation strongly retains its application/window references.
The binding queue publishes completion only after the binding method returns
and its local observation is released. Cancellation cannot replace its watchers
while that worker is still running. The existing numeric-cookie route rejects a
retired callback without dereferencing an old Swift object.

Recheck a decoded frame after the source wire returns, before enabling
accessibility, and before each source read. The local current check claims only
the next native call in that synchronous worker turn. The instrument updates a
bounded probe counter before OS entry. Cancellation after the check may precede
entry through thread preemption or counter-lock contention and cannot retract
the claim; no queued hop or controlled hold separates check and call. A false
current check begins no further native operation. This is neither atomic OS cancellation nor
permission to interrupt a call already entered.

## Executable comparisons

All raw records, subjects and drivers are in
[`custom-source-retirement-evidence/`](custom-source-retirement-evidence/).
The inherited directory preserves k152 behavior with the new controlled probes;
the top-level Swift files are the candidate. The source and native-queue gates
are actual executing call boundaries, not fabricated completion records.

| Control | Inherited / deliberately broken behavior | Candidate behavior |
| --- | --- | --- |
| Return a held `bound` frame after revocation | One AXManualAccessibility write begins | Zero enabling writes; separate source-return gate still retains the worker |
| Cancel the second source-read wrapper, then resume it | A third read begins | Read count stays at two; native references remain retained through the separate return gate |
| Destroy the registration token while its queued cleanup is held | Deliberately deferred cancellation begins one enabling write | Synchronous cancellation begins zero; controller and watchers survive until source return |
| Release registration with native job held before preparation, after source return | Controller deallocates while retained count remains one | Controller and finishing notice remain; no second owner is installed; job return permits retirement |
| Release registration while source read and worker return are independently held | Additional candidate lifetime case | Replacement is refused, observation destruction precedes controller destruction, and a later listing acquires a fresh source |
| Release registration with parked navigation | Additional candidate cleanup case | Return alone leaves the controller retained; the next explicit listing drains it, clears feedback and permits replacement |

`source-trial.mjs` also requests replacement through the actual editor listing
while return is held, then delivers the previous raw callback cookie after
replacement. Generation stays unchanged while held; the fresh source remains
ready after the stale delivery and no selection is implicitly admitted. The
cancelled source workers finish in 0.70–0.95 seconds in the final cohorts, below
the existing three-second observation budget: that budget does not mask the
ordering difference.

`owner-source-trial.mjs` releases the real strong registration property, not a
numeric work counter. `owner-trial.mjs` first disposes and observes the source
worker's return, removing that worker's independent strong capture before
testing queued-native ownership. In the inherited failure, the controller can
no longer journal final carrier retirement; its last recorded count and watcher
flag cannot establish continued ownership. The released gate and peer return
are recorded separately.

The parked candidate sample first expires its transport observation, then is
disposed and loses its registration. It qualifies retention and explicit cleanup,
not disposal or native departure as the first cancellation cause. Its
[screenshot](custom-source-retirement-evidence/candidate-owner-parked-feedback.png)
shows the fixed native finishing message while the origin remains observable.
k152 retains the earlier disposal-before-transport and entered-focus controls.

One fresh ownership review found the queued-destructor cancellation gap. The
same ARC destructor is used in the paired `registration-trial.mjs` control, with
its queued main-loop cleanup held independently. The broken branch deliberately
defers cancellation; the normal branch cancels synchronously. This test
discharges that finding without another reviewer. All predecessor findings,
review scope and qualifications are classified in
[`review.md`](custom-source-retirement-evidence/review.md).

## Real image regression

The final candidate uses the real F6 editor overlay and `h` image row in a single
group, starting once with hidden image content and once with the image already
selected. Each trial begins with fresh terminal marker bytes plus Down. Passive
CDP observations record subsequent trusted Space delivery to the image document.

| Initial image state | Scroll before → after | Zoom | Terminal bytes after selection and Space |
| --- | --- | --- | --- |
| Hidden | 0 → 441 px | 100% → 100% | Unchanged |
| Selected | 0 → 441 px | 100% → 100% | Unchanged |

Both host journals contain one preparation, one native focus entry/return and
one returned result. The peer records real image preparation, validation, hook
return and activation return. A native return alone is not the keyboard oracle.
See `final-hidden*.json` and `final-selected*.json`, including their raw runtime,
terminal, tab and host/peer snapshots and screenshots.

## Subjects and verification

All GUI and native work ran in the newly owned pinned TestAnyware clone
`custom-source-retirement-k153`, with VSCode 1.137.0, macOS 26.5 (25F71), and a
1920×1080 display. Accessibility was granted through guest System Settings for
each ad hoc signature. A nonblocking Screen Recording prompt remained visible
in some screenshots; it supplied no input or readiness evidence. The environment
read returned complete version text despite a VM launcher timeout. The clone is
stopped; [`vm-stop.json`](custom-source-retirement-evidence/vm-stop.json) records
the successful stop of that exact ID.

Each final guest cohort inventories 3,260 files before and after, byte-identical
within its arm. The complete VSCode app, Modaliser app/resources, both extension
trees, Scheme runtime cache, configuration, fixtures, profile files and the
acquisition cadence file are included. Between arms, only the Modaliser executable
differs. Forty-five local Swift sources and executing instruments remain unchanged
across the final cohorts. JSON command and observation files are explicit
instrument channels, not immutable program inputs.

Both temporary Swift builds succeeded against inventoried repository sources
and dependency checkouts. Build injection restores the original Scheme engine
and removes generated source files. The offline checker rehashes those restored
inputs and checks every injected Swift file against its build record. Each
downloaded deployed executable matches its compiled subject over all bytes before
the trailing code signature, except the two signature-length fields; the retained
binary-identity records include exact hashes, offsets and lengths. The same
`binary-identity.mjs` algorithm is used for the inherited binary by substituting
only its input/output paths and cohort/build filenames.

The initial inventory omitted the cadence file; those preliminary records are
qualified and retained separately. Final controls repeat with the file included.
Other retained harness failures concern an overlay toggle, replay of the old
instrument command into a replacement controller, and launcher completion of
shell removal. The final driver publishes an empty command before replacement.
No Swift subject changed during its final measured cohort.

Run the offline checks from the repository root:

```sh
node docs/research/custom-source-retirement-evidence/verify.mjs
```

[`verification.json`](custom-source-retirement-evidence/verification.json) records
four source comparisons, two destructor comparisons, one source-owner control,
three native-owner comparisons and two real image regressions. Six deliberate
in-memory corruptions are rejected by the evidence checker. Those checker tests
are distinct from the executable failing subjects above.

Tier 2 graph evidence is retained in `graph-evidence.json` and the final coverage
record. Task-directed both-direction traces are fully returned; several heuristic
edges point into unrelated predecessor copies and omit ARC/callback relationships.
Exact source resolves those claims. The final generation is
2026-09-14T12:01:57Z. All checked Swift subjects and dependencies have matching
metadata without recorded gaps. The SVG fixture is excluded by suffix; the
settings fixture and new report are not tracked in that generation, and the
checker/spec changed after it. Direct reads of those files and the changed spec
passages supply the fallback. No-recorded-gap metadata is a best-effort signal,
not a complete call-graph proof.

## Boundaries left open

The read gate holds the wrapper after an actual AX read; the source-return gate
holds its worker before return. Neither manufactures an OS hang. The registration
control destroys the actual token in a still-live Scheme library; source inspection
establishes the same stored-property destructor path for library destruction.
Entire LispKit-context release and every off-main destruction interleaving are
not sampled. Synthetic old-cookie delivery does not establish a queued macOS
callback after native removal. A parked owner may remain retained indefinitely
if no explicit cleanup can observe return; its count and storage remain bounded.

Independent image preparation, entered focus, hook/helper return, supersession,
native departure as first cancellation cause and lost-reply/disconnect cases
remain k154's composed matrix. Binding, permission-loss behavior, unavailable-origin
feedback and measured product limits also remain open. The live-state ADR and
withdrawal of persistent recovery remain in force. This result changes neither
the Integrated Browser requirement nor the accepted native Release Notes
exception; it restores no withdrawn notebook-cell remedy. k25 still owns any
eventual versioned installation. No production implementation plan is added.
