// Offline acceptance of retained native trials; this never starts a VM.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve, relative } from 'node:path';
const here = resolve('docs/research/custom-focus-events-evidence');
const read = name => readFileSync(resolve(here, name), 'utf8');
const json = name => JSON.parse(read(name));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const results = [];
const deployed = read('deployed-vscode.sld');
const current = readFileSync('Sources/Modaliser/Scheme/lib/modaliser/apps/vscode.sld', 'utf8');
const definitions = [
  '(define current-vscode-notify-runner (make-parameter vscode-socket-send))',
  '(define (vscode-notify peer method params)\n      ((current-vscode-notify-runner) peer method params))',
  '(define (notify-part! target method)\n      (vscode-notify (alist-ref target \'peer) method\n                     (list (cons "token" (alist-ref target \'token)))))',
  '(define (focus-editor-tab! target) (notify-part! target "focus-editor"))',
];
for (const definition of definitions) {
  assert.equal(deployed.split(definition).length, 2);
  assert.equal(current.split(definition).length, 2);
}
assert(read('final-before-identity.txt').includes(hash(deployed) + '  /Applications/Modaliser.app/Contents/Resources/Modaliser_Modaliser.bundle/Scheme/lib/modaliser/apps/vscode.sld'));
for (const [arm, kind, status] of [['red', 'same-app', 1], ['red', 'app-departure', 0], ['final', 'same-app', 0], ['final', 'app-departure', 0]]) {
  const result = spawnSync(process.execPath, [resolve(here, 'verify.mjs'), resolve(here, `${arm}-${kind}.json`)], { encoding: 'utf8' });
  assert.equal(result.status, status, result.stdout + result.stderr);
  if (status === 1) assert(result.stderr.includes('native window event must arrive'));
  results.push({ arm, kind, expectedExit: status, actualExit: result.status });
}
for (const arm of ['red', 'final']) {
  assert.equal(read(`${arm}-before-identity.txt`), read(`${arm}-after-identity.txt`));
  const trial = json(`${arm}-same-app.json`);
  assert.equal(trial.before.events[0].pid, trial.after.events[0].pid);
  assert.equal(json(`${arm}-drained.json`).retained, 0);
  const build = json(`${arm}-build.json`);
  const source = arm === 'red' ? 'AppOnlyExperiment.swift' : 'FocusExperiment.swift';
  assert.equal(build.status, 0);
  assert.equal(build.experimentSHA256, hash(read(source)));
  assert.equal(build.during['Sources/Modaliser/K127HostAdmission.swift'], hash(readFileSync('docs/research/custom-native-host-evidence/HostAdmission.swift')));
}
const red = json('red-same-app.json');
assert.equal(red.after.retained, 2);
assert(!red.after.events.some(e => e.name === 'result-cancelled' && e.token === 102));
const p = json('final-lifecycle.json');
const rows = (from, to) => p[to].events.filter(e => e.seq > p[from].lastSequence);
const count = (events, name, token) => events.filter(e => e.name === name && (token === undefined || e.token === token)).length;
const one = (events, name, token) => { assert.equal(count(events, name, token), 1, `${name}/${token}`); return events.find(e => e.name === name && (token === undefined || e.token === token)); };
for (const value of Object.values(p).filter(value => Array.isArray(value.events))) {
  assert.equal(value.dropped, 0);
  assert.equal(value.error, null);
  assert.equal(value.events[0].pid, p.beforeQueued.events[0].pid);
}
const stale = rows('queued', 'staleQueuedDrained');
one(stale, 'stale-window-event');
one(stale, 'worker-enter', 301);
one(stale, 'result-returned', 301);
assert.equal(count(stale, 'window-event') + count(stale, 'app-departure') + count(stale, 'result-cancelled'), 0);
const queued = rows('queuedForLoss', 'queuedDrained');
assert(count(queued, 'window-event') >= 1);
one(queued, 'result-cancelled', 302);
assert.equal(count(queued, 'worker-enter', 302), 0);
assert.equal(p.lostBeforeWorker.retained, 1);
assert.equal(p.queuedDrained.retained, 0);
assert.equal(p.queuedStimulus.before.pid, p.queuedStimulus.after.pid);
assert.notEqual(p.queuedStimulus.before.title, p.queuedStimulus.after.title);
const solePending = rows('beforeSoleNative', 'soleNativePending');
one(solePending, 'native-enter', 501);
one(solePending, 'runner-return', 501);
assert.equal(count(solePending, 'cancel-signal', 501), 0);
const soleLost = rows('soleNativePending', 'soleNativeFocusLost');
const departure = one(soleLost, 'app-departure');
const cancellation = one(soleLost, 'cancel-signal', 501);
assert(departure.seq < cancellation.seq);
assert.equal(p.soleNativeFocusLost.retained, 1);
assert.equal(count(soleLost, 'native-return', 501) + count(soleLost, 'result-cancelled', 501), 0);
const sole = rows('beforeSoleNative', 'soleNativeDrained');
assert(one(sole, 'native-return', 501).seq < one(sole, 'result-cancelled', 501).seq);
assert.equal(p.soleNativeDrained.retained, 0);
assert.notEqual(p.soleNativeStimulus.before.pid, p.soleNativeStimulus.after.pid);
const waiting = rows('nativeAndWaiting', 'appLossWhileNative');
assert(one(waiting, 'app-departure').seq < one(waiting, 'result-cancelled', 402).seq);
assert.equal(p.appLossWhileNative.retained, 1);
assert.equal(p.disposedWhileNative.retained, 1);
assert(p.disposedWhileNative.disposed && !p.disposedWhileNative.ready);
assert.equal(count(rows('beforeNative', 'disposedWhileNative'), 'watch-stopped'), 0);
assert(count(rows('disposedWhileNative', 'eventDuringDisposedDrain'), 'window-event') >= 1);
const drained = rows('beforeNative', 'afterTeardown');
const returned = one(drained, 'native-return', 401);
const result = one(drained, 'result-disposed', 401);
const stopped = one(drained, 'watch-stopped');
assert(returned.seq < result.seq && result.seq < stopped.seq);
assert.equal(count(drained, 'worker-enter', 402) + count(drained, 'worker-enter', 403) + count(drained, 'forbidden-stale-native'), 0);
one(drained, 'refused-unavailable', 403);
assert(drained.filter(e => e.name === 'stale-scope').every(e => e.result.endsWith('FocusOutcome.refused)')));
one(rows('nativeDrained', 'afterTeardown'), 'stale-window-event');
assert.equal(p.afterTeardown.retained, 0);
// Build-time restoration plus a current inventory rejects accidental shipping edits.
const files = dir => readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
  if (['.git', '.build'].includes(entry.name)) return [];
  const path = resolve(dir, entry.name);
  return entry.isDirectory() ? files(path) : entry.isFile() ? [[relative(process.cwd(), path), hash(readFileSync(path))]] : [];
});
const inventory = Object.fromEntries([...files(resolve('Sources')), ...files(resolve('.build/checkouts')),
  ...['Package.swift', 'Package.resolved', '.build/workspace-state.json'].map(path => [path, hash(readFileSync(path))])].sort(([a], [b]) => a.localeCompare(b)));
assert.deepEqual(inventory, json('final-build.json').before);
const resultSummary = { controls: results, lifecycle: 'passed', guestInputs: 'unchanged', productionInputs: 'restored', droppedEvents: 0 };
writeFileSync(resolve(here, 'check-result.json'), JSON.stringify(resultSummary, null, 2) + '\n');
console.log(JSON.stringify(resultSummary));
