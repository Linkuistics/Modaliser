# companion-live-migration-k7

## Decisions (running log)

- The human withdrew the no-restart requirement: "Actually, this is overkill.
  There are many reasons to restart VSCode, including VSCode updates. Let's not
  worry about this." Their subsequent "please continue" authorizes closing out
  this direction. Abandon the migration experiment, the remaining lifecycle
  design, and its implementation-planning consumer; retain the existing
  restart-based installation and the independent VisualJJ request.
- The experiment stopped at testanyware preflight. TestAnyware 2.1.0 reported
  healthy prerequisites and created the owned `modaliser-migration-k7` clone
  from `testanyware-golden-macos-tahoe`. Its guest was macOS 26.5 (25F71), with
  no VSCode installed. No extension fixture was built, no editor was launched,
  and no migration result was measured. The owned clone was stopped successfully.
- Fold the current installation boundary into the existing packaging decision
  and installation spec; remove the unused legacy-coexistence decision. This
  closes the abandoned design path without claiming its original acceptance
  criteria passed. No lifecycle artifact remains to send for review.

## Original goal

Use the approved testanyware experiment to establish a concrete first-migration
mechanism: install a distinguishable successor in already open VSCode windows,
isolate it from the resident shipped companion, and preserve the running hosts
and unrelated work. Deliver observed evidence and the resulting migration
design boundary for companion-live-install-k8; do not begin production changes.

## Context

- The human approved: "Allow the limited legacy exception and test it." This is
  authorization to perform the isolated experiment, not a request for another
  approval before starting it. The exact exception is in
  the then-current legacy-coexistence decision. That exception has since been
  removed from the current ADR set; the retained installation choice is in
  `docs/adr/0028-companion-extension-ships-in-the-app-and-installs-on-request.md`.
- Read `docs/specs/companion-installation.md` and experiments F/L in
  `docs/research/companion-live-install-a.md`, applying the later adoption note
  to L: old sockets and old pointer writes may continue, but new routing may
  never depend on them. Later owned reloads still require complete disposal.
- The baseline companion is `antony.modaliser-companion` 1.0.0 at Modaliser
  commit `5560660464ed4e27fe264e10c2c1632270b39718`. Use its unmodified sources
  for the resident baseline; do not add a hook/instrumentation to make migration
  work. The editor baseline is VSCode 1.137.0 commit
  `645f29cc3176500b4b5762ba887cf2a7f0ffdf2c`; record any guest version difference
  and its consequences instead of silently extrapolating.
- Candidate: a minimal separately named extension activated by native VSIX
  installation, retaining `extensionKind: ["ui"]` and `onStartupFinished`,
  with peer sockets/pointer in a namespace the legacy writer and sweeper cannot
  touch. Start with a distinguishable `parts` response plus the existing bounded
  focus operations. Use only as much fixture code as needed for the experiment;
  a future stable loader is not assumed already present in the old entry.
- The native bundle CLI avoids a user-installed `code` PATH shim. Choose the
  guest's actual bundle, make profile/user-data context explicit, and avoid
  inheriting integrated-terminal `VSCODE_IPC_HOOK_CLI` routing state. Do not
  mutate VSCode internals or inject through a debugger.

## Done when

- Load `using-testanyware` before any GUI operation. Check capabilities and
  available golden images, create and pin a clone owned by this session, perform
  all editor installation, focus changes, socket probes, and process observation
  inside it, and stop only that clone when finished. No host desktop operation or
  install into the user's real extensions/config/socket directories is allowed.
- Before migration, two open windows on distinct folders run the unmodified
  shipped companion, an independent sentinel extension, and terminal work.
  Keep a disposable Grove job running in the guest. Save legacy peers and rows;
  demonstrate baseline replies, focus claims, and each job's progress.
- Record app/main, OS window, renderer, and extension-host identities before,
  during, and after the operation, using start times/nonces as well as PIDs.
  Track sentinel activation nonce, callable response, heartbeat progression, and
  terminal/Grove identity and output; set an explicit heartbeat-gap threshold.
  Surviving terminal processes alone do not prove shared-host continuity.
- Build the successor VSIX from source and invoke the absolute native CLI with
  `code` absent from PATH. Both already open windows must demonstrate the
  requested successor's identity and distinctive actual behavior without
  restarting/reloading or first cycling focus to activate it. Probe unfocused
  peers directly for identity; retain the normal focus requirement on actions.
- Repeatedly switch windows, observe old pointer writes and old socket replies,
  and establish that successor discovery/listings use only its own namespace.
  Exercise saved legacy rows and freshly drawn successor rows: each can affect
  only the original part or nothing, never a part reached by translating tokens
  across peers. Capture a negative control that would detect accidental use of
  the legacy pointer, rather than accepting a final pointer snapshot as proof.
- Establish and test a supported native operation that prevents future legacy
  activation without restarting current hosts. Open a later window and confirm
  the successor build and absence of a newly activated legacy instance there.
  Retained legacy instances in the original windows are expected, not a teardown
  success. If registration removal cannot be made safe, record that precise gap.
- Repeat installation of the same candidate without creating another successor
  identity, losing routing, or disturbing unrelated work. Test one failed or
  incomplete installation and retry; distinguish installed bytes from per-window
  behavior. Also exercise F's fresh-install path, a non-default profile with
  explicit selection, and an intentionally uncovered profile as a control.
- Record exact versions, installation argv/environment choices, fixture source
  or reproducible build instructions, subject digests, continuity observations,
  per-window outcomes, and every limitation in
  `docs/research/companion-live-migration.md`. Update the installation spec with
  what the experiment actually establishes, including the supported coverage.
- Report failures without a host restart, success-only source instrumentation,
  or expansion of the human's exception. Evidence must be sufficient for the
  next design child to adopt a mechanism or name the remaining gap. No production
  live-install claim or final lifecycle design is due from this experiment.

## Notes

This is a bounded design experiment, not another broad literature survey. Do the
real-editor work the human requested. A scratch extension/observer is an
instrument; finish editing and digest its inputs before measurement, use one
writer per result, and record controls. If platform feasibility fails, keep the
next design honest rather than spending time building a loader that cannot be
installed. Owned A-to-B-to-C reload behavior is later implementation acceptance;
this experiment settles the previously missing first handoff.
