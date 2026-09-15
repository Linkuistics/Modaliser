# custom-native-permission-settings-helper-k206

**Reviews:** custom-native-permission-settings-helper-k204

## Goal
Adversarially inspect the executable Settings helper before the consumer builds
on its semantic actions and receipts. Allocate no guest.

## Context
Read the producer commit and docs/research/custom-permission-row-evidence/tools/
HELPER.md, helper-result.json and receipts-k204/. The k192 node preserves the
full contract, especially item 2 and the planned helper/consumer boundary.

## Done when
- Inspect controller/native transport composition, identity binding, selection
  and parent checks, prompt/picker branch handling, complete absence/new-row
  rediscovery, deadlines and one-mutation behavior. Challenge races between
  separate AX reads and actions and distinguish refusal from a wrong mutation.
- Check controls against actual transport behavior; the native transport is
  compiled, but its GUI branches have no native acceptance. The retained pane
  snapshot proves button exposure only; synthetic row/picker URLs, selections
  and prompt titles must not become assertions about real Settings.
- Inspect direct native prefix receipts on errors/unreturned calls, exclusive
  outputs, input hashing, build reproducibility and the conservative clock bridge.
  Verify that every claimed property has adequate evidence or an explicit limit.
- Produce findings, without edits. Any integration belongs before
  custom-native-permission-row-consumer-k205. Keep admission and native
  qualification false and preserve all original k192/ancestor obligations.
