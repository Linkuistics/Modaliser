# all-editor-selection-k10 — brief

## Decomposition

The existing notebook activation has an independently reproducible await race.
Fix that first in notebook-selection-races-k16. all-tab-activation-k17 then owns
the complete all-type activation path and current-state contract; the positional
command's active-group dependency needs source verification rather than a token
table edit. all-editor-delivery-k18 owns the isolated real-editor acceptance and
uniquely versioned installation. These remain one user outcome; no child alone
establishes that every editor is selectable in the installed companion.

## Goal

Make every editor row selectable regardless of its editor type, as requested:
“The editor list still doesn't allow me to select all the editors. It shouldn't
matter what kind of editor it is.” Deliver and verify the working fix.

## Context

The human clarified that they do not use notebooks and that VSCode's Integrated
Browser is their prime concern. `integrated-browser-focus-k38` establishes its
actual unknown input and passing page arrow-key focus through the unchanged
adapter, including already-selected, hidden/shown and closed/recreated content.
Fresh terminal stdin controls and page viewport movement supply the evidence;
neither the Release Notes exception nor notebook/custom results cover it.
The requested browser focus is content-area arrow-key scrolling for reading,
without first selecting an element or text on the page.

- Reported during visualjj-sidebar-k9; externalised because this changes editor
  selection independently of the VisualJJ sidebar action.
- Original source diagnosis, remedied by k21:
  `vscode-extension/src/tabKind.ts` restricted
  `ACTIONABLE_TAB_KINDS` to text, notebook, and custom; webview, text-diff,
  notebook-diff, and unknown rows had no action token. `actions.ts` implemented
  only those three activation branches. That explicit restriction was removed;
  the current spec and implementation include every tab input kind.
- Graph startup failed with an incompatible active generation. No generation
  or coverage was established; use graph if available, otherwise source.

## Done when

- Every listed editor type can be selected, including webviews and diff editors;
  do not merely mint tokens for actions that remain unsupported. Investigate
  editor-grid terminals too in light of the human's all-editor-types requirement.
- Use the saved strip index and exact name within the originating peer/group.
  At activation, stop if the slot is absent or its name differs. Do not search
  for a moved tab by name. The human explicitly accepts races between discovery
  and action and considers `(index, name)` sufficient identification.
- Select all types under stable conditions without resource-based reopening,
  tab/group relocation or deliberate pin/unpin operations. Preserve ordinary
  preview behavior; native focus can restore group geometry or normalize
  transient previews when previews are disabled. Verify framework choices
  against the manifest minimum and installed VSCode source.
- Update the current-state spec and comments which prescribe inert rows, and
  add failing-then-passing coverage through the existing inert extension seams.
- Use an owned testanyware clone for real-editor checks, including webview,
  diff, custom, notebook, duplicate resources in different groups, changed tab
  order, and selection from a terminal. Never drive the user's desktop.
- Deliver the updated companion through the retained installation workflow;
  distinguish installed bytes from active behavior and leave VSCode restart to
  the user. Do not reopen the rejected no-restart migration.

## Accepted activation contract

tab-activation-contract-k20 records the human's simplification: "We shouldn't
be too concerned about race conditions or VSCode changing between Modaliser
finding the editors and then acting on that information," followed by
"(index, name) would be enough for identification ... if x[index].name != name,
just stop." This replaces the earlier universal no-substitute requirement.
The contract is now in `docs/specs/vscode-window-parts.md`; its fixed native
group-local navigation also handles duplicate resources without the indexed
command's editor-service redirection. Implementation is recorded below; delivery
remains live.

webview-native-focus-acceptance-k29 records the human's explicit acceptance of
the observed native Release Notes focus limitation and instruction to continue
delivery. Correct saved group/slot/name selection is still required, while a
newly created or recreated Release Notes webview may need a later explicit
native Focus Active Editor Group action before its contents receive keys.
This exception is independent of the race agreement and does not extend to
other webviews, editor types or the VisualJJ sidebar. The current spec records
the agreed isolated overlay/native-navigation and keyboard-probe controls.
Final-byte verification and the remaining acceptance matrix stay with
all-editor-delivery-k18; the exception is not a claim of completed delivery.

During k38 the human requested verifying focus detection, revisiting prior
assumptions and pruning unnecessary work. The browser needs no remedy. Notebook
cell-focus handoff k39 and implementation k35 are abandoned; k34 closes with its
native AX discovery preserved. The actual notebook-diff native focus failure
remains documented, and its cell-focus remedy is outside this delivery because
the human does not use notebooks. All notebook row-selection coverage stays.
k36 independently resolves the inconclusive custom key probe, and k32 measures
command/API progress without a notebook-remedy dependency or a 100 ms content
readiness bound. See `docs/research/integrated-browser-focus.md`. k24 retains
browser split-group/window checks and k25 repeats the browser cases on final bytes.

k40 replaces the inconclusive custom probe with discriminating Space-scroll
evidence, including three hidden-image overlay no-effect outcomes and passing
already-selected/reselected controls. k36 remains live with k41 diagnosis and
supported handoff design; see `docs/research/custom-editor-keyboard.md`. No
custom exception, notebook-remedy dependency or production fix is claimed.

## Activation implementation

all-tab-activation-k17 is complete: source investigation, approved contract and
all-tab-dispatch-k21 supply the all-type native adapter, immutable selectors,
cleanup protections, updated consumers and automated checks (134 extension and
104 VSCode-related Swift tests). `editorActivation.ts` is bound by `extension.ts`;
the inert tests exercise that same adapter. Observed focus loss cancels active
and waiting requests, and a pending command never yields the worker on timeout.

The remaining work is all-editor-delivery-k18: its body carries the adapter and
100 ms post-command observation-window details for real-editor acceptance. It
owns the fresh companion version and retained installation flow. The manifest
has not been bumped and no changed bytes have been installed by k21.
