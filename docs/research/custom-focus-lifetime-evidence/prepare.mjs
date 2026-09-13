// Derive an isolated source from the frozen native-event experiment.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const parent = 'docs/research/custom-focus-events-evidence/';
let source = readFileSync(parent + 'FocusExperiment.swift', 'utf8');
function replace(old, value) {
  assert.equal(source.split(old).length, 2, `unique source anchor: ${old}`);
  source = source.replace(old, value);
}
const start = source.indexOf('private final class WindowEventContext');
const end = source.indexOf('private final class FocusEventExperiment {', start);
assert(start >= 0 && end > start);
source = source.slice(0, start) + source.slice(end);
replace('    private var windowContext: WindowEventContext?\n    private var previousContext: WindowEventContext?',
  '    private var windowCookie: UInt?\n    private var previousCookie: UInt?');
replace('        case "stale-event": previousContext?.deliver()', `        case "stale-event":
            let delivered = FocusCallbackRoute.shared.deliver(previousCookie.flatMap { UnsafeMutableRawPointer(bitPattern: $0) })
            journal.add(delivered ? "raw-cookie-delivered" : "stale-window-event", ["cookie": previousCookie ?? 0])
        case "rewatch-many":
            precondition(state { retained == 0 && !disposed })
            for _ in 0..<32 { stopWatching(); startWatching() }
        case "watch-fail": startWatching(failAfterRoute: true)`);
replace('private func startWatching(notificationName: CFString = kAXFocusedWindowChangedNotification as CFString)',
  'private func startWatching(notificationName: CFString = kAXFocusedWindowChangedNotification as CFString, failAfterRoute: Bool = false)');
replace('        let context = WindowEventContext(self, current)', `        guard let cookie = FocusCallbackRoute.shared.install({ [weak self] in self?.windowChanged(current) }) else {
            journal.add("watch-refused", ["reason": "route-unavailable"])
            return
        }`);
replace('            Unmanaged<WindowEventContext>.fromOpaque(refcon).takeUnretainedValue().deliver()',
  '            FocusCallbackRoute.shared.deliver(refcon)');
replace('        guard created == .success, let observer else {\n            journal.add',
  '        guard created == .success, let observer else {\n            FocusCallbackRoute.shared.retire(cookie)\n            journal.add');
replace('        let registered = AXObserverAddNotification(observer, application, notificationName, Unmanaged.passUnretained(context).toOpaque())', `        if failAfterRoute {
            FocusCallbackRoute.shared.retire(cookie)
            previousCookie = cookie
            journal.add("watch-refused", ["reason": "injected-after-route", "cookie": cookie])
            return
        }
        let registered = AXObserverAddNotification(observer, application, notificationName, UnsafeMutableRawPointer(bitPattern: cookie))`);
replace('        guard registered == .success else {\n            journal.add',
  '        guard registered == .success else {\n            FocusCallbackRoute.shared.retire(cookie)\n            journal.add');
replace('        windowContext = context', '        windowCookie = cookie');
replace('        generation += 1\n        if let axObserver {', `        generation += 1
        if let cookie = windowCookie { FocusCallbackRoute.shared.retire(cookie) }
        if let axObserver {`);
replace('        previousContext = windowContext\n        windowContext = nil',
  '        previousCookie = windowCookie\n        windowCookie = nil');
source = source.replaceAll('k127', 'k129');
writeFileSync(here + 'FocusExperiment.swift', source);

for (const name of ['drive.mjs', 'control.mjs', 'trial.mjs', 'lifecycle.mjs', 'probe.swift', 'identity.mjs']) {
  let body = readFileSync(parent + name, 'utf8').replaceAll('k127', 'k129').replaceAll('K127', 'K129');
  body = body.replaceAll('custom-focus-events-k126', 'custom-focus-lifetime-k128');
  writeFileSync(here + name, body);
}
writeFileSync(here + 'config.scm', readFileSync(parent + 'config.scm', 'utf8').replaceAll('k127', 'k129'));

let build = readFileSync(parent + 'build.mjs', 'utf8')
  .replaceAll('custom-focus-events-evidence', 'custom-focus-lifetime-evidence')
  .replaceAll('K127', 'K129').replaceAll('k127', 'k129');
build = build.replace("assert(['red', 'final'].includes(variant));", "assert.equal(variant, 'final');")
  .replace("['K129HostAdmission.swift', 'K129FocusExperiment.swift']", "['K129HostAdmission.swift', 'K129FocusExperiment.swift', 'K129FocusCallbackRoute.swift']")
  .replace('  during = inventory();', "  cpSync(resolve(here, 'FocusCallbackRoute.swift'), generated[2]);\n  during = inventory();")
  .replace("    experimentSource, experimentSHA256:", "    routeSHA256: hash(readFileSync(resolve(here, 'FocusCallbackRoute.swift'))),\n    experimentSource, experimentSHA256:");
writeFileSync(here + 'build.mjs', build);
