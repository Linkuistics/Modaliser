import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { samples, input, workbench, switched } from './evidence-check.mjs';
const read = name => JSON.parse(readFileSync(new URL(name + '.json', import.meta.url)));
export function verifyCohort(label = 'final') {
  const result = read(label + '-cohort');
  const entries = [];
  const states = Object.fromEntries(Object.entries(result.phases).map(([name, phase]) => [name,
    Object.fromEntries(['before', 'after'].map(key => { const state = read(phase[key] + '-state'); entries.push([phase[key], state]); return [key, state]; }))]));
  const pid = samples(entries);
  // The permission transitions contain no physical keyboard input. A delayed
  // replay in either gap must not become the next phase's accepted baseline.
  input(states.granted.after, states.denied.before, [], [], '');
  input(states.denied.after, states.restored.before, [], [], '');
  assert(states.granted.before.host.ready);
  switched(result.off, 'off', result.off.pidBefore); switched(result.on, 'on', result.off.pidBefore);
  const summary = {};
  for (const name of ['granted', 'denied', 'restored']) {
    const phase = result.phases[name], { before, after } = states[name];
    input(before, after, phase.input, ['q', 'down', 'x', 'up'], 'q\x1b[Bx\x1b[A');
    assert.deepEqual(workbench(before).active, workbench(states.granted.before).active);
    assert.deepEqual(before.parts.result.terminals, states.granted.before.parts.result.terminals);
    for (const [position, state] of [['Before', before], ['After', after]]) {
      const p = position === 'Before' ? phase.observation : phase.afterObservation;
      assert.deepEqual(state.host.events.find(e => e.name === 'permission-sample' && e.id === p.id), p);
      assert(p.started <= p.ended && p.ended * 1000 <= workbench(state).time);
      assert.equal(p.process, pid); assert.equal(p.targetPID, result.off.pidBefore); assert.equal(p.frontPID, p.targetPID);
      assert.equal(typeof p.trustedBefore, 'boolean'); assert.equal(typeof p.trustedAfter, 'boolean');
      if (name !== 'denied') { assert.equal(p.trustedBefore, true); assert.equal(p.trustedAfter, true); }
      assert.equal(p.axError, name === 'denied' ? -25211 : 0);
      assert.equal(p.ready, name === 'granted'); assert.equal(p.sameSourceWindow, name === 'granted');
      assert.equal(state.host.ready, name === 'granted');
      if (name !== 'granted') assert(!state.host.bindingWanted && state.host.pendingPeer === null);
      const k = phase['keyboard' + position];
      assert.deepEqual(state.host.events.find(e => e.name === 'keyboard-sample' && e.id === k.id), k);
    }
    const low = phase.keyboardBefore.probe.lastSequence, high = phase.keyboardAfter.probe.lastSequence;
    const events = phase.keyboardAfter.probe.events.filter(e => e.seq > low);
    assert.deepEqual(events.map(e => e.seq), Array.from({ length: high - low }, (_, i) => low + i + 1));
    const traffic = events.filter(e => 'keyCode' in e);
    if (name === 'denied') assert.deepEqual(traffic, []);
    else {
      const expected = [12, 125, 7, 126].flatMap(key => [10, 11].map(type => [key, type]));
      for (const stage of ['tap-entry', 'dispatch-pass']) assert.deepEqual(traffic.filter(e => e.stage === stage).map(e => [e.keyCode, e.type]), expected);
      assert(traffic.every(e => ['tap-entry', 'dispatch-pass'].includes(e.stage) && e.tag === 0));
    }
    summary[name] = { pid, axError: phase.afterObservation.axError, ready: after.host.ready, terminal: 'q\\x1b[Bx\\x1b[A', tapCallbacks: events.filter(e => e.stage === 'tap-entry').length };
  }
  const fresh = states.restored.after.host.events.filter(e => e.seq > states.granted.before.host.lastSequence);
  assert(!fresh.some(e => ['binding-ready', 'automatic-bind', 'admitted', 'native-enter'].includes(e.name)));
  assert(result.off.started > workbench(states.granted.after).time / 1000);
  assert(result.phases.denied.observation.started > result.off.ended);
  assert(result.on.started > workbench(states.denied.after).time / 1000);
  assert(result.phases.restored.observation.started > result.on.ended);
  const loss = result.phases.denied.keyboardBefore.probe.events.findLast(e => e.stage === 'permission-suspended');
  const clean = result.phases.denied.keyboardBefore.probe.events.findLast(e => e.stage === 'permission-cleaned');
  const resumed = result.phases.restored.keyboardBefore.probe.events.findLast(e => e.stage === 'permission-resumed');
  assert(loss && typeof loss.trusted === 'boolean' && !loss.enabled && loss.time >= result.off.started);
  assert(clean && clean.seq > loss.seq && clean.time <= result.phases.denied.observation.started);
  assert(resumed && resumed.seq > clean.seq && resumed.time >= result.on.started && resumed.time <= result.phases.restored.observation.started);
  const native = result.phases.restored.keyboardBefore.probe.events.filter(e => e.stage === 'native-permission-observed');
  const denied = native.find(e => e.time >= result.off.started && e.time <= result.on.started &&
    e.targetPID === result.off.pidBefore && e.trustedBefore && e.trustedAfter && e.axError === -25211);
  assert(denied, 'the worker must witness actual apiDisabled with both trust reads true');
  const usable = native.findLast(e => e.seq < resumed.seq);
  assert(usable && usable.time >= result.on.started && usable.targetPID === result.off.pidBefore &&
    usable.trustedBefore && usable.trustedAfter && usable.axError === 0,
  'remote native success must precede capture resumption');
  // This candidate does not record role value or gate revision. This ordering
  // check alone does not establish the current usable verdict; retain that
  // observation gap even if every assertion above passes.
  return summary;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(JSON.stringify(verifyCohort(process.argv[2])));
