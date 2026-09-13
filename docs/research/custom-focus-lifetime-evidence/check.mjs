// Offline checks of retained outcomes and evidence identities; never runs a VM.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve, relative } from 'node:path';
import { verify } from './verify.mjs';
const here = resolve('docs/research/custom-focus-lifetime-evidence');
const read = name => readFileSync(resolve(here, name), 'utf8');
const json = name => JSON.parse(read(name));
const hash = value => createHash('sha256').update(value).digest('hex');
const diskHash = path => hash(readFileSync(path));
const fullCurrent = process.argv.includes('--current');
const count = (events, name, token) => events.filter(e => e.name === name && (token === undefined || e.token === token)).length;
const one = (events, name, token) => {
  assert.equal(count(events, name, token), 1, `${name}/${token}`);
  return events.find(e => e.name === name && (token === undefined || e.token === token));
};

const route = json('route-results.json');
assert.deepEqual(route.before, route.after);
for (const [name, digest] of Object.entries(route.before)) assert.equal(hash(read(name)), digest, name);
assert.deepEqual(route.records.map(r => [r.name, r.status]), [['red', 1], ['final', 0], ['stale-cookie', 1], ['retained-capture', 1]]);
assert(route.records[1].checks && Object.values(route.records[1].checks).every(value => value === true));
assert.equal(route.records[1].sourceSHA256, hash(read('FocusCallbackRoute.swift')));
assert.equal(route.records[0].checks['current cookie delivers'], false);
assert.equal(route.records[2].checks['old raw cookie cannot address successor'], false);
assert.equal(route.records[3].checks['retirement releases old callback context'], false);
for (const record of route.records.slice(1)) assert.equal(record.checks['current cookie delivers'], true);
const reentry = json('final-reentry.json');
assert.deepEqual(reentry.before, reentry.after);
for (const [name, digest] of Object.entries(reentry.before)) assert.equal(hash(read(name)), digest, name);
assert.deepEqual(reentry.results.map(r => [r.optimization, r.status, r.signal]), [['-Onone', 0, null], ['-O', 0, null]]);
const regression = json('retirement-regression.json');
assert.deepEqual(regression.before, regression.after);
for (const [name, digest] of Object.entries(regression.before)) assert.equal(hash(read(name)), digest, name);
assert.deepEqual(regression.results.map(r => [r.variant, r.optimization, r.status, r.signal]), [
  ['final', '-Onone', 0, null], ['final', '-O', 0, null],
  ['no-keepalive', '-Onone', null, 'SIGABRT'], ['no-keepalive', '-O', 0, null],
]);
assert.match(regression.results[2].stderr, /Simultaneous accesses[\s\S]*modification requires exclusive access/);
assert.equal(regression.results[0].sourceSHA256, hash(read('FocusCallbackRoute.swift')));
const archivedRed = json('red-reentry.json');
assert.deepEqual(archivedRed.before, archivedRed.after);
assert.equal(archivedRed.before['FocusCallbackRoute.swift'], regression.results[2].sourceSHA256);
assert.equal(archivedRed.results[0].signal, 'SIGABRT');

const replacement = json('replacement.json');
assert(replacement.before.events.some(e => e.name === 'boot' && e.trusted));
assert(!replacement.before.ready && replacement.before.retained === 0);
const failed = replacement.failed.events.filter(e => e.seq > replacement.before.lastSequence);
const refusal = one(failed, 'watch-refused');
assert.equal(refusal.reason, 'injected-after-route');
assert(!replacement.failed.ready);
one(replacement.refused.events, 'refused-unavailable', 90);
assert.equal(count(replacement.refused.events, 'worker-enter', 90), 0);
const staleFailure = replacement.staleFailure.events.filter(e => e.seq > replacement.failed.lastSequence);
assert.equal(one(staleFailure, 'stale-window-event').cookie, refusal.cookie);
assert(replacement.installed.ready && replacement.installed.focus.read === 0);
assert.equal(replacement.installed.focus.pid, replacement.focus.pid);
const replaced = replacement.replaced.events.filter(e => e.seq > replacement.installed.lastSequence);
assert.equal(count(replaced, 'watch-ready'), 32);
assert.equal(count(replaced, 'watch-stopped'), 32);
assert.equal(count(replaced, 'watch-refused'), 0);
const finalGeneration = replaced.filter(e => e.name === 'watch-ready').at(-1).generation;
assert(replacement.replaced.ready && replacement.replaced.retained === 0);

const same = json('final-same-app.json');
const departure = json('final-app-departure.json');
verify(same);
verify(departure);
assert.equal(same.before.lastSequence, replacement.replaced.lastSequence);
assert(same.after.events.some(e => e.seq > same.before.lastSequence && e.name === 'window-event' && e.generation === finalGeneration));
const missingWindow = structuredClone(same);
missingWindow.after.events = missingWindow.after.events.filter(e => e.name !== 'window-event');
assert.throws(() => verify(missingWindow), /native window event must arrive/);
verify(departure); // independent native departure remains accepted
const firstDrained = json('final-drained.json');
assert.equal(firstDrained.retained, 0);
one(firstDrained.events, 'result-cancelled', 101);
one(firstDrained.events, 'runner-return', 101);

const p = json('final-lifecycle.json');
const rows = (from, to) => p[to].events.filter(e => e.seq > p[from].lastSequence);
const pid = replacement.before.events[0].pid;
const snapshots = [same.before, same.pending, same.after, departure.after, firstDrained,
  ...Object.values(replacement).filter(v => Array.isArray(v.events)),
  ...Object.values(p).filter(v => Array.isArray(v.events))];
for (const value of snapshots) {
  assert.equal(value.dropped, 0);
  assert.equal(value.error, null);
  assert.equal(value.events[0].pid, pid);
  assert.equal(value.events.length, value.lastSequence);
  assert(value.events.every((event, index) => event.seq === index + 1));
  if (value.command) one(value.events.filter(e => e.id === value.command), 'command-return');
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
assert(one(soleLost, 'app-departure').seq < one(soleLost, 'cancel-signal', 501).seq);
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

assert.equal(read('final-before-identity.txt'), read('final-after-identity.txt'));
const guestRows = read('final-before-identity.txt').trim().split('\n');
const guest = Object.fromEntries(guestRows.map(row => [row.slice(66), row.slice(0, 64)]));
assert.equal(Object.keys(guest).length, 3109);
const assembly = json('assembly.json');
const resources = {};
for (const [source, item] of Object.entries(assembly.inputs)) {
  const paths = item.destination === 'Info.plist'
    ? ['/Applications/Modaliser.app/Contents/Info.plist']
    : item.destination.startsWith('companion/')
      ? ['/Applications/Modaliser.app/Contents/Resources/ModaliserCompanion/', '/tmp/k129-extensions/antony.modaliser-companion-dev/'].map(prefix => prefix + item.destination.slice(10))
      : ['/Applications/Modaliser.app/Contents/Resources/' + item.destination];
  for (const path of paths) { assert.equal(guest[path], item.sha256, `${source} -> ${path}`); resources[path] = item.sha256; }
}
const resourcePrefixes = ['/Applications/Modaliser.app/Contents/Resources/Modaliser_Modaliser.bundle/Scheme/',
  '/Applications/Modaliser.app/Contents/Resources/LispKitLibraries/',
  '/Applications/Modaliser.app/Contents/Resources/ModaliserCompanion/',
  '/tmp/k129-extensions/antony.modaliser-companion-dev/'];
for (const path of Object.keys(guest).filter(path => resourcePrefixes.some(prefix => path.startsWith(prefix)))) {
  assert.equal(resources[path], guest[path], `unexpected resource: ${path}`);
}
assert.equal(guest['/Users/admin/.config/modaliser/config.scm'], hash(read('config.scm')));
const binary = json('binary-identity.json');
const build = json('final-build.json');
assert.equal(binary.compiled.sha256, build.binarySHA256);
assert.equal(binary.deployed.sha256, guest['/Applications/Modaliser.app/Contents/MacOS/Modaliser']);
assert.equal(binary.compiled.normalizedSHA256, binary.deployed.normalizedSHA256);
assert.equal(binary.matchingPrefixBytes, binary.compiled.signature.offset);
assert.equal(build.status, 0);
assert.equal(build.routeSHA256, hash(read('FocusCallbackRoute.swift')));
assert.equal(build.experimentSHA256, hash(read('FocusExperiment.swift')));
assert.equal(build.during['Sources/Modaliser/K129FocusCallbackRoute.swift'], build.routeSHA256);
assert.equal(build.during['Sources/Modaliser/K129FocusExperiment.swift'], build.experimentSHA256);
assert.equal(build.during['Sources/Modaliser/K129HostAdmission.swift'], diskHash('docs/research/custom-native-host-evidence/HostAdmission.swift'));
const local = json('local-before.json');
assert.deepEqual(local, json('local-after.json'));
for (const [path, digest] of Object.entries(build.before)) assert.equal(local[path], digest, path);
for (const [path, item] of Object.entries(assembly.inputs)) assert.equal(local[path], item.sha256, path);
assert.equal(local[build.binary], build.binarySHA256);
assert.equal(guest['/tmp/k129-probe'], local['/tmp/k129-probe']);
let currentInputsChecked = 0;
for (const [path, digest] of Object.entries(local)) {
  if (fullCurrent || !/^(\.build\/|\/tmp\/|vscode-extension\/out\/)/.test(path)) {
    assert.equal(diskHash(path), digest, `changed input: ${path}`);
    currentInputsChecked++;
  }
}
if (fullCurrent) {
  const files = dir => readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    if (['.git', '.build'].includes(entry.name)) return [];
    const path = resolve(dir, entry.name);
    return entry.isDirectory() ? files(path) : entry.isFile() ? [[relative(process.cwd(), path), diskHash(path)]] : [];
  });
  const inventory = Object.fromEntries([...files(resolve('Sources')), ...files(resolve('.build/checkouts')),
    ...['Package.swift', 'Package.resolved', '.build/workspace-state.json'].map(path => [path, diskHash(path)])]);
  assert.deepEqual(inventory, build.before, 'source membership and bytes must be restored');
}
const cohort = json('cohort-results.json');
assert(cohort.unchanged);
assert.equal(cohort.subjects, Object.keys(local).length);
assert.equal(cohort.records.length, 5);
assert(cohort.records.every(record => record.status === 0 && record.signal === null));
const stop = json('vm-stop.json');
assert(stop.ok && stop.stopped && stop.id === 'custom-focus-lifetime-k128');
if (existsSync(resolve(here, 'manifest.json'))) {
  const manifest = json('manifest.json');
  for (const [name, digest] of Object.entries(manifest.files)) assert.equal(diskHash(resolve(here, name)), digest, `manifest: ${name}`);
}
console.log(JSON.stringify({ callbackControls: 'passed, including rejected stale/retained-capture mutations',
  reentry: 'final passes both modes; no-keepalive debug abort reproduced',
  nativeReplacements: 32, nativeLifecycle: 'passed', missingWindowMutation: 'rejected; departure remains accepted',
  localInputs: cohort.subjects, currentInputsChecked, guestInputs: guestRows.length, currentResourceInputs: Object.keys(assembly.inputs).length,
  sourceRestoration: fullCurrent ? 'verified' : 'retained inventories; use --current to verify local build/dependency files',
  droppedEvents: 0, cloneStopped: stop.id }));
