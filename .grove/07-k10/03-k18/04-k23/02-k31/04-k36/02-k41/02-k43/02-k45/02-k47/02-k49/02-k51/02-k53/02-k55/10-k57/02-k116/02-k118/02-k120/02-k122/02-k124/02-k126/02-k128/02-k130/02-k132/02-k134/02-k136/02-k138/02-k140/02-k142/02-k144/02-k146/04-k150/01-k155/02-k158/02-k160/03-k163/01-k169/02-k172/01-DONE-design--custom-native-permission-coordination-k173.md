# custom-native-permission-coordination-k173

## Goal

Specify and compile the permission observation/capture coordination candidate,
and disprove stale-probe, early-cleanup and synthetic-Escape schedules through
executable seams. This independently verifies memory ownership and ordering;
macOS runtime acceptance remains in k174.

## Context

- docs/research/custom-native-permission-observations.md establishes k171's real
  true-trust/apiDisabled counterexample and retains k168's failing ready control.
- docs/research/custom-permission-access-evidence contains the separate candidate.
- The editor transaction spec and permission/live-state ADRs remain the product
  contract. No production integration, new grant or restart remedy.

## Done when

1. Specify serial native observation ownership, no AX inside tap or admission
   locks, stale-result fencing, tap-ordered cleanup, and separate capture
   recovery from fresh explicit source acquisition.
2. Executable checks cover one entered probe, stop without abandoning pending
   work, unknown results, loss during a probe, repeated loss, cleanup ordering,
   stale input and each synthetic Escape post. Relevant broken controls fail.
3. Exact inherited arbitration schedules still pass. Temporary candidate
   compilation succeeds and restores production/dependency inputs.
4. Preserve the single review's findings/dispositions, source/build identities
   and limitations. The spec labels runtime qualification outstanding, and
   k174 carries all original runtime conditions.
5. Preserve owned-guest setup exclusions, stop that guest, retire and commit.

## Notes

Doubles are not native permission results. Preserve the inherited actual failing
ready control for k174. Source-read gates follow the real C return; source-return
gates precede wrapper return; publication gates retain an exact queued closure.

## Decisions (running log)

The parent exceeded one focused session after the single review identified
cleanup/callback ordering and an unfenced Escape poster. Decomposition preserves
the original acceptance in k174. This session does only the first child.

The worker revokes memory and requests cleanup. The tap consumes the request
after its preceding callback returns; canonical Scheme cleanup acknowledges
completion through the existing fence. Every Escape post checks the original
event's permission ticket.

The final formatted candidate compiled successfully with source/dependency
restoration checks. Gate/worker, exact tap cleanup, Escape, buffered replay and
inherited source arbitration checks pass; their corresponding broken controls
fail. The AXRole verdict and macOS input/authority effects remain for k174.

The owned clone was stopped after Accessibility setup failed to reach the app's
startup gate. Its on receipt, app dialog, relaunch and process/hash observations
are preserved as setup exclusions. No runtime acceptance or new-candidate
deployment is claimed. No additional ADR or production change is warranted.

Final verification passed six command groups over 2612 unchanged host input
hashes, including 2442 original build inputs. Ten deliberately broken controls
were rejected. Nineteen report links resolve, forty inherited source hashes are
preserved, and all twenty-seven drivers parse. The earlier successful interval
is retained separately because the final prose read narrowed two lifetime/retry
statements; the final interval binds the corrected report to unchanged code.
k174 remains live, so retirement closes only this child and no ancestor.
