# VSCode companion installation and VisualJJ — brief

## Goal

Add the requested top-level `v` / `VisualJJ` action to the VSCode overlay,
activating the VisualJJ sidebar in the current window. Retain the existing
companion installation flow, with the user restarting VSCode at a convenient
point after installation.

## Scope decision — no crash recovery

The human explicitly removed crash recovery from Modaliser during
custom-native-storage-allocation-k91: "We don't need any crash recovery for
modaliser - that is way over-engineered!" The durable executor store, recovery
seals, receipt replay, boot/repair and cross-restart continuation requirements
are withdrawn. See `docs/adr/editor-actions-use-live-state.md`.

The unfinished recovery/storage branch and its recovery-specific native/command
investigations are abandoned. Completed experiments remain historical evidence.
custom-native-transaction-overlay-k57 now owns the smallest live, in-memory
handoff and its normal-operation checks plus the original image keyboard matrix.
No crash-recovery prerequisite may be regenerated from an older brief or model.
All editor selection, browser reading, loading and final delivery work remains.

## Scope decision

The human withdrew the no-restart installation requirement during
companion-live-migration-k7: "Actually, this is overkill. There are many reasons
to restart VSCode, including VSCode updates. Let's not worry about this."
They then asked to continue. Close out the live-migration investigation and its
remaining lifecycle-design and implementation-planning work. Do not reopen that
work merely because its original acceptance criteria remain unproved.

The durable installation choice is in
`docs/adr/0028-companion-extension-ships-in-the-app-and-installs-on-request.md`
and `docs/specs/companion-installation.md`. Source research remains useful, but
no live-install mechanism was implemented or established by a real-editor test.
The migration experiment stopped at guest preflight and its owned clone was
stopped. The current installer and release-facing restart instructions remain.

## Done when

- The VSCode overlay has a top-level `v` item labelled `VisualJJ` that opens or
  focuses the VisualJJ sidebar in the current window, including repeated use.
  Preserve the user's other composition and the library/configuration boundary.
- VisualJJ absence, disablement, and its editor-panel preference are handled
  without changing unrelated settings or invoking repository operations.
- Relevant automated checks pass, and real-editor checks establish the requested
  sidebar behavior using testanyware as described below.
- The durable installation documents describe the retained copy-and-restart
  flow and distinguish installed bytes from active behavior. The rejected
  live-migration work does not remain as an active completion requirement.

## Remaining work

The human clarified during provider-focus-remedy-k34: "I don't use notebooks
at all, my prime concern is browser panels in the editors", identifying
VSCode's Integrated Browser. `integrated-browser-focus-k38` establishes its
real unknown input and passing page keyboard focus through the unchanged
overlay adapter. Already-selected, hidden/shown and closed/recreated browser
cases and both native controls pass with fresh terminal stdin controls, five
page Down-arrow events and 200 pixels of scrolling. No browser remedy is needed.
The browser focus outcome is to select editor panel X and immediately scroll
its content with arrow keys to read it. Selecting page text or focusing a form
field is not the requirement and does not demonstrate the requested outcome.

The human then asked to verify focus detection, revisit working/failing
assumptions and prune unnecessary future work. Notebook handoff design k39 and
implementation k35 are abandoned; k34 closes with native AX discovery k37
preserved. The notebook-diff failure was real, but its cell-focus remedy is
removed from this delivery; notebook row selection remains required. Custom
keyboard acceptance k36 remains independent because its earlier probe was
inconclusive. Loading measurement k32 remains a bounded command/API-progress
check, without a notebook-remedy dependency or 100 ms content-load requirement.
See `docs/research/integrated-browser-focus.md`. k24 retains group/window checks
including the browser; k25 repeats the browser cases on final versioned bytes
and owns installation. No new host delivery occurred in k38.

k40 now establishes a discriminating custom-image Space probe, with three hidden
overlay selections showing no scroll effect and already-selected/reselected
controls passing. k36 remains live with k41 diagnosis/handoff design; see
`docs/research/custom-editor-keyboard.md`. No custom waiver, production fix or
host delivery is claimed. The owned k36 clone is stopped.

k42 supplies exact command/provider attribution and reproduces the image gap
with native next-in-group. The immediate pre/post-navigation focus experiments
do not reliably repair it. k41 is now a node with completed command-boundary
design k42 and live custom-editor-ready-focus-k43. Within k43, k44 diagnoses
trusted Space reaching the workbench BODY despite loaded, unfocused image
content; k45 owns the supported observation/action handoff still needed through
the overlay. See `docs/research/custom-editor-input-targeting.md`. No custom
remedy is adopted. The owned k41/k43 clones are stopped, and production source
and host installations remain unchanged.

k46 establishes an effective native image focus control: setting the image web
area's `AXFocused` restores trusted Space scrolling in observed hidden and
recreated failures with zoom unchanged. This is not automatic overlay delivery.
The exposed webview is outside the native group subtree, so k45 remains live
with `custom-image-peer-handoff-k47` for originating peer/window/group binding
and the bounded handoff. See `docs/research/custom-image-native-target.md` for
the controls, delayed focus observation and launcher-timeout qualifications.
The owned k45 clone is stopped; no production remedy or host installation is
claimed.

k48 establishes the native placeholder-to-image `AXLinkedUIElements` association
with duplicate resources, replacement and two-window controls; see
`docs/research/custom-image-native-association.md`. k47 is now a node whose live
`custom-image-peer-rendezvous-k49` owns the remaining peer/public-group join,
automatic overlay delivery and bounded lifecycle. The native association and
k46's separate focus control do not complete custom acceptance. The owned k47
clone is stopped; no production focus action or installation was added.

k49 separates the remaining rendezvous into native window observation k50 and
group/automatic handoff k51. The actual companion's status item distinguishes
identically titled native windows and tracks hide/show and item renewal in
isolated controls. This is conditional on native exposure and checked framework
identifier rendering; no status UI, request protocol or focus action is adopted.
See `docs/research/custom-peer-native-window.md`. k51 retains the public-group
join, repeated automatic image delivery and bounded lifecycle. The owned k49
clone is stopped; custom acceptance remains open.

The human additionally requires every editor type to be selectable from the
editor list. `all-editor-selection-k10` owns removing the current explicit
text/notebook/custom-only restriction from the installed companion. Source
implementation and automated checks are complete in all-tab-activation-k17;
all-editor-delivery-k18 owns real-editor acceptance and fresh-version delivery.
The human accepts changes between discovery and action as a best-effort boundary
under the position/name check; see the all-editor brief and current-state spec.

In webview-native-focus-acceptance-k29 the human accepted the observed native
Release Notes focus limitation and asked to continue delivery: the correct tab
is selected, but its contents may need a later explicit native focus action.
This is the bounded exception in `docs/specs/vscode-window-parts.md`; it does
not establish another editor's focus behavior. Other focus requirements and
the separate notebook scope decision above retain their isolated controls.
The remaining matrix and fresh-version installation stay with
all-editor-delivery-k18.

visualjj-sidebar-k9 delivered the independent sidebar addition planned by
visualjj-sidebar-k5, including the operation, shipped example, live composition,
installation and isolated real-editor checks. See
`docs/research/visualjj-sidebar-delivery.md` and its adjacent evidence directory.
Companion 1.3.0 preserves cleanup and adds the fixed VisualJJ capability; do not
reuse its identity for different bytes in all-editor-selection-k10. The installed
app is a local development build retaining branch metadata 4.0.0; the previous
4.4.0 app is backed up. Host processes were not restarted: the user must relaunch
Modaliser and restart VSCode when convenient to activate installed bytes.
The owned acceptance clone is stopped. The original companion
requirements/research/contract tasks remain as completed historical work; the
unperformed migration, lifecycle design, and implementation planning are
abandoned on the human's instruction.

## Verification boundary

The human requires testanyware for all GUI checks: "Make sure to test these
using testanyware so you don't interfere with my running sessions." Load
`using-testanyware`, create and pin an isolated clone owned by that test session,
and stop only that clone when finished. Never use the user's desktop, editor,
terminals, or Groves as the test environment. Acceptance of a user-controlled
VSCode restart does not authorize tests to restart the user's editor.

Pure checks use existing inert seams and temporary directories. The VisualJJ
leaf names the operation, composition, and real-editor cases it must verify.

## Pointers

- `docs/specs/vscode-window-parts.md`: the bounded companion protocol and
  peer/token addressing.
- `docs/adr/0021-decision-free-libraries.md`: operations belong in libraries;
  keys and labels belong in configuration.
- `docs/adr/0023-native-reach-is-host-installed.md`: inert outward test seams.
- `Sources/Modaliser/Scheme/examples/vscode.scm`: the shipped VSCode composition.
- `Sources/Modaliser/Scheme/lib/modaliser/apps/vscode.sld`: the VSCode operations.
- `CONTEXT.md`: the companion, peer, token, and pointer vocabulary.

Graph discovery was unavailable because the CLI reported an active
pre-coordination or unverified generation. Re-establish availability in a session
that needs code discovery without stopping other sessions to obtain it.
