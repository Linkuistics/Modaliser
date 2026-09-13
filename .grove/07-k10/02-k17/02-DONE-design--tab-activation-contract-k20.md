# tab-activation-contract-k20


## Goal
Resolve how all editor types can be activated under the exact-existing-tab
contract, including the extension-host/workbench race.



## Context
Consume `docs/research/vscode-tab-activation-boundary.md` and its actual-handler
replay. The command's promise does not represent editor loading completion.
Source evidence is bounded; this is not proof no other mechanism exists.

## Done when
- Establish a source-supported activation mechanism for every tab type and
  group, including terminal-to-editor focus, preview and overlapping loads.
- State where identity is checked relative to the workbench mutation. An index
  check on the extension replica or a post-action check is not atomic identity.
- If only best-effort positional selection is available, bring the concrete
  trade-off to the human before relaxing the parent's no-substitute requirement.
  Do not abandon the requested all-editor work or approve workbench injection
  by implication. A bounded identity operation would need its own support and
  lifecycle evidence.
- Update the current-state contract and sharpen all-tab-dispatch-k21 with the
  accepted mechanism, race behavior and test seam. Reconcile the parent criteria
  only if the human explicitly changes them.

## Notes
Check API/source compatibility with the manifest minimum as well as the
installed editor. A fixed command name alone is not an identity guarantee.

## Decisions (running log)

The parent's exact-existing-tab requirement remains binding. The source replay
is evidence against the positional candidate, not permission to weaken the
requirement or to inject workbench code. Compare bounded alternatives against
the installed 1.137.0 source and the manifest minimum, 1.136.0, before choosing.

Graph discovery was attempted with `list_projects` at Verify tier. The CLI
refused startup because a pre-coordination or unverified generation is active;
no project, generation, pagination or coverage evidence was obtained. Use direct
source for the bounded companion/API/activation paths without stopping other
sessions to repair the service.

Use the existing digest-pinned actual-handler replay as the counterexample
instrument. A new abstract model would restate the already demonstrated
check-to-use gap; it cannot establish an API operation or its deployment support.

The human relaxed the race requirement: "We shouldn't be too concerned about
race conditions or VSCode changing between Modaliser finding the editors and
then acting on that information." Adopt best-effort activation with ordinary
live-token/focus checks; do not spend further work on atomicity, workbench
injection, or a model of concurrent edits. Preserve correct selection under
stable conditions, existing tab/group ownership, preview state, and the bounded
wire protocol. Reconcile the parent criteria and durable contract accordingly.

The indexed candidate also has a stable-state limitation: its editor-service
call can honor `revealIfOpen` by choosing an active duplicate in another group.
Use the group-local navigation command family for the design instead: its base
action calls the chosen group's `openEditor` directly and awaits the result.
Native navigation may visit intermediate tabs and groups; it retains their
ownership and order but can restore/expand groups under VSCode's normal focus
behavior. The ordinary command cost and native focus behavior belong in the
contract, rather than an invisible promise of an atomic direct jump.

The human then specified the identification rule: "I think (index, name) would
be enough for identification - then on acting, if x[index].name != name, just
stop." Capture the strip position and exact label when listing, within the
originating peer and group; refuse a missing slot or changed name instead of
searching for a replacement position. Keep the selector immutable behind the
existing token-only wire. Exact input-object identity is unnecessary and also
incorrect as an activation guard: VSCode refreshes public input wrappers on
ordinary active-tab updates.

Keep a single bounded activation operation on the existing injected peer seam,
with native navigation in its adapter. Exposing each command on that interface
would spread routing/sequencing over the caller and adapter; exposing one
operation keeps both behind the surface the tests and production caller share.
Editor entries retain their original listed Tab for conditional cleanup, whose
object-membership, metadata and dirty-state protections remain in force.

The one in-session review found four issues. The input-wrapper guard was
actionable and is removed by the adopted selector rule. The already-active
case was actionable and gets an explicit group-focus command. The group-order
finding clarified the contract: traverse group identities without assuming
`tabGroups.all` has navigation order. Native transient-preview pinning and
group restoration are visible host-behavior limits, now stated separately from
ordinary preview preservation and tab/group ownership. These are direct
source-supported corrections, not a new mechanism requiring another review.

The selected API/navigation/opening declarations match between official
1.136.0 source and the installed 1.137.0 commit. The unchanged digest-pinned
indexed-handler replay still reproduces its six recorded cases; that is a
constraint on the rejected command, not a GUI proof of the chosen adapter.
The changed Markdown passed local-link/heading and added-whitespace checks,
with unchanged subject digests during verification. No implementation code or
GUI session was changed here. all-tab-dispatch-k21 and all-editor-delivery-k18
retain implementation, automated regression coverage, isolated acceptance and
installation; the parent nodes therefore remain live.
