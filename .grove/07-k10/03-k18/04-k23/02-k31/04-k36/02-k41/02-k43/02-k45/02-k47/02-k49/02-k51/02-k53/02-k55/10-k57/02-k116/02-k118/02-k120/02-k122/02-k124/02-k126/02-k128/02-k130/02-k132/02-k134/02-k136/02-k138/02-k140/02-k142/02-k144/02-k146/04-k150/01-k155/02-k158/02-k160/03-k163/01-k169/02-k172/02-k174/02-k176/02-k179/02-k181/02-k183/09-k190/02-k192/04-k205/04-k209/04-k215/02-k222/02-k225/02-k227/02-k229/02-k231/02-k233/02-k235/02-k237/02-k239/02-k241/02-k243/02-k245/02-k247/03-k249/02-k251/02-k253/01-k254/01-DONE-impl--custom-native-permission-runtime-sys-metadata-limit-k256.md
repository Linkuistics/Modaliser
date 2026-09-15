# custom-native-permission-runtime-sys-metadata-limit-k256

## Goal
Deliver a reproducible diagnostic for the concrete compiler metadata limit that
stopped k254 before runtime-sys generation, preserving the original frozen reader.

## Context
The source-exact Swift harness compiled successfully. Input metadata collection
then refused Swift's 68,978,124-byte resource fork because unchanged k234 permits
64 MiB per metadata value. This is an instrument limit, not native infeasibility.
Read tools/runtime-sys-limit-k256/LIMIT.md beneath
 docs/research/custom-permission-row-evidence and the k254/k253 briefs.

## Done when
Retain the attempted source/build/command evidence and exact refusal. Independently
read and hash the actual oversized resource fork before/after the unchanged reader
refusal, with a declared bound. Demonstrate a smaller actual compiler fork passes
and matches the native reader digest. Reject success, missing-path, wrong-size and
signal substitutes. Provide a repeatable receipt verification command and byte
manifest. Qualify the unexecuted generation/consumer controls explicitly and give
all remaining k254 conditions to k257; k255 retains full k253 environment work.
No guest, native slot, admission, permission criterion change or production edit.

## Notes
Delivered in tools/runtime-sys-limit-k256 and tools/runtime-sys/verify-limit.mjs.
Only this diagnostic retires. k254 and k253 remain live. The original reader and
predecessor subjects are unchanged. No runtime-sys generation or full metadata
freeze completed; the retained attempt has no request/completion anchor.
The one fresh review was spent on the attempted generator; its validation fixes
still require actual CLI mutation controls in k257. The initial development run
was interrupted and is excluded from completed evidence.
