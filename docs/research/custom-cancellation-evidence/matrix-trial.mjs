// Frozen runtime trial. Each gate surrounds real work; no result is fabricated.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { run } from './drive.mjs';
import { carrierControl, parts } from './guest.mjs';
import { control, snapshot, pause } from './control.mjs';
import { until } from './ui.mjs';
import { trigger } from './matrix-trigger.mjs';

const [name, stage, cause, secondTitle] = process.argv.slice(2);
assert(/^[a-z-]+$/.test(name));
const result = { name, stage, cause, samples: {}, started: new Date().toISOString() };
const savedPeer = snapshot().boundPeer;
const remote = action => carrierControl(action, savedPeer);
const sample = label => result.samples[label] = { host: snapshot(), peer: remote('snapshot') };
const remoteGate = { 'command-held': ['hold-command', 'release-command', 'commandHeld'],
  'hook-held': ['hold-hook', 'release-hook', 'hookHeld'],
  'layout-held': ['hold-layout', 'release-layout', 'layoutHeld'],
  'layout-validate-held': ['hold-layout-second', 'release-layout', 'layoutHeld'],
  'activation-held': ['hold-activation', 'release-activation', 'activationHeld'] }[stage];
const press = async key => { run('input', 'key-down', key); await pause(120); run('input', 'key-up', key); await pause(180); };
try {
  assert(snapshot().ready && snapshot().retained === 0, 'fresh ready source');
  result.parts = parts(savedPeer);
  assert(result.parts.result.focused && result.parts.result.editors.length === 2);
  const image = result.parts.result.editors.find(row => row.label === 'focus.svg').token;
  const text = result.parts.result.editors.find(row => row.label === 'alpha.txt').token;
  result.tokens = { image, text };
  const start = sample('start');
  const hostEvents = value => value.host.events.filter(e => e.seq > start.host.lastSequence);
  const peerEvents = value => value.peer.events.filter(e => e.sequence > start.peer.sequence);
  const held = value => remoteGate ? value.peer[remoteGate[2]] : value.host.lifetime.held.includes(stage);
  if (['application', 'window'].includes(cause)) remote('hold-source-departure');
  if (remoteGate) remote(remoteGate[0]);
  else await control('hold', { stage });
  const actions = cause === 'supersede'
    ? [text, image, text].map(token => ({ op: 'admit', peer: savedPeer, token }))
    : cause === 'application' ? [{ op: 'depart-app' }]
    : cause === 'window' ? [{ op: 'depart-window', title: secondTitle }]
    : cause === 'cancel' ? [{ op: 'revoke' }]
    : [{ remote: cause }];
  const triggered = await trigger(stage, actions, savedPeer);
  await control('admit', { peer: savedPeer, token: image });
  result.trigger = await triggered();
  await until(() => {
    const events = snapshot().events.filter(e => e.seq > start.host.lastSequence);
    return events.some(e => e.name === 'parked' || e.name === 'native-wait');
  }, 'carrier reaches retained parked/native wait');
  const pending = sample('pending');
  assert(held(pending), 'actual wrapper remains held after transport stops');
  assert.equal(pending.host.retained, cause === 'supersede' ? 2 : 1);
  assert(pending.host.watching, 'subscriptions retained with pending work');
  assert.equal(peerEvents(pending).filter(e => e.name === 'activation-enter').length, 1, 'waiting work never starts');
  const events = hostEvents(pending);
  assert(events.some(e => e.name === 'transport-stopped'));
  assert.equal(events.filter(e => e.name === 'result-cancelled').length, cause === 'supersede' ? 2 : 0,
    'only displaced waiting values return while active work stays held');
  assert(!events.some(e => e.name === 'result-returned'), 'pending work has no successful terminal result');
  const late = ['focus-return', 'hook-held', 'activation-held'].includes(stage);
  assert.equal(events.filter(e => e.name === 'native-enter').length, late ? 1 : 0);
  if (['application', 'window'].includes(cause)) {
    const event = cause === 'application' ? 'app-departure' : 'window-event';
    const sequence = name => events.find(e => e.name === name)?.seq;
    assert(sequence('departure-action') < sequence(event));
    assert(sequence(event) < sequence('cancel-signal'));
    assert(sequence('cancel-signal') < sequence('transport-stopped'), 'native cancellation is first');
    assert(events.find(e => e.name === 'cancel-signal').time - events.find(e => e.name === 'connect').time < 1,
      'native cancellation occurs before the one-second observation deadline');
    assert(pending.peer.sourceDeparture.events.slice(start.peer.sourceDeparture.events.length)
      .some(e => e.name === 'source-departure-held'), 'competing companion close was independently held');
    result.departureWindows = run('agent', 'windows');
    if (cause === 'application') run('file', 'exec', 'open -a "Visual Studio Code"', '--detach', '--timeout', '2');
    else await control('depart-window', { title: 'focus.svg — k141-one' });
    await pause(400);
    const regained = sample('regained');
    assert(held(regained) && regained.host.retained === 1 && !regained.host.ready);
    assert.equal(peerEvents(regained).filter(e => e.name === 'activation-enter').length, 1);
    result.regainedParts = parts(savedPeer);
    assert(result.regainedParts.result.focused, 'origin focus really regained');
  }
  await pause(1200);
  const still = sample('still-held');
  assert(held(still));
  assert.equal(still.host.retained, cause === 'supersede' ? 2 : 1, 'expiry cannot settle held work');
  if (remoteGate) remote(remoteGate[1]);
  else await control('release', { stage });
  await pause(250);
  sample('released');
  // The actual editor listing supplies one explicit retirement attempt if parked.
  await press('f6');
  await until(() => snapshot().retained === 0, 'actual return and explicit listing retire selection');
  await press('escape');
  const done = sample('finished');
  assert.equal(peerEvents(done).filter(e => e.name === 'activation-enter').length, cause === 'supersede' ? 2 : 1, 'no replay');
  assert.equal(hostEvents(done).filter(e => e.name === 'native-enter').length, late ? 1 : 0, 'cancelled work never refocuses');
  assert.equal(hostEvents(done).filter(e => e.name === 'native-return').length, late ? 1 : 0);
  if (cause === 'supersede') {
    const admitted = hostEvents(done).filter(e => e.name === 'admitted');
    assert.deepEqual(admitted.map(e => e.token), [image, text, image, text]);
    assert.equal(hostEvents(done).filter(e => e.name === 'result-cancelled').length, 3);
    assert(peerEvents(done).some(e => e.name === 'activation-return' && e.value === text));
    result.finalParts = parts(savedPeer);
    assert(result.finalParts.result.editors.find(e => e.label === 'alpha.txt').active);
  }
  await control('dispose');
  await until(() => { const x = snapshot(); return !x.retained && !x.bindingRunning && !x.watching; }, 'all work returned before source teardown');
  sample('disposed');
  if (['application', 'window'].includes(cause)) remote('release-source-departure');
  result.passed = true;
  console.log(`${name}: ${stage}, ${cause}; held work retained and no replay`);
} finally {
  result.ended = new Date().toISOString();
  writeFileSync(new URL(`${name}.json`, import.meta.url), JSON.stringify(result, null, 2) + '\n');
}
