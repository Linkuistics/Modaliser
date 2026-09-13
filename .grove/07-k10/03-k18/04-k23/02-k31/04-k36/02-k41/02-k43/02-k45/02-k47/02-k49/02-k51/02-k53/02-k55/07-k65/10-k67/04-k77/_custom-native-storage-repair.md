# custom-native-storage-repair-k77 — brief


## Goal
Define actionable initialization and repair for the candidate native executor
store, including complete loss of local markers, corrupt/unavailable state and
cross-boot records, without discarding possibly issued native work.

## Context
Consume custom-native-storage-commits-k76 and its required same-stem review and
integration before using its persistence mechanism. The k67 brief retains the
complete original storage requirements. Existing SQLite recovery of an intact
database does not detect rollback to an older valid copy or establish quiescence.

## Done when
- Design routine boot rollover before damaged-store repair: intact empty,
  LocalRetired-only and Partial-containing stores must have an automatic startup
  route under explicitly established freshness/durability or quiescence premises.
  Retain Partial until justified disposition; do not infer no-send from its phase
  if Bind could have been lost. Specify old Full/Armed and unacknowledged Receipt
  handling, including the cross-boot discharge evidence absent from the same-boot
  peer witness. Exercise interrupted rollover with obligations preserved. If it
  cannot be automatic, state the exact user cost and resolve the adoption gap;
  refusing every reboot is not completion of this requirement.
- Distinguish positively established initialization, missing-when-expected state
  and indistinguishable all-marker loss. An absent file cannot prove virgin use;
  no ordinary open may create an empty store or reset unknown obligations.
- Specify the host-owned runtime registration and recovery actor, exclusion of
  all participating runtimes (including lock-path replacement), exact process/
  native-effect and workbench-drain assumptions, and interrupted repair behavior.
  Coordinate evidence with k62/k63 without assuming their unresolved results.
- Provide concrete user-visible retry/repair steps for inaccessible storage,
  failed waiter/receipt deletion, corruption, missing state and previous-boot
  records that cannot take the justified routine rollover path. Preserve data until a justified epoch transition; no perpetual-refusal
  waiver, blind deletion, stale backup rollback or assertion that process exit
  alone certifies an issued AX effect.
- Establish or refuse cross-power-loss release inference explicitly. Exercise
  lost Bind and promotion before escaped attachment, loss of every marker,
  interrupted initialization/repair, stale repair callbacks and storage failure
  during the repair itself. Keep source, temporary-storage and actual platform
  evidence distinct; model changed ownership rules and use live controls.
- Complete the commit candidate's deployment boundaries: a failed/ambiguous
  same-image seal retains its own before/after outcome and must resolve without
  replaying the original operation; a failed rollback is not known no-commit.
  Verify complete schema/identity encodings, explicit 4096-byte page creation
  and validation before applying the 1024-page ceiling (with a valid 1-KiB-page
  wrong-format control), peak journal/allocation bounds,
  initialization publication and protection against lock/store path replacement.
  The k76 probe checks only a successful seal and refuses uncertain repair.
- Reconcile the durable storage/transaction/parent specs, glossary and models.
  Cut a same-stem review-design before k62/k63/k57 consume the completed design.
  At node close retain actual-companion binding/reload and native acceptance
  under k55/k57; no duplicate runtime experiment or dependency cycle.

## Notes
No shipping bridge, installation, implementation planning, custom waiver or host
GUI work. Use only an owned TestAnyware clone if platform GUI evidence is needed.
Do not ask the human to reboot or alter their live environment merely to design
or test the recovery procedure.

## Decisions (running log)

- The working copy starts empty at k79. Graph startup refuses an incompatible
  active generation, so no project, generation or coverage is established.
  Use bounded reads of the named storage/admission artifacts and integrated
  review; do not stop another graph session or touch host applications.
- The integrated review adds a concrete same-image seal/rollback state machine
  to the original enrollment, boot and damaged-store obligations. These have
  separate evidence seams and exceed one focused design session. Decompose:
  complete live same-boot uncertain-write resolution first; retain enrollment,
  complete-format/space bounds and runtime exclusion in a second design child,
  followed by routine boot rollover and actionable epoch repair. Each producer
  gets a tree-level design review before its consumer. Preserve every original
  completion condition in this node; no implementation planning is earned.
- Use the existing executable SQLite storage model for the resolution question:
  it can inject actual transaction boundaries and distinguish old/new images.
  The admission abstraction's atomic-commit premise stays unchanged and is a
  separate control. Neither instrument establishes power-loss persistence,
  runtime exclusion, native completion or workbench command drain.

## Decomposition

custom-native-storage-resolution-k80 completes the live same-boot original-write
and seal outcome machine, with custom-native-storage-resolution-k81 reviewing
it before enrollment consumption. It supplies no initialization or boot repair.
custom-native-storage-enrollment-k82 retains complete schema/identity encodings,
page/journal/allocation bounds, registration, exclusion and initial publication,
with its own review before the final consumer. custom-native-storage-epochs-k83
then owns automatic routine boot rollover before actionable damaged-store repair,
cross-boot discharge, user steps and interrupted epoch transitions, with a review
of the completed contract before downstream native/runtime consumption.

Every original completion condition above remains this node's obligation.
Native-effect quiescence and workbench drain remain k62/k63's; actual-companion
binding/reload and keyboard acceptance remain k55/k57's. No ancestor closes when
the first child retires, and no implementation planning is earned.

## Human scope decision

The human removed crash recovery from Modaliser during k91: "We don't need any
crash recovery for modaliser - that is way over-engineered!" The recovery work
and completion requirements above are withdrawn, not outstanding obligations
to recreate. This branch closes by abandonment of unfinished work. Completed
experiments remain historical evidence; no recovery design is adopted. The
remaining live handoff and normal-operation checks stay in
custom-native-transaction-overlay-k57 under k55.
