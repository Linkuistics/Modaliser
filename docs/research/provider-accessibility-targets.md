# Provider accessibility target discovery

`provider-accessibility-targets-k37`, decomposed from
`provider-focus-remedy-k34`, 2026-09-12. Electron's documented native
accessibility activation exposed notebook-diff content that earlier ordinary
snapshots did not expose. **This establishes target discovery only. No native
AX focus action, targeted click, selection-completion handoff or production
remedy was implemented or verified.**

The human clarified that they do not use notebooks and that **VSCode's
Integrated Browser** is their priority. Their required outcome is to focus an
editor panel and then scroll its content with arrow keys to read it, without
selecting an element or text on the page. That requirement is recorded in the
[window-parts spec](../specs/vscode-window-parts.md#scenario-integrated-browser-page-focus).
No Integrated Browser fixture was exercised here; the notebook observations
below cannot establish its focus or scrolling behavior. The later
[browser trials and focus audit](integrated-browser-focus.md) establish passing
page scrolling through the unchanged adapter. On the human's pruning request,
the notebook cell-focus remedy chain is removed from this delivery; these
discovery results and the observed native limitation remain useful evidence.

## Supported discovery, and what it exposed

[Electron's accessibility documentation](https://www.electronjs.org/docs/latest/tutorial/accessibility#macos)
documents setting `AXManualAccessibility` on an application's native AX object
from third-party assistive software. The guest-only
[Swift inspector](provider-remedy-evidence/ax-probe.swift) uses
`AXUIElementSetAttributeValue` for that activation and ordinary native AX
attribute reads afterward. It does not attach a debugger, execute page scripts,
set editor preferences, select a text area or post pointer events.

The [activation result](provider-remedy-evidence/ax-activation.json) records a
trusted inspector and native return value 0. The first immediate reading still
had the window shell; a later read exposed the content. Activation's return
does not by itself establish that the tree is ready.

The final [target extract](provider-remedy-evidence/ax-targets.json), taken from
the [full native window reading](provider-remedy-evidence/ax-final.json.gz),
includes the following in the notebook-diff window:

| Observed target | Meaning and limit |
| --- | --- |
| `AXList`, description `Notebook Text Diff` | A live content container is exposed; its focus attribute is false. |
| `AXCodeStyleGroup` ancestors with original/modified diff-editor classes | Native `AXDOMClassList` exposes ancestry distinguishing the two cell editors in this fixture. It does not supply a companion peer or group identity. |
| Two cell `AXTextArea` descendants with settable `AXFocused` | Native focus can be investigated. Settable does not prove that setting it succeeds or delivers keys. |
| Each cell text area's reported size is 0 × 18 | Its center is not an established click target. A layout-derived click needs further evidence and hit-target validation. |

The text areas' description says the editor is not accessible and offers the
screen-reader-mode shortcut, despite their presence in the native tree. No
screen-reader setting was toggled in this session. Do not infer useful editing
or keyboard delivery from their labels, roles, or existence. Tree child indices,
English labels and observed DOM classes are fixture observations, not a stable
production selector. The inspector bounds descent at depth 45 and does not
claim exhaustive native accessibility coverage.

The [earlier diagnosis](provider-focus-diagnosis.md) correctly left Chromium
activation untested. These findings resolve that discovery uncertainty; they
do not resolve its owning-window, split-group or selection-completion questions.

## Native next-change control

The tested source's
[next-change action](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/contrib/notebook/browser/diff/notebookDiffActions.ts)
invokes the notebook diff control's `nextChange`. The
[control implementation](https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/contrib/notebook/browser/diff/notebookDiffEditor.ts)
sets its list focus and reveals the change. The native keyboard trial used
its contributed Option-F3 binding with the diff selected and keyboard focus
in a panel terminal containing `K34_NATIVE`, without Return. Shift-Right then
left `K34_NATIVE;2C` in the terminal while the diff list showed a focus border:
[screenshot](provider-remedy-evidence/native-next.png). This candidate did not
provide cell keyboard focus. No notebook body click or native AX focus trial
was made before the human redirected priority to Integrated Browser.

## Isolation, reproduction and identities

The owned clone `provider-remedy-k34` was created from
`testanyware-golden-macos-tahoe`, pinned explicitly on every guest operation,
and [stopped](provider-remedy-evidence/clone-stop.json). Doctor passed. Host GUI
sessions were not driven. macOS was 26.5 (25F71); Code was 1.137.0, commit
`645f29cc3176500b4b5762ba887cf2a7f0ffdf2c`, read from the guest's manifest and
[public API observer](provider-remedy-evidence/guest-identities.json).

The unchanged k22 apps archive and k31 fixture archive were extracted in the
guest. Use the [k30 reproduction](provider-editor-acceptance.md#reproducible-fixtures-and-setup)
with project/profile/extensions under `/tmp/k34-*` and its unchanged k26
read-only type observer. Modaliser and a companion were not launched/installed
for these native controls. Launch Code with the observer's extension-development
path, the isolated profile/extensions paths, and no debugging port. Open
`original.ipynb` with Cmd-P, then use Code CLI with the same profile and
`--reuse-window --diff` for original and modified. Here it opened as a real
`TabInputNotebookDiff`: group 1, slot 1, after the original notebook at slot 0.

Compile the inspector on an ARM64 Mac and transfer it to the owned guest,
restoring execute permission after upload. Invoke it there with
`--owned-guest --enable` to request activation, and later with `--owned-guest`
for a fresh reading. The explicit flag is an operator guard, not sandboxing:
the executable must only run through TestAnyware against the owned guest.

The [before](provider-remedy-evidence/subjects-before.json) and
[after](provider-remedy-evidence/subjects-after.json) records bracket only the
final read. Both guest hash commands exited 0 without stderr; every per-path
digest is identical. They cover the final inspector binary, transfer archives,
three fixtures, observer files, Code product/package manifests and compiled
desktop workbench. They do not freeze the entire app, profile, workspace
storage, or earlier exploratory activation/native-keyboard control.

The full reading is a gzip-compressed TestAnyware JSON envelope; its `stdout`
is itself JSON. The compact target extract is derived from that reading.
[Input hashes](provider-remedy-evidence/input-hashes.txt) identify the retained
inspector source, its compiled binary and downloaded official source files.
The minimum-version source downloads are retained by hash for further work;
this session did not establish a remedy across the supported version range.
The initial activation extract came from an earlier inspector revision without
DOM-class fields; the frozen final read used the retained source's binary.

## Design boundary and handoff

The [current-state spec](../specs/vscode-window-parts.md) keeps listing on the
companion model and records native accessibility only as a focus-targeting
candidate. There is no reason yet to add a new production AX seam, wire reply,
retry loop or coordinate fallback. A chosen host-side remedy still needs a
verified target action and explicit peer/group/window binding, asynchronous
selection completion, cancellation and serialization. A formal model of that
unselected mechanism would not establish the live keyboard effect.

`integrated-browser-focus-k38` establishes the priority browser's native/source
and actual-overlay behavior, including arrow-key scrolling of ordinary page
content with fresh terminal stdin controls. No remedy is needed for it. The
existing inert extension adapter and owned-clone GUI checks remain the test
seams; Release Notes retains its own bounded exception. Notebook design k39 and
implementation k35 are abandoned on the human's pruning request; k34 closes
with this discovery preserved. Custom acceptance and loading measurements have
no notebook-remedy dependency. No production tests were rerun for these
documentation and diagnostic changes, and no shipped focus behavior is claimed.

Graph startup failed with an incompatible active generation. No graph project,
generation or coverage was established; bounded source reads were used without
stopping other sessions.
