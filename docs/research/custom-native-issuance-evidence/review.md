# Host issuance contract review

One fresh-context adversarial reviewer inspected the host contract, prototype
and tests. The review was bounded to in-process ordering, cancellation and
return ownership. It read the exact source and reproduced two counterexamples
without changing files. Both findings were valid and actionable:

| Finding | Reproduced behavior | Correction and executable evidence |
| --- | --- | --- |
| An abandoned public focus promise could reject unhandled | Runner starts focus and throws before awaiting it; native later rejects; the ticket reports error but the unhandled promise still terminates the process | Focus failures are result values, observed by both the retained native-return promise and callers. The abandoned-focus test failed on the unhandled native rejection before this change and passes afterward. Ordinary rejection and synchronous-throw cases also pass. |
| Closing dispatch permission suppressed cancellation while native work drained | Runner returns while its native call remains pending; cancellation or a new selection leaves its signal unaborted and reports returned | A closed scope still accepts cancellation while its request occupies the active slot. The test failed on false versus true signal state before the change; both ticket-cancellation and supersession traces now pass and report cancelled after actual return. |

The parent also found a test-instrument defect with a scratch mutation: removing
the native-return await still passed because two microtask yields observed the
worker too early. The assertion now observes after one event-loop turn, while
the native promise remains deliberately pending. The same mutation now fails
the pending-call assertion and its independent control stays green. This yield
belongs to the test harness, not a content-readiness delay.

The final checker records named cases, seven isolated mutation controls, the
separate existing companion adapter cases and unchanged input hashes in
[verification.json](verification.json). The concrete fixes are covered by
executable red/green traces at this seam; no second in-session reviewer was used.

The review does not establish Swift synchronization, live focus subscriptions,
wire framing, peer retirement after disconnect, native target binding or GUI
delivery. The openly stated remote-completion gap was not classified as a defect
in this host-only artifact; it remains a production-adoption prerequisite in
the current spec and following design leaf. No graph coverage was available.
