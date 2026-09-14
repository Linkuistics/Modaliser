# Stimulus measurement review

One fresh-context, read-only reviewer examined the stimulus, explicit diagnostic
sample, cohort driver and verifier before the final measurement. It used
in-memory fixtures and performed no guest actions.

The reviewer reproduced three false acceptances in the initial verifier:

1. An empty denied input-attempt array passed as missing input.
2. Granted runtime captures reused during denial, or the denied before capture
   reused as its after capture, passed as current terminal-focus evidence.
3. The cohort's permission observation could disagree with its matching
   journal event's trust and AX fields while still passing.

All three are actionable measurement defects. The retained driver records
completed key-down/key-up receipts, uses a unique runtime publication per
capture, and brackets each input interval with fresh in-process permission
samples. The verifier checks those identities and ordering and compares each
entire permission observation with its journal record.

The final verifier rejects all three counterexamples, plus a missing key
completion and an independently reused after snapshot. These executable checks
cover the narrow corrections; no second reviewer was invoked. This review does
not qualify a permission or keyboard remedy.
