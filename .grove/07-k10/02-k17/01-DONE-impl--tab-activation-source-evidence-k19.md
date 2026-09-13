# tab-activation-source-evidence-k19


## Goal
Make the installed positional activation command's identity and completion
limits reproducible without driving an editor.



## Context
Read the notebook race tests and the current companion activation seams.
The candidate is VSCode's `workbench.action.openEditorAtIndex`.

## Done when
- Record installed version, commit, source hashes and official source links.
- Replay the actual extracted command handler against inert services, showing
  stable selection and counterexamples for changed positions and pending loads.
- Carry the unresolved contract and implementation work into explicit children;
  do not claim all-type activation is implemented or GUI-verified.

## Notes
Evidence belongs in `docs/research/vscode-tab-activation-boundary.md` with its
replay under `docs/research/evidence/tab-activation-source/`.

## Decisions (running log)

The graph CLI cannot start alongside the active incompatible generation. No
project, generation or coverage was established; use direct source evidence
without shutting down other sessions.

The installed handler looks up a numeric index in the then-active editor pane's
group and discards `openEditor`'s promise. A pre-dispatch identity check and an
await of this command do not establish exact activation or loading completion.
Decompose the original leaf at this contract boundary. Preserve its requirement;
do not silently accept best-effort positional activation on the user's behalf.

Use the actual-handler replay as the disproof instrument. A fresh read of the
same prose adds less evidence; the next design leaf must independently establish
the mechanism and contract. No in-session reviewer was materialised. The replay
demonstrates the command boundary only, not GUI behavior or an exhaustive API
impossibility claim.

The replay's stable control and an exact-identity oracle were each deliberately
mutated in temporary copies and failed as expected. The final unmodified replay
checks the counterexamples and all input digests. No production behavior or
companion version changed in this evidence child.
