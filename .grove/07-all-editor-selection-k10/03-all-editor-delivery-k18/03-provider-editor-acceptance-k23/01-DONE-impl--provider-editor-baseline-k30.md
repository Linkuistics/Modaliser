# provider-editor-baseline-k30


## Goal
Establish real built-in provider selection and keyboard-focus baselines through
the actual overlay, preserving failures and native/click controls for follow-up.

## Context
First child of provider-editor-acceptance-k23, decomposed after notebook-diff
selection succeeded while keyboard focus remained in the panel terminal.
Deliver `docs/research/provider-editor-acceptance.md` and adjacent evidence.

## Done when
- Record custom, notebook and notebook-diff input classes, saved group/slot/name,
  actual overlay rows, final selection and discriminating keyboard effects.
- Record native and permitted click controls for observed focus failures.
- Retain immutable subjects, versions and reproducible isolated setup; stop the
  owned `provider-editor-k23` clone.
- Hand focus remediation and provider-loading measurement to k31/k32 without
  claiming full provider acceptance or host delivery.

## Notes
Use the k23 parent brief's running decisions and human pointer/click permission.

## Decisions (running log)

Built-in ipynb and media-preview providers supply real notebook, notebook-diff
and custom tabs. Reuse the read-only k26 type/DOM observers and k22 parts reader.
No runtime code or version identity changed.

Notebook cell focus passes. Notebook-diff overlay selection leaves focus in the
terminal; native next-editor and later native group focus reproduce the failure.
Clicking the modified cell then Shift-Right selects a character in that cell.
The human explicitly accepts pointer movement/clicks as a possible production
remedy; k31 must implement and test a properly targeted remedy, not count this
manual click as delivered behavior.

The image custom editor selects correctly and the post-key DOM observer reports
its inner body focused. However the before/after Page Down screenshots both show
the same green region, and repeated DOM readings show scrollY 960. The keyboard
probe is inconclusive, not a passing scroll test. k31 must establish a
discriminating custom-editor keyboard effect as well as resolve notebook-diff
focus. No observed input in this fixture is unknown; real unknown coverage is
unavailable and inert unknown tests are not GUI proof.
