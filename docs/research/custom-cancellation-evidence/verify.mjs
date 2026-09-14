// Offline assertions over raw runtime evidence, with rejecting checker controls.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('.', import.meta.url);
const bytes = name => readFileSync(new URL(name, root));
const json = name => JSON.parse(bytes(name));
const hash = value => createHash('sha256').update(value).digest('hex');
const named = (rows, name) => rows.filter(e => e.name === name);
function healthy(host) {
  assert.equal(host.error, null); assert.equal(host.dropped, 0);
  assert(host.events.every((e, i, a) => !i || e.seq > a[i - 1].seq));
}
function matrix(r) {
  assert(r.passed);
  const s = r.samples;
  Object.values(s).forEach(x => healthy(x.host));
  const host = x => x.host.events.filter(e => e.seq > s.start.host.lastSequence);
  const peer = x => x.peer.events.filter(e => e.sequence > s.start.peer.sequence);
  const field = { 'command-held': 'commandHeld', 'layout-held': 'layoutHeld', 'layout-validate-held': 'layoutHeld', 'hook-held': 'hookHeld', 'activation-held': 'activationHeld' }[r.stage];
  const held = x => field ? x.peer[field] : x.host.lifetime.held.includes(r.stage);
  const waiting = r.cause === 'supersede';
  const entered = ['focus-return', 'hook-held', 'activation-held'].includes(r.stage) ? 1 : 0;
  for (const x of [s.pending, s['still-held']]) {
    assert(held(x)); assert.equal(x.host.retained, waiting ? 2 : 1); assert(x.host.watching);
    assert.equal(named(peer(x), 'activation-enter').length, 1);
    assert.equal(named(host(x), 'result-cancelled').length, waiting ? 2 : 0);
    assert.equal(named(host(x), 'result-returned').length, 0);
    assert.equal(named(host(x), 'native-enter').length, entered);
    assert(named(host(x), 'transport-stopped').length === 1);
  }
  assert.equal(s.finished.host.retained, 0);
  assert.equal(named(peer(s.finished), 'activation-enter').length, waiting ? 2 : 1);
  assert.equal(named(peer(s.finished), 'activation-return').length, waiting ? 2 : 1);
  assert.equal(named(host(s.finished), 'native-enter').length, entered);
  assert.equal(named(host(s.finished), 'native-return').length, entered);
  assert(!s.disposed.host.retained && !s.disposed.host.bindingRunning && !s.disposed.host.watching);
  if (r.stage === 'image-read') {
    assert.equal(s.pending.host.lifetime.counters['image-read'], s.finished.host.lifetime.counters['image-read']);
    const events = s.pending.host.lifetime.events.filter(e => e.sequence > s.start.host.lifetime.sequence);
    assert(!events.some(e => e.name === 'object-released' && e.stage === 'image-observation'));
    assert(s.finished.host.lifetime.events.some(e => e.name === 'object-released' && e.stage === 'image-observation'));
  }
  if (r.stage === 'layout-validate-held') {
    assert.equal(named(peer(s.pending), 'image-prepared').length, 1);
    assert.equal(named(peer(s.pending), 'layout-workbench-return').length, 2);
    assert.equal(named(peer(s.pending), 'layout-return').length, 1);
  }
  if (waiting) {
    assert.deepEqual(named(host(s.finished), 'admitted').map(e => e.token), [r.tokens.image, r.tokens.text, r.tokens.image, r.tokens.text]);
    assert.equal(named(host(s.finished), 'result-cancelled').length, 3);
    assert(r.finalParts.result.editors.find(e => e.label === 'alpha.txt').active);
  }
  let departure;
  if (['application', 'window'].includes(r.cause)) {
    const events = host(s.pending);
    const e = name => events.find(e => e.name === name);
    const native = e(r.cause === 'application' ? 'app-departure' : 'window-event');
    assert(native && e('departure-action') && e('cancel-signal') && e('transport-stopped'));
    assert(e('departure-action').seq < native.seq && native.seq < e('cancel-signal').seq);
    assert(e('cancel-signal').seq < e('transport-stopped').seq);
    const ms = (e('cancel-signal').time - e('connect').time) * 1000;
    assert(ms < 1000);
    assert(s.pending.peer.sourceDeparture.events.slice(s.start.peer.sourceDeparture.events.length).some(e => e.name === 'source-departure-held'));
    assert(held(s.regained) && s.regained.host.retained === 1 && !s.regained.host.ready && r.regainedParts.result.focused);
    departure = { cause: r.cause, connectToCancellationMs: ms };
  }
  return { name: r.name, stage: r.stage, cause: r.cause, activations: waiting ? 2 : 1, nativeCalls: entered, ...(departure ? { departure } : {}) };
}
function lost(r) {
  assert(r.passed); const s = r.samples;
  Object.values(s).forEach(x => healthy(x.host));
  const h = s.finished.host.events.filter(e => e.seq > s.start.host.lastSequence);
  const p = s.finished.peer.events.filter(e => e.sequence > s.start.peer.sequence);
  const expected = r.op === 'opened' ? 0 : 1;
  assert.equal(s.finished.host.retained, 0);
  for (const name of ['activation-enter', 'activation-return']) assert.equal(named(p, name).length, expected);
  for (const name of ['native-enter', 'native-return']) assert.equal(named(h, name).length, expected);
  const transport = s.finished.peer.transportEvents.slice(s.start.peer.transportEvents.length);
  assert.equal(transport.filter(e => e.op === r.op && e.dropped).length, r.op === 'returned' ? 2 : 1);
  if (r.op === 'returned') assert(s.stopped.host.retained === 1 && s.stopped.host.watching && named(h, 'retirement-scheduled').length === 1);
  if (r.op === 'released') assert(transport.some(e => e.op === 'absent'));
  assert(!s.disposed.host.retained && !s.disposed.host.watching && !s.disposed.host.bindingRunning);
  return { op: r.op, activations: expected };
}
const imageDocs = sample => sample.runtime.results.flatMap(x => x.entries.map(e => e.result.result?.value)).filter(x => x?.image?.width === 400 && x.image.height === 2400);
function imageTrial(r, start, before, after) {
  [start, before, after].forEach(x => healthy(x.host));
  const a = imageDocs(before), b = imageDocs(after);
  assert.equal(a.length, 1); assert.equal(b.length, 1);
  assert.equal(a[0].scroll.y, 0); assert(b[0].scroll.y > 0);
  assert.equal(a[0].image.zoom, '1'); assert.equal(b[0].image.zoom, '1');
  assert.equal(start.terminal, before.terminal); assert.equal(before.terminal, after.terminal);
  const input = start.terminal.trim().split('\n').map(JSON.parse);
  assert(input.map(x => x.text).join('').endsWith(r.name.toUpperCase().replaceAll('-', '_') + '\x1b[B'));
  assert(input.at(-1).time >= Date.parse(r.started));
  const key = b[0].events.find(e => e.time > a[0].time && e.type === 'keydown' && e.code === 'Space');
  assert(key?.trusted && key.focused && key.target.tag === 'BODY' && !key.defaultPreventedAfterDispatch);
  const events = before.host.events.filter(e => e.seq > start.host.lastSequence);
  for (const name of ['admitted', 'preparation-enter', 'preparation-return', 'native-enter', 'native-return', 'result-returned']) assert.equal(named(events, name).length, 1);
  assert.equal(before.host.retained, 0);
  assert(before.tabs.focused && before.tabs.groups.length === 1);
  assert.deepEqual(before.tabs.groups[0].tabs.map(x => [x.label, x.active]), [['focus.svg', true], ['alpha.txt', false]]);
  assert.equal(r.scrollAfter, b[0].scroll.y); assert(r.terminalUnchanged);
  return { initial: r.initial, scrollBefore: r.scrollBefore, scrollAfter: r.scrollAfter, zoom: r.zoomAfter };
}
const names = ['companion-layout', 'companion-validation', 'navigation-disconnect', 'preparation-read-cancel', 'queued-native-disconnect', 'prepared-target-cancel', 'entered-native-disconnect', 'hook-return-disconnect', 'activation-return-disconnect', 'queued-supersession', 'stale-peer-return', 'native-application-departure', 'native-window-departure'];
const matrixResults = names.map(name => matrix(json(name + '.json')));
const lostResults = ['opened', 'returned', 'released'].map(op => lost(json('lost-' + op + '.json')));
const detached = json('detached-layout-counterexample.json').samples;
assert(detached['premature-retirement'].peer.layoutHeld && detached['premature-retirement'].host.retained === 0 && detached['still-held'].peer.layoutHeld);
const open = json('late-layout-open.json');
assert(open.passed && open.samples.retired.peer.layoutHeld && open.samples.retired.host.retained === 0);
const sealed = json('late-layout-sealed.json');
assert(sealed.passed && !sealed.samples.retired.peer.layoutHeld && sealed.samples.retired.host.retained === 0);
assert.deepEqual(sealed.trigger.late.reply, { op: 'refused' });
const stale = json('stale-callback.json');
assert(stale.passed);
const se = stale.samples.finished.host.events.filter(e => e.seq > stale.samples['successor-source'].host.lastSequence);
assert(named(se, 'stale-window-event')[0].cookie > 0);
assert(!named(se, 'cancel-signal').length && named(se, 'result-returned').length === 1 && named(se, 'native-return').length === 1);
const images = ['hidden', 'selected'].map(initial => {
  const r = json('final-' + initial + '.json');
  return imageTrial(r, json(r.start + '-state.json'), json(r.before + '-state.json'), json(r.after + '-state.json'));
});
const cohort = json('cohort.json');
assert(cohort.passed && cohort.steps.every(s => s.status === 0));
assert.deepEqual(cohort.before, cohort.after);
for (const [path, expected] of Object.entries(cohort.after)) assert.equal(hash(bytes(path)), expected, path);
const identities = {};
for (const label of ['detached-layout', 'joined-layout', 'late-layout-open', 'sealed', 'candidate-final']) {
  const before = bytes(label + '-before-identity.txt').toString();
  assert.equal(before, bytes(label + '-after-identity.txt').toString(), label);
  assert(before.includes('  /Users/admin/.config/modaliser/sys/'));
  identities[label] = before.trim().split('\n').length;
}
const build = json('final-build.json'); assert.equal(build.status, 0);
for (const [path, expected] of Object.entries(build.before)) assert.equal(hash(readFileSync(path)), expected, path);
for (const name of ['FocusExperiment', 'BindingObservation', 'SourceWire', 'SwiftCarrier', 'ImageObservation', 'ImageWire', 'ImagePreparation', 'LifetimeProbe']) assert.equal(hash(bytes(name + '.swift')), build.during['Sources/Modaliser/K154' + name + '.swift']);
for (const [name, path] of [['HostAdmission', 'docs/research/custom-native-host-evidence/HostAdmission.swift'], ['FocusCallbackRoute', 'docs/research/custom-focus-lifetime-evidence/FocusCallbackRoute.swift']]) assert.equal(hash(readFileSync(path)), build.during['Sources/Modaliser/K154' + name + '.swift']);
const companion = json('final-causal-companion-build.json');
assert.equal(hash(bytes('peer.ts')), companion.inputs['automaticCarrier.ts']);
assert.equal(hash(bytes('source-binding.ts')), companion.inputs['sourceBinding.ts']);
const inventory = new Map(bytes('candidate-final-before-identity.txt').toString().trim().split('\n').map(row => [row.slice(66), row.slice(0, 64)]));
for (const [name, expected] of Object.entries(companion.output)) for (const prefix of ['/tmp/k141-extensions/antony.modaliser-companion-dev', '/Applications/Modaliser.app/Contents/Resources/ModaliserCompanion']) assert.equal(inventory.get(prefix + '/out/src/' + name), expected);
const binary = json('final-binary-identity.json');
assert.equal(binary.compiled.sha256, build.binarySHA256);
assert.equal(binary.compiled.normalizedSHA256, binary.deployed.normalizedSHA256);
assert.equal(inventory.get('/Applications/Modaliser.app/Contents/MacOS/Modaliser'), binary.deployed.sha256);
for (const [path, expected] of Object.entries(json('predecessor-sha256.json'))) assert.equal(hash(readFileSync(path)), expected, path);
assert(!cohort.disposed.host.retained && !cohort.disposed.host.watching && !cohort.disposed.host.bindingRunning && cohort.disposed.peer.image === null);
const stop = json('vm-stop.json'); assert(stop.ok && stop.stopped && stop.id === 'custom-cancellation-k154');
const rejected = [];
function reject(name, body) { assert.throws(body, assert.AssertionError); rejected.push(name); }
reject('early active retirement', () => { const r = json('companion-layout.json'); r.samples.pending.host.retained = 0; matrix(r); });
reject('early watcher teardown', () => { const r = json('preparation-read-cancel.json'); r.samples.pending.host.watching = false; matrix(r); });
reject('post-cancellation native entry', () => { const r = json('queued-native-disconnect.json'); r.samples.pending.host.events.push({ name: 'native-enter', seq: 9999 }); matrix(r); });
reject('transport-first departure', () => { const r = json('native-application-departure.json'); r.samples.pending.host.events.find(e => e.name === 'app-departure').name = 'missing-native'; matrix(r); });
reject('replayed effect', () => { const r = json('lost-released.json'); r.samples.finished.peer.events.push({ name: 'activation-enter', sequence: 9999 }); lost(r); });
reject('untrusted key', () => { const r = json('final-hidden.json'), after = json(r.after + '-state.json'); imageDocs(after)[0].events.forEach(e => { e.trusted = false; }); imageTrial(r, json(r.start + '-state.json'), json(r.before + '-state.json'), after); });
reject('changed identity', () => assert.equal(bytes('candidate-final-before-identity.txt').toString(), 'changed\n' + bytes('candidate-final-after-identity.txt')));
const result = { status: 'passed', matrix: matrixResults, lostReplies: lostResults, executableCounterexamples: 2, lateRequestRefused: true, staleCallbackRejected: true, images, identities, measurementInputs: Object.keys(cohort.after).length, rejected };
writeFileSync(new URL('verification.json', root), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result));
