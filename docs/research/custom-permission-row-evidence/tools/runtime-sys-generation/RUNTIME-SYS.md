# Source-exact host runtime-sys generation

This independently identified successor leaves runtime-sys/ and all k256
receipts unchanged. It compiles unchanged SysSync.swift plus the
Foundation-only Harness.swift and checks SysSync against all three historical
source maps. It uses the separate compiler-metadata reader with 128 MiB
per-value and 256 MiB aggregate bounds. Required roots include that reader's
entire qualification receipt and its scanned build inputs.

## Commands

```sh
node docs/research/custom-permission-row-evidence/tools/runtime-sys-generation/controls.mjs docs/research/custom-permission-row-evidence/tools/runtime-sys-generation-k257-final
node docs/research/custom-permission-row-evidence/tools/runtime-sys-generation/controls.mjs --verify docs/research/custom-permission-row-evidence/tools/runtime-sys-generation-k257-final
node --test docs/research/custom-permission-row-evidence/tools/runtime-sys-generation/check.test.mjs
```

Creation requires new receipt and exclusively owned scratch directories. Partial
failures are preserved and never reused as completions. The harness writes only
to its owned temporary config. The original k252/k242 requests retain their
anchors and consuming times; their payloads are never changed. Input metadata
is frozen before generation, rechecked after controls, and final output metadata
is frozen before publication. Verification consumes both original intervals and
independently generates and mutates a new scratch tree.

The complete inventory includes directories (including empty ones), dotfiles,
regular-file bytes, README and fingerprint. Links, symlink ancestors and special
files refuse; limits are 20,000 entries and 64 MiB per regular file. This bounded
link-free tree contract is not general guest topology resolution. Native cached
success after changed contents is explicitly tested; the independent consumer
must refuse those bytes. Missing/changed/added members, empty directories,
README/fingerprint changes and removal, links and restoration are exercised.
Outer CLI controls refuse omitted executable roots, a substituted executable,
late completion, noninteger consuming time and extra fields before native calls.

## Evidence limits and handoff

Host generation binds rules and actual prepared bundle inputs; it cannot certify
guest deployment, guest metadata, effective production path or guest sys state.
Bundle mtime changes can change the fingerprint. Compiler scans and receipts
do not close historical compiler/linker/Foundation/loader/dynamic dependencies.
Metadata observations need quiescent inputs. External anchors require separately
retained trust and are not authenticated attestations.

Every k253 condition remains with k255: full source/build/dependency/runtime
closure; both build receipts and six bootstrap files; complete protocol/prelude/
tools; helper/controller/native observer ancestry; Code/companion/fixtures/profile;
intended guest Node (Code with ELECTRON_RUN_AS_NODE=1), loader/rpath/shared-cache/
system commands and dynamic reads; golden bytes and reconciled intended boot
cohort; actual deployment/boot/signature-trust/runtime-sys/guest freezes; both
complete preparation/readiness consumers and missing/changed/late/unenumerated
controls. Startup wiring remains k223. k193/k197 retain all criteria and caps.
No app/GUI, guest, setup/start allowance or native slot is used. No environment
ancestor closes, native infeasibility is not inferred, and no crash recovery is
introduced. The previous k256 instrument refusal remains valid for its old reader.

## Scratch ownership regression

The first k257 run generated the tree, then the inherited harness rejected its
own cached config: Foundation resolves an existing /private/tmp path to /tmp
but leaves the not-yet-created path unchanged. The new harness uses POSIX
realpath on the parent before generation and the config before cached use.
It still refuses parent and final symlink aliases. SysSync.swift is unchanged.
The focused native harness test reproduces the old failure and checks the repair.
The first partial receipt remains at runtime-sys-generation-k257 and is not a
completed freeze; the final run uses runtime-sys-generation-k257-final.
The validation record at ../runtime-sys-validation-k257/ distinguishes every
completed result from development runs.
