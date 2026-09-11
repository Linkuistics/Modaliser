# notebook-selection-races-k16


## Goal
Make existing notebook selection refuse stale targets after document loading,
and use the surviving tab's current group and preview state.



## Context
`focusEditor` currently captures the column before `openNotebookDocument` and
does not recheck focus, membership, or input after that await. The conditional
cleanup path in the same module demonstrates the existing post-await discipline.

## Done when
- Deferred-promise tests reproduce focus loss, closure/replacement, changed input,
  group reorder/move, and changed preview state during notebook loading.
- The implementation refuses invalid targets and passes current column/preview
  to the notebook adapter; official minimum-version API confirms the options.
- The extension suite passes. Update the current-state spec for this increment.
- All-type activation and VM delivery remain explicit live siblings; this child
  makes no installation or real-editor acceptance claim.

## Notes
Graph startup failed due to a pre-coordination/unverified active generation;
no graph project, generation, or coverage is established. Direct source fallback.

## Decisions (running log)

Preserve the existing notebook API pair for this independently useful fix.
After loading, recheck window focus, actual Tab membership, and input identity;
then read column and preview immediately before showing. This closes the local
await gap; it does not make the extension-host/workbench RPC atomic.

The minimum supported VSCode 1.136.0 declarations expose notebook `preview`.
Forward it explicitly instead of allowing the user's preview setting to decide.

The eight new behavioral regressions failed against the original implementation:
four invalid-target cases still called show, both group changes retained column 1,
and both preview states were omitted. The rejected-load case already passed and
remains a control. After the fix, the extension suite passes all 105 tests.

For this bounded behavioral claim, deferred-promise regressions are the doubt
instrument: each exposed its missing guard or stale argument before the fix.
No separate reviewer is spent. The broader all-type source/RPC and real-editor
questions remain with the live siblings, not conclusions from these tests.

Final verification: `npm test` in `vscode-extension` passed 105/105. All named
test/suite outcomes matched the preceding green run. SHA-256 manifests before
and after covered 285 files under the extension (source, tests, fixtures,
configuration and installed dependencies; generated `out` excluded) with no
subject changes. Temporary run logs are `/tmp/modaliser-k16-{red,green,final}.log`
and digests `/tmp/modaliser-k16-subjects.json`. No GUI or installation ran.
