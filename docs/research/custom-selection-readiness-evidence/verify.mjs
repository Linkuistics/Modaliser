// Offline evidence checks. GUI pixels are separately inspected in the report.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const root = new URL('.', import.meta.url);
const raw = name => readFileSync(new URL(name, root), 'utf8');
const json = name => JSON.parse(raw(name));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const text = value => value.trim().split('\n').map(JSON.parse).map(x => x.text).join('');
const one = (events, name) => {
  const found = events.filter(e => e.name === name);
  assert.equal(found.length, 1, name + ' occurs exactly once');
  return found[0];
};
function freshTerminal(value, marker, started) {
  const rows = value.trim().split('\n').map(JSON.parse);
  for (const row of rows) assert.equal(row.hex, Buffer.from(row.text).toString('hex'));
  assert(text(value).endsWith(marker + '\x1b[B'));
  assert(rows.at(-1).time >= Date.parse(started));
}
function inputs(record) {
  for (const [path, expected] of Object.entries(record.inputs)) {
    const actual = hash(readFileSync(new URL(path, root)));
    if (actual !== expected) {
      // This offline reader was revised to distinguish the faster departure
      // control. Its earlier, unused-at-runtime bytes remain available.
      assert.equal(path, 'verify.mjs');
      assert.equal(hash(readFileSync(new URL('pre-cancel/verify.mjs', root))), expected);
    }
  }
  assert.equal(record.inputs['FocusExperiment.swift'], json('final-build.json').experimentSHA256);
}
function eventsOf(record) {
  assert.equal(record.final.dropped, 0);
  assert.equal(record.final.error, null);
  const events = record.final.events.filter(e => e.seq > record.start.lastSequence);
  assert.deepEqual(record.events, events);
  assert(!record.start.ready && !record.start.bindingRunning && record.start.retained === 0 && !record.start.disposed);
  assert(!events.some(e => ['admitted', 'connect', 'preparation-enter', 'native-enter', 'image-observed'].includes(e.name)));
  assert.equal(record.final.retained, 0);
  one(events, 'automatic-bind');
  one(events, 'watch-installed');
  return events;
}
function early(record, checkInputs = true) {
  if (checkInputs) inputs(record);
  const events = eventsOf(record);
  const peer = record.saved.result.peer;
  const watched = one(events, 'watch-installed');
  const refused = one(events, 'refused-unavailable');
  assert.equal(one(events, 'automatic-bind').peer, peer);
  assert.equal(refused.peer, peer);
  assert.equal(refused.token, record.saved.result.editors.find(x => x.label === 'focus.svg').token);
  assert.equal(refused.preparing, true);
  assert(record.admission.bindingRunning && !record.admission.ready);
  assert.equal(record.admission.boundPeer, peer);
  assert.equal(record.admission.focus.pid, watched.pid);
  assert.equal(record.refused.feedback, 'preparing');
  const preparing = events.find(e => e.name === 'feedback-shown' && e.state === 'preparing');
  assert(preparing && preparing.renderer === 'native-text' && preparing.seq > refused.seq);
  freshTerminal(record.terminal, record.marker, record.started);
  if (record.terminalAfterRefusal !== undefined) {
    assert(record.terminalAfterRefusal.startsWith(record.terminal));
    assert.equal(text(record.terminalAfterRefusal), text(record.terminal) + record.marker + '_REFUSED\x1b[B');
    assert.equal(record.terminalBeforeFinalMarker, record.terminalAfterRefusal);
  } else {
    assert.notEqual(record.mode, 'ready');
    assert.equal(record.terminalAfter, record.terminal);
  }
  assert.deepEqual(record.afterRefusal.groups, record.tabsBefore.groups);
  assert.deepEqual(record.savedAfter.result.editors, record.saved.result.editors);
  if (record.mode === 'ready') {
    assert(record.final.ready && record.final.bindingRunning && record.final.originWanted);
    assert.equal(record.final.boundPeer, peer);
    assert.equal(record.final.feedback, 'ready');
    assert.equal(text(record.terminalAfter), text(record.terminalAfterRefusal) + record.marker + '_READY\x1b[B');
    const observed = one(events, 'binding-observed');
    const ready = one(events, 'binding-ready');
    assert.equal(observed.peer, peer);
    assert.equal(ready.peer, peer);
    assert.equal(ready.pid, watched.pid);
    assert.equal(ready.generation, watched.generation);
    assert(observed.seq > refused.seq && ready.seq > observed.seq);
    assert(observed.reads <= 12000 && observed.seconds < 3 && observed.pollInterval === 0.02);
    assert(events.some(e => e.name === 'feedback-shown' && e.state === 'ready' && e.renderer === 'native-text' && e.seq > ready.seq));
    assert(!events.some(e => e.seq > watched.seq && ['binding-worker-return', 'source-invalidated'].includes(e.name)));
  } else {
    assert(!record.final.ready && !record.final.bindingRunning && !record.final.originWanted);
    assert.equal(record.final.feedback, null);
    assert.equal(record.terminalAfter, record.terminalAfterRefusal ?? record.terminal);
    const departure = one(events, record.mode === 'window' ? 'window-event' : 'app-departure');
    const returned = one(events, 'binding-worker-return');
    const stopped = one(events, 'watch-stopped');
    assert(departure.seq > preparing.seq && departure.seq < returned.seq && returned.seq < stopped.seq);
    assert(departure.time - watched.time < 3, 'departure observed before acquisition time bound');
    assert(!events.some(e => e.name === 'binding-ready'));
    assert(events.some(e => e.name === 'feedback-cleared'));
  }
}
function late(record, checkInputs = true) {
  if (checkInputs) inputs(record);
  const events = eventsOf(record);
  freshTerminal(record.terminal, record.name.toUpperCase().replaceAll('-', '_'), record.started);
  assert.equal(record.terminalAfterRefusal, record.terminal);
  assert(!record.drained.ready && !record.drained.bindingRunning && record.drained.originWanted);
  const returned = one(events, 'binding-worker-return');
  const refused = one(events, 'refused-unavailable');
  assert(returned.seq < refused.seq && !refused.preparing);
  assert.equal(refused.peer, record.acquiring.boundPeer);
  assert.equal(record.refused.feedback, 'unavailable');
  assert(events.some(e => e.name === 'feedback-shown' && e.state === 'unavailable' && e.renderer === 'native-text'));
  assert.equal(record.final.feedback, null);
  assert(!record.final.originWanted && !record.final.bindingRunning);
  assert(one(events, 'watch-stopped').seq > refused.seq);
  if (record.mode === 'dispose') assert(record.final.disposed);
  else assert(one(events, 'app-departure').seq > refused.seq);
}
const imageDocs = state => state.runtime.results.flatMap(r => r.entries.map(e => e.result.result?.value))
  .filter(x => x?.image?.width === 400 && x.image.height === 2400);
function imageTrial(result, start, before, after) {
  const marker = result.name.toUpperCase().replaceAll('-', '_');
  freshTerminal(start.terminal, marker, result.started);
  assert.equal(start.terminal, before.terminal);
  assert.equal(before.terminal, after.terminal);
  assert(before.tabs.focused && before.tabs.groups.length === 1 && before.tabs.groups[0].active);
  assert.deepEqual(before.tabs.groups[0].tabs.map(x => [x.label, x.active]), [['focus.svg', true], ['alpha.txt', false]]);
  assert.equal(imageDocs(before).length, 1);
  assert.equal(imageDocs(after).length, 1);
  const first = imageDocs(before)[0], last = imageDocs(after)[0];
  assert.equal(first.url, last.url);
  assert.equal(first.scroll.y, 0);
  assert(last.scroll.y > 0);
  assert.equal(first.image.zoom, '1');
  assert.equal(last.image.zoom, '1');
  for (const type of ['keydown', 'keyup']) assert(last.events.some(e => e.type === type && e.code === 'Space' && e.trusted && e.focused && e.time > first.time && e.time <= last.time && !e.defaultPreventedAfterDispatch));
  assert.equal(result.scrollAfter, last.scroll.y);
  assert.equal(result.scrollBefore, first.scroll.y);
  assert.equal(result.terminalUnchanged, true);
  const events = before.host.events.filter(e => e.seq > start.host.lastSequence);
  assert.deepEqual(result.hostEvents, events);
  const admitted = one(events, 'admitted');
  assert.equal(admitted.peer, start.parts.result.peer);
  assert.equal(admitted.token, start.parts.result.editors.find(x => x.label === 'focus.svg').token);
  const ordered = ['admitted', 'connect', 'preparation-enter', 'preparation-return', 'native-enter', 'native-return', 'native-returned', 'peer-retired', 'result-returned'].map(name => one(events, name));
  for (let n = 1; n < ordered.length; n++) assert(ordered[n].seq > ordered[n - 1].seq);
  assert(ordered.every(e => e.token === admitted.token));
  assert.equal(before.host.retained, 0);
  assert(events.some(e => e.name === 'feedback-cleared'));
  assert.equal(before.host.feedback, null);
  assert.equal(one(result.peerEvents, 'activation-enter').value, admitted.token);
  assert.equal(one(result.peerEvents, 'activation-return').value, admitted.token);
}

const earlyNames = ['native-early-a', 'native-early-b', 'native-early-depart-fast', 'native-early-window'];
const earlyRecords = earlyNames.map(name => json(name + '.json'));
earlyRecords.forEach(record => early(record));
for (const name of ['native-late', 'native-dispose']) late(json(name + '.json'));
const images = ['native-retry-a', 'native-retry-b'].map(name => [json(name + '.json'), ...['start', 'before', 'after'].map(phase => json(name + '-' + phase + '-state.json'))]);
images.forEach(args => imageTrial(...args));
const nativePIDs = new Set(earlyRecords.map(x => one(x.events, 'watch-installed').pid));
assert.equal(nativePIDs.size, earlyRecords.length, 'each control uses a fresh Code process');
for (const name of ['native-cold-a', 'native-cold-b', 'native-cold-depart-fast', 'native-cold-window', 'native-cold-late', 'native-cold-dispose']) {
  const restart = json(name + '-restart.json');
  assert(restart.absent && restart.newProcesses && restart.newProcesses !== restart.previousProcesses);
  assert(!restart.after.ready && !restart.after.bindingRunning && restart.after.retained === 0);
}

const baseline = json('baseline-early.json');
assert(baseline.events.some(e => e.name === 'refused-unavailable'));
assert(baseline.events.some(e => e.name === 'binding-worker-return'));
assert(!baseline.final.ready && !baseline.events.some(e => e.name === 'admitted'));
const stranded = json('review-late-red.json');
assert.equal(stranded.final.feedback, 'unavailable');
assert(one(stranded.events, 'watch-stopped').seq < one(stranded.events, 'refused-unavailable').seq);
for (const name of ['baseline', 'candidate', 'final', 'native']) {
  assert.equal(raw(name + '-before-identity.txt'), raw(name + '-after-identity.txt'));
  assert.equal(raw(name + '-before-identity.txt').trim().split('\n').length, 3218);
  assert(raw(name + '-before-identity.txt').includes('/Users/admin/.config/modaliser/sys/'));
}
const build = json('final-build.json');
assert.equal(build.status, 0);
assert.equal(build.experimentSHA256, hash(readFileSync(new URL('FocusExperiment.swift', root))));
for (const [path, expected] of Object.entries(build.before)) assert.equal(hash(readFileSync(path)), expected, 'restored build input: ' + path);
for (const name of ['HostAdmission', 'FocusExperiment', 'FocusCallbackRoute', 'BindingObservation', 'SourceWire', 'SwiftCarrier', 'ImageObservation', 'ImageWire', 'ImagePreparation']) assert(!existsSync('Sources/Modaliser/K147' + name + '.swift'));
const predecessor = json('predecessor-sha256.json');
for (const [path, expected] of Object.entries(predecessor)) assert.equal(hash(readFileSync(path)), expected, 'predecessor: ' + path);
const binary = json('final-binary-identity.json');
assert.equal(binary.compiled.sha256, build.binarySHA256);
assert.equal(binary.compiled.normalizedSHA256, binary.deployed.normalizedSHA256);
assert(raw('native-before-identity.txt').includes(binary.deployed.sha256 + '  /Applications/Modaliser.app/Contents/MacOS/Modaliser\n'));
const disposed = json('native-dispose.json').final;
assert(disposed.disposed && disposed.retained === 0 && !disposed.bindingRunning && !disposed.originWanted && disposed.feedback === null);

// Deliberately wrong evidence must be rejected by the same substantive oracles.
const mutations = [];
function rejects(name, run) { assert.throws(run); mutations.push(name); }
let changed = structuredClone(earlyRecords[0]);
changed.final.events.push({name: 'admitted', seq: changed.final.lastSequence + 1});
changed.events = changed.final.events.filter(e => e.seq > changed.start.lastSequence);
rejects('early row later dispatches', () => early(changed, false));
changed = structuredClone(earlyRecords[0]);
changed.terminalAfterRefusal = changed.terminal;
rejects('refusal steals terminal focus', () => early(changed, false));
changed = structuredClone(earlyRecords[0]);
changed.final.boundPeer = '/wrong-peer';
rejects('readiness belongs to another peer', () => early(changed, false));
changed = structuredClone(earlyRecords[2]);
changed.final.events = changed.final.events.filter(e => e.name !== 'binding-worker-return');
changed.events = changed.final.events.filter(e => e.seq > changed.start.lastSequence);
rejects('cancellation lacks actual worker return', () => early(changed, false));
let alteredImage = structuredClone(images[0]);
for (const event of imageDocs(alteredImage[3])[0].events) event.trusted = false;
rejects('synthetic image input', () => imageTrial(...alteredImage));
alteredImage = structuredClone(images[0]);
imageDocs(alteredImage[3])[0].image.zoom = '2';
rejects('Space changes zoom', () => imageTrial(...alteredImage));
const result = {earlyControls: earlyNames, lateControls: ['native-late', 'native-dispose'], imageControls: images.map(x => x[0].name),
  guestInputsPerCohort: 3218, predecessorFiles: Object.keys(predecessor).length, restoredBuildInputs: Object.keys(build.before).length, mutationsRejected: mutations};
writeFileSync(new URL('verification.json', root), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result));
