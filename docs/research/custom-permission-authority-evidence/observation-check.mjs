import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { samples, input, workbench, receipt, switched } from './evidence-check.mjs';
const read = name => JSON.parse(readFileSync(new URL(name + '.json', import.meta.url)));
export function verifyObservation(result, load = read) {
  const names = ['denied-before', 'denied-after', 'stale-ready', 'restored-before', 'restored-after'];
  assert.deepEqual(result.samples, names.map(name => 'final-observation-' + name));
  const entries = result.samples.map(name => [name, load(name + '-state')]);
  const pid = samples(entries);
  const states = entries.map(([, value]) => value);
  const [before, after, stale, restored, restoredAfter] = states;
  assert(!before.host.ready && before.host.bindingWanted && before.host.bindingRunning);
  assert(before.host.lifetime.held.includes('source-publication'));
  const observations = [];
  for (const [i, state] of states.entries()) {
    const p = state.host.events.findLast(e => e.name === 'permission-sample');
    assert(p && p.started <= p.ended && p.ended * 1000 <= workbench(state).time);
    assert.equal(p.process, pid); assert.equal(p.targetPID, result.on.pidBefore); assert.equal(p.frontPID, p.targetPID);
    assert(p.trustedBefore && p.trustedAfter);
    assert.equal(p.axError, i < 3 ? -25211 : 0);
    assert.equal(p.valuePresent, i >= 3);
    assert.equal(p.sameSourceWindow, i >= 3);
    assert.equal(p.ready, i >= 2);
    assert.equal(state.host.generation, before.host.generation);
    assert.equal(state.host.bindingWanted, true);
    assert.equal(state.host.permissionDenied, false);
    assert(state.host.watching && state.host.axWatching && state.host.bindingRunning);
    assert.equal(state.host.lifetime.counters['source-read'], before.host.lifetime.counters['source-read']);
    assert.equal(state.host.retained, 0);
    observations.push({ sample: state.sample, pid, trusted: p.trustedAfter, axError: p.axError,
      ready: p.ready, bindingWanted: state.host.bindingWanted, started: p.started, ended: p.ended });
  }
  const fresh = stale.host.events.filter(e => e.seq > before.host.lastSequence);
  const publication = fresh.filter(e => e.name === 'binding-ready');
  assert.equal(publication.length, 1);
  assert(publication[0].time > after.host.events.findLast(e => e.name === 'permission-sample').ended);
  assert(!fresh.some(e => ['permission-revoked', 'automatic-bind', 'admitted', 'native-enter'].includes(e.name)));
  assert(!stale.host.lifetime.held.includes('source-publication'));
  const low = before.host.lifetime.sequence;
  assert(stale.host.lifetime.events.some(e => e.sequence > low && e.name === 'released' && e.stage === 'source-publication'));
  switched(result.on, 'on', result.on.pidBefore);
  assert(result.on.started > workbench(stale).time / 1000);
  assert(restored.host.events.findLast(e => e.name === 'permission-sample').started > result.on.ended);
  input(restored, restoredAfter, result.input.restored, ['q', 'down', 'x', 'up'], 'q\x1b[Bx\x1b[A');
  assert.deepEqual(workbench(before).active, workbench(restored).active, 'same terminal element across restoration');
  assert.deepEqual(before.parts.result.terminals, restored.parts.result.terminals);
  const text = after.terminal.slice(before.terminal.length).trim().split('\n').filter(Boolean).map(JSON.parse).map(e => e.text).join('');
  for (const [i, action] of result.input.denied.entries()) receipt(action, ['q', 'down', 'x', 'up'][i]);
  assert.equal(result.input.denied.length, 4);
  assert(Date.parse(result.input.denied[0].started) >= Date.parse(before.capturedAt));
  assert(Date.parse(after.captureStarted) >= Date.parse(result.input.denied.at(-1).ended));
  if (text) input(before, after, result.input.denied, ['q', 'down', 'x', 'up'], 'q\x1b[Bx\x1b[A');
  else {
    assert.deepEqual(workbench(after).active, workbench(before).active);
    assert.equal(workbench(after).events.filter(e => ['keydown', 'keyup'].includes(e.type) && e.time > workbench(before).time).length, 0);
  }
  // Even a missing DOM/terminal cohort must have complete actual tap callbacks.
  const nativeBefore = before.host.events.findLast(e => e.name === 'keyboard-sample').probe;
  const nativeAfter = after.host.events.findLast(e => e.name === 'keyboard-sample').probe;
  const native = nativeAfter.events.filter(e => e.seq > nativeBefore.lastSequence);
  assert.equal(native.length, nativeAfter.lastSequence - nativeBefore.lastSequence);
  const expected = [12, 125, 7, 126].flatMap(key => [10, 11].map(type => [key, type]));
  for (const stage of ['tap-entry', 'dispatch-pass']) assert.deepEqual(native.filter(e => e.stage === stage).map(e => [e.keyCode, e.type]), expected);
  const departed = result.departed, drained = result.drained;
  assert(!departed.ready && departed.bindingRunning && departed.watching && departed.axWatching);
  assert(departed.lifetime.held.includes('source-return'));
  assert(!drained.ready && !drained.bindingRunning && !drained.watching && !drained.axWatching);
  const cleanup = drained.events.filter(e => e.seq > restoredAfter.host.lastSequence);
  assert(cleanup.find(e => e.name === 'source-invalidated' && e.reason === 'app-departure'));
  assert(cleanup.find(e => e.name === 'binding-worker-return').seq < cleanup.find(e => e.name === 'watch-stopped').seq);
  const lifetime = drained.lifetime.events.filter(e => e.sequence > restoredAfter.host.lifetime.sequence);
  const released = lifetime.find(e => e.name === 'released' && e.stage === 'source-return');
  const deinit = lifetime.find(e => e.name === 'object-released' && e.stage === 'source-observation');
  assert(released && deinit && released.sequence < deinit.sequence);
  assert.equal(drained.events[0].pid, pid);
  return { pid, codePID: result.on.pidBefore, observations, deniedTerminalBytes: text,
    deniedTapCallbacks: 8, restoredTerminalBytes: 'q\x1b[Bx\x1b[A', stalePublications: 1,
    cancellation: 'actual application departure after restoration; no permission-first cancellation claim' };
}
export function mutations(result) {
  const names = result.samples.map(name => name + '-state');
  const original = Object.fromEntries(names.map(name => [name, read(name)]));
  const cases = [
    ['stale trust sample', docs => { docs[names[0]].host.events.findLast(e => e.name === 'permission-sample').trustedBefore = false; }],
    ['AX read did not fail', docs => { docs[names[2]].host.events.findLast(e => e.name === 'permission-sample').axError = 0; }],
    ['publication not held', docs => { docs[names[0]].host.lifetime.held = []; }],
    ['publication did not grant', docs => { docs[names[2]].host.events.findLast(e => e.name === 'permission-sample').ready = false; }],
    ['missing native key', docs => { docs[names[1]].host.events.findLast(e => e.name === 'keyboard-sample').probe.events.pop(); }],
    ['restored input missing', docs => { docs[names[4]].terminal = docs[names[3]].terminal; }],
  ];
  for (const [name, change] of cases) {
    const altered = structuredClone(original); change(altered);
    assert.throws(() => verifyObservation(result, name => altered[name]), undefined, name);
  }
  return cases.map(([name]) => name);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const result = read('final-observation');
  console.log(JSON.stringify({ ...verifyObservation(result), rejectedMutations: mutations(result) }));
}
