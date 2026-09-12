# custom-native-storage-repair-k77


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
