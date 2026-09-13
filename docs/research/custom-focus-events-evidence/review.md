# Bounded observer review

One independent inspection-only reviewer read the experiment, unchanged owner,
Scheme seam and checker. Graph startup/coverage were unavailable; both readers
used exact source. No reviewer operated the guest or changed files.

Three findings changed the lifecycle checker:

- A pending call retired after owner disposal reports `disposed`, even when
  replacement had already cancelled it. The first run reached native return
  and failed its incorrect cancelled-result assertion. Its partial record is
  `lifecycle-wrong-disposal-expectation.json`; it is not a passing trial.
- Checking for no result while a worker is queued cannot distinguish a stale
  event that cancels it: the result is deferred until the scheduled callback
  runs. The final trial resumes token 301 after the stale event and requires
  worker entry and a normal returned result before introducing real focus loss
  against a separate queued token 302.
- Replacement had already cancelled native token 401 before application loss.
  A separate sole token 501 now receives its first cancellation signal after
  actual application departure and remains retained until the controlled native
  body returns. Token 402 independently establishes waiting cancellation.

The main trial's application-departure snapshot includes the earlier same-app
cancellation, so it establishes delivery rather than independently attributing
that waiting result. The red application-only control and final 402 phase supply
the independent cancellation evidence.

Synthetic stale delivery invokes a strongly retained old context. It proves
generation rejection, not raw AX `refcon` safety under arbitrary queued delivery
after teardown. The reviewer found no concrete use-after-free interleaving in
the inspected main-thread removal sequence; broader teardown qualification stays
with live integration. No second reviewer pass was claimed.
