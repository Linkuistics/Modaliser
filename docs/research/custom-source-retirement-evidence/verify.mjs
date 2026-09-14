// Offline evidence checks. Executable failing subjects are separate from the
// in-memory corruptions below, which only test whether this checker rejects lies.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('.', import.meta.url);
const bytes = name => readFileSync(new URL(name, root));
const json = name => JSON.parse(bytes(name));
const hash = value => createHash('sha256').update(value).digest('hex');
const named = (rows, name) => rows.filter(e => e.name === name);
const alive = sample => named(sample.lifetime.events, 'controller-deinit').length === 0;
const counter = (host, name) => host.lifetime.counters[name] ?? 0;
function healthy(host) {
  assert.equal(host.error, null);
  assert.equal(host.dropped, 0);
  assert(host.events.every((e, i, rows) => i === 0 || e.seq > rows[i - 1].seq));
}
function source(result) {
  const s = result.samples;
  Object.values(s).forEach(healthy);
  for (const phase of ['held', 'cancelled', 'return-held']) {
    assert(s[phase].bindingRunning && s[phase].watching && !s[phase].ready);
    assert.equal(s[phase].generation, s.held.generation);
  }
  assert(s.held.lifetime.held.includes(result.stage));
  assert(s['return-held'].lifetime.held.includes('source-return'));
  const metric = result.stage === 'source-reply' ? 'source-enable' : 'source-read';
  const extra = counter(s['return-held'], metric) - counter(s.cancelled, metric);
  assert.equal(extra, result.afterCancellation);
  assert.equal(extra, result.arm === 'inherited' ? 1 : 0);
  assert(!s['return-held'].lifetime.events.some(e => e.sequence > s.held.lifetime.sequence && e.name === 'object-released'));
  assert(s.replaced.ready && s.replaced.generation > s.held.generation);
  const worker = s.replaced.events.find(e => e.seq > s.held.lastSequence && e.name === 'binding-worker-return');
  assert(worker && worker.seconds < 3, 'the observation budget must not mask cancellation');
  assert(s.replaced.lifetime.events.some(e => e.sequence > s.held.lifetime.sequence && e.name === 'object-released' && e.stage === 'source-observation'));
  assert(s['stale-callback'].ready && s['stale-callback'].watching);
  assert.equal(s['stale-callback'].generation, s.replaced.generation);
  assert(s['stale-callback'].events.some(e => e.seq > s.replaced.lastSequence && e.name === 'stale-window-event'));
  assert.equal(s['stale-callback'].events.filter(e => e.seq > s.start.lastSequence && e.name === 'admitted').length, 0);
}
function retired(sample) {
  assert(!sample.host.ready && !sample.host.bindingRunning && !sample.host.watching);
  assert.equal(sample.host.retained, 0);
  assert.equal(sample.host.feedback, null);
  assert(!alive(sample));
}
function registration(result) {
  const s = result.samples;
  Object.values(s).forEach(x => healthy(x.host));
  for (const phase of ['registration-released', 'reply-returned', 'return-held']) {
    assert(alive(s[phase]) && s[phase].host.watching && s[phase].host.bindingRunning);
  }
  assert(s['registration-released'].lifetime.held.includes('source-reply'));
  assert(s['reply-returned'].lifetime.held.includes('registration-cleanup'));
  assert(s['return-held'].lifetime.held.includes('source-return'));
  const extra = counter(s['reply-returned'].host, 'source-enable') - counter(s['registration-released'].host, 'source-enable');
  assert.equal(extra, result.enablesAfterRegistrationRelease);
  assert.equal(extra, result.mode === 'deferred' ? 1 : 0);
  assert.equal(s['registration-released'].host.disposed, result.mode === 'synchronous');
  retired(s.retired);
  assert(s['replacement-ready'].host.ready);
  assert.equal(named(s['replacement-ready'].lifetime.events, 'owner-installed').length, 2);
}
function sourceOwner(result) {
  const s = result.samples;
  Object.values(s).forEach(x => healthy(x.host));
  for (const phase of ['held', 'registration-released', 'return-held']) {
    assert(alive(s[phase]) && s[phase].host.bindingRunning && s[phase].host.watching);
    assert.equal(s[phase].host.generation, s.held.host.generation);
    assert.equal(s[phase].host.retained, 0);
  }
  assert(s.held.lifetime.held.includes('source-read'));
  assert(s['return-held'].lifetime.held.includes('source-return'));
  assert(named(s['registration-released'].lifetime.events, 'replacement-refused').length > 0);
  assert.equal(s['return-held'].lifetime.counters['source-read'], s['registration-released'].lifetime.counters['source-read']);
  assert.equal(named(s['return-held'].lifetime.events, 'object-released').length, named(s['registration-released'].lifetime.events, 'object-released').length);
  retired(s.retired);
  const observation = s.retired.lifetime.events.find(e => e.sequence > s.held.lifetime.sequence && e.name === 'object-released' && e.stage === 'source-observation');
  assert(observation.sequence < named(s.retired.lifetime.events, 'controller-deinit')[0].sequence);
  assert.equal(named(s['replacement-ready'].lifetime.events, 'owner-installed').length, 2);
  assert(s['replacement-ready'].host.ready);
  assert.equal(named(s['replacement-ready'].host.events, 'admitted').length, 0);
}
function nativeOwner(result) {
  const s = result.samples;
  Object.values(s).forEach(x => healthy(x.host));
  assert.equal(s['registration-released'].host.retained, 1);
  assert(s['registration-released'].host.watching && !s['registration-released'].host.bindingRunning);
  assert.equal(!alive(s['registration-released']), result.prematureControllerRelease);
  assert.equal(result.prematureControllerRelease, result.arm === 'inherited');
  if (result.stage === 'native-queue') assert(s['registration-released'].lifetime.held.includes('native-queue'));
  else assert(s['registration-released'].peer.commandHeld);
  if (result.arm === 'inherited') {
    assert(s['call-returned'].lifetime.events.some(e => e.name === 'returned' && e.stage === 'native-queue'));
    assert.equal(s['call-returned'].peer.image, null);
    return;
  }
  assert.equal(s['registration-released'].host.feedback, 'finishing');
  assert(alive(s['replacement-refused']) && s['replacement-refused'].host.watching);
  assert.equal(s['replacement-refused'].host.retained, 1);
  assert.equal(named(s['replacement-refused'].lifetime.events, 'owner-installed').length, 1);
  assert(named(s['replacement-refused'].lifetime.events, 'replacement-refused').length > 0);
  assert.equal(named(s['replacement-refused'].host.events, 'native-enter').length, 0);
  if (result.stage === 'parked') {
    assert(alive(s['call-returned']) && s['call-returned'].host.retained === 1);
    assert(!s['call-returned'].peer.commandHeld);
    assert(named(s['call-returned'].host.events, 'parked').length > 0);
    assert(s['controller-retired'].host.events.some(e => e.seq > s['call-returned'].host.lastSequence && e.name === 'retirement-scheduled'));
  } else {
    const events = s['controller-retired'].lifetime.events;
    assert(events.find(e => e.name === 'returned' && e.stage === 'native-queue').sequence < named(events, 'controller-deinit')[0].sequence);
  }
  retired(s['controller-retired']);
  assert.equal(named(s['controller-retired'].host.events, 'result-disposed').length, 1);
  assert(s['replacement-ready'].host.ready);
  assert.equal(named(s['replacement-ready'].lifetime.events, 'owner-installed').length, 2);
}
const imageDocuments = sample => sample.runtime.results.flatMap(x => x.entries.map(e => e.result.result?.value)).filter(x => x?.image?.width === 400 && x.image.height === 2400);
function imageTrial(result, start, before, after) {
  [start, before, after].forEach(x => healthy(x.host));
  const a = imageDocuments(before), b = imageDocuments(after);
  assert.equal(a.length, 1); assert.equal(b.length, 1);
  assert.equal(a[0].scroll.y, 0); assert(b[0].scroll.y > 0);
  assert.equal(a[0].image.zoom, '1'); assert.equal(b[0].image.zoom, '1');
  assert.equal(start.terminal, before.terminal); assert.equal(before.terminal, after.terminal);
  const input = start.terminal.trim().split('\n').map(JSON.parse);
  assert(input.map(x => x.text).join('').endsWith(result.name.toUpperCase().replaceAll('-', '_') + '\x1b[B'));
  assert(input.at(-1).time >= Date.parse(result.started));
  const key = b[0].events.find(e => e.time > a[0].time && e.type === 'keydown' && e.code === 'Space');
  assert(key?.trusted && key.focused && key.target.tag === 'BODY' && !key.defaultPreventedAfterDispatch);
  const events = before.host.events.filter(e => e.seq > start.host.lastSequence);
  for (const name of ['admitted', 'preparation-enter', 'preparation-return', 'native-enter', 'native-return', 'result-returned']) assert.equal(named(events, name).length, 1);
  assert.equal(before.host.retained, 0);
  assert(before.tabs.focused && before.tabs.groups.length === 1);
  assert.deepEqual(before.tabs.groups[0].tabs.map(x => [x.label, x.active]), [['focus.svg', true], ['alpha.txt', false]]);
  assert.equal(result.scrollAfter, b[0].scroll.y); assert(result.terminalUnchanged);
}
const controls = [];
for (const arm of ['inherited', 'candidate']) for (const stage of ['source-reply', 'source-read']) {
  const r = json(`${arm}-${stage}.json`); source(r); controls.push({ arm, stage, extra: r.afterCancellation });
}
for (const mode of ['deferred', 'synchronous']) registration(json(`registration-${mode}.json`));
sourceOwner(json('candidate-owner-source.json'));
for (const [arm, stage] of [['inherited', 'native-queue'], ['candidate', 'native-queue'], ['candidate', 'parked']]) nativeOwner(json(`${arm}-owner-${stage}.json`));
const images = [];
for (const initial of ['hidden', 'selected']) {
  const r = json(`final-${initial}.json`);
  imageTrial(r, json(`${r.start}-state.json`), json(`${r.before}-state.json`), json(`${r.after}-state.json`));
  images.push({ initial, scrollBefore: r.scrollBefore, scrollAfter: r.scrollAfter, zoom: r.zoomAfter });
}
const identities = {};
for (const arm of ['inherited-final', 'candidate-final']) {
  const before = bytes(`${arm}-before-identity.txt`).toString();
  assert.equal(before, bytes(`${arm}-after-identity.txt`).toString());
  assert(before.includes('  /tmp/k145-acquisition-mode.txt\n'));
  assert(before.includes('  /Users/admin/.config/modaliser/sys/'));
  identities[arm] = before.trim().split('\n').length;
}
const inventory = arm => new Map(bytes(`${arm}-before-identity.txt`).toString().trim().split('\n').map(row => [row.slice(66), row.slice(0, 64)]));
const inherited = inventory('inherited-final'), candidate = inventory('candidate-final');
assert.deepEqual([...inherited.keys()].sort(), [...candidate.keys()].sort());
assert.deepEqual([...inherited].filter(([path, digest]) => candidate.get(path) !== digest).map(([path]) => path), ['/Applications/Modaliser.app/Contents/MacOS/Modaliser']);
assert.deepEqual(json('subjects-before.json'), json('subjects-after.json'));
for (const [path, expected] of Object.entries(json('subjects-after.json'))) assert.equal(hash(bytes(path)), expected, path);
for (const variant of ['inherited', 'final']) {
  const build = json(`${variant}-build.json`);
  assert.equal(build.status, 0);
  for (const [path, expected] of Object.entries(build.before)) assert.equal(hash(readFileSync(path)), expected, path);
  for (const name of ['FocusExperiment', 'BindingObservation', 'SourceWire', 'SwiftCarrier', 'ImageObservation', 'ImageWire', 'ImagePreparation', 'LifetimeProbe']) {
    const local = `${variant === 'inherited' ? 'inherited/' : ''}${name}.swift`;
    assert.equal(hash(bytes(local)), build.during[`Sources/Modaliser/K153${name}.swift`], local);
  }
  for (const [name, path] of [
    ['HostAdmission', 'docs/research/custom-native-host-evidence/HostAdmission.swift'],
    ['FocusCallbackRoute', 'docs/research/custom-focus-lifetime-evidence/FocusCallbackRoute.swift'],
  ]) assert.equal(hash(readFileSync(path)), build.during[`Sources/Modaliser/K153${name}.swift`], path);
}
for (const arm of ['final', 'inherited']) {
  const binary = json(`${arm}-binary-identity.json`);
  assert.equal(binary.compiled.sha256, json(`${arm}-build.json`).binarySHA256);
  assert.equal(binary.compiled.normalizedSHA256, binary.deployed.normalizedSHA256);
  assert.equal(binary.compiled.signature.offset, binary.matchingPrefixBytes);
  const cohort = arm === 'final' ? 'candidate-final' : 'inherited-final';
  assert(bytes(`${cohort}-before-identity.txt`).toString().includes(`${binary.deployed.sha256}  /Applications/Modaliser.app/Contents/MacOS/Modaliser\n`));
}
const rejected = [];
function reject(name, body) { assert.throws(body, assert.AssertionError); rejected.push(name); }
reject('source replacement before return', () => { const r = json('candidate-source-read.json'); r.samples['return-held'].generation++; source(r); });
reject('post-cancellation enabling', () => { const r = json('candidate-source-reply.json'); r.samples['return-held'].lifetime.counters['source-enable']++; source(r); });
reject('premature owner destruction', () => { const r = json('candidate-owner-native-queue.json'); r.samples['registration-released'].lifetime.events.push({ name: 'controller-deinit' }); nativeOwner(r); });
reject('parked retirement without listing', () => { const r = json('candidate-owner-parked.json'); r.samples['controller-retired'].host.events = r.samples['controller-retired'].host.events.filter(e => e.name !== 'retirement-scheduled'); nativeOwner(r); });
reject('synthetic keyboard evidence', () => {
  const r = json('final-hidden.json'), after = json(`${r.after}-state.json`);
  for (const e of imageDocuments(after)[0].events) e.trusted = false;
  imageTrial(r, json(`${r.start}-state.json`), json(`${r.before}-state.json`), after);
});
reject('changed guest identity', () => assert.equal(bytes('candidate-final-before-identity.txt').toString(), 'changed\n' + bytes('candidate-final-after-identity.txt')));
const disposed = json('candidate-final-disposed.json');
healthy(disposed.host);
assert(disposed.host.disposed && !disposed.host.bindingRunning && !disposed.host.watching && disposed.host.retained === 0);
assert.equal(disposed.peer.image, null);
const stop = json('vm-stop.json');
assert(stop.ok && stop.stopped && stop.id === 'custom-source-retirement-k153');
const result = { status: 'passed', controls, registrationControls: 2, sourceOwnerControls: 1, nativeOwnerControls: 3, images, identities, localIdentities: Object.keys(json('subjects-after.json')).length, rejected };
writeFileSync(new URL('verification.json', root), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result));
