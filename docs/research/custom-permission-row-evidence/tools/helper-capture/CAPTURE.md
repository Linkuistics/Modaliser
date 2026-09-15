# Checked guest helper capture path

k218 supplies [helper.mjs](helper.mjs), copied from the frozen parent launcher.
It imports the unchanged [k213 controller](../composition/settings-helper.mjs)
and unchanged [native prefix classifier](../native-receipt.mjs). Preserve those
relative paths when preparing a guest resource. The original helper, k207
helper-result, native receipts and composition receipts remain unchanged.

## Behavior

Capture no longer executes the stray classifier referencing variables local to
`native()`. The controller still catches and journals capture errors and continues
the declared semantic operation. The launcher's journal consumer now marks its
outer evidence flag false on `capture-failed`, including thrown spawn errors.

`completed:true` and exit 0 mean the semantic sequence completed. Consumers must
separately inspect `evidenceComplete`; a capture failure returns false in both
stdout JSON and result.json even when the semantic sequence completed. A native
mutation failure still stops the sequence, returns exit 1 and retains its prefix
classification. Neither field grants native admission or qualification.

This is capture-process completion reporting, not proof of PNG validity, capture
permission, actual screen content or prompt exposure. Even successful native
screencapture requires the original responsible-process/content validation.

## Reproduce

From the repository root, with the retained Node executable (26.8.2 for this run):

```sh
node --test docs/research/custom-permission-row-evidence/tools/helper-capture/capture.test.mjs
node docs/research/custom-permission-row-evidence/tools/helper-capture/check.mjs --verify docs/research/custom-permission-row-evidence/tools/helper-capture-k218
```

For an independent evidence root, replace `--verify` and its argument with a new
output directory. The command refuses an existing output root, preserves partial
failures and prints JSON. `--help` documents usage and exit codes. Verification
checks retained inputs and all output hashes, then runs the actual launcher again
in fresh temporary directories and compares every named outcome. Timing and
temporary paths are archived raw but are not expected to repeat byte-for-byte.

The original regression can also be rerun; these two tests must fail:

```sh
HELPER_TEST_LAUNCHER="$PWD/docs/research/custom-permission-row-evidence/tools/helper.mjs" node --test docs/research/custom-permission-row-evidence/tools/helper-capture/capture.test.mjs
```

The predecessor's full exact replay is separate:

```sh
node docs/research/custom-permission-row-evidence/tools/composition/check.mjs --verify docs/research/custom-permission-row-evidence/tools/composition-k213
```

It passed during k218, including its unchanged predecessor revalidation. The
capture checker freezes composition and k212 receipt trees but does not silently
claim to rerun those broader build/source/native-guard checks.

## Executable controls and limits

Each case launches the actual complete CLI in a new Node process. The explicit
test-only preload redirects the two known subprocess commands to the inert Node
fixture, rejects other child-process entrypoints, and observes calls to k213's
real `run` method without replacing controller behavior. No application, guest,
native AX operation or screen-capture API runs. Successful fixture output is
deliberately plain text labelled as inert, despite the launcher's `.png` suffix.

The native fixture supplies complete synthetic snapshots and checks outgoing
ancestor chains against its independently numbered observation tree. It applies
synthetic effects and emits controlled native prefixes. It does not replace
k213's Swift guard composition tests or validate actual AX behavior. The preload
is a test boundary for these inspected sources, not an OS sandbox for arbitrary
untrusted programs. Only the native clock bootstrap occurs before controller
`run`; all subsequent native/capture requests are observed inside that invocation.

Controls cover:

- Successful capture, nonzero exit, signal termination, missing executable and
  thrown spawn error, through removal, nested confirmation and Add/Later flows.
- Every CLI mode, complete nested picker/prompt ancestry, and continuation after
  capture failure with the exact expected mutation sequence.
- Refused-before-entry, entered-without-return, returned-error,
  returned-success-process-failed, indeterminate-prefix and successful prefixes.
- The original full-launcher scope/flag failures; copied missing-flag and
  missing-capture mutants; and a copied old-controller mutant that omits the
  outer window ancestor. Required capture counts and action order are explicit.

The result anchor binds before/after hashes of this complete source directory,
the Node binary, original helper/controller/classifier/helper-result, composition
source and receipt trees, and k212 receipt tree. Raw command/config inputs,
boundary observations, native requests, stdout/stderr, journals and results are
retained. The result itself is excluded from its output inventory and must be
preserved separately as the trusted external anchor. This is integrity under a
trusted anchor, not authentication against wholesale replacement. Host runtime
closure, metadata and guest deployment transformations remain k249's work.

## Handoff

k217 and k249 must consume this launcher, its exact two imported modules and the
retained `helper-capture-k218/result.json`, revalidating this command and k213.
k223 retains startup wiring; the native SettingsAX executable and k220 monitor
remain separate inputs. This receipt repairs a concrete helper prerequisite.
It closes no environment ancestor, allocates no guest or slot, and establishes
no native feasibility, permission, capture/content acceptance or admission.
Responsible-process validation remains k192's runtime obligation. The live-state,
no-crash-recovery decision is unchanged.
