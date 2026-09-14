import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { run } from './drive.mjs';
import { parts, carrierControl } from './guest.mjs';
import { control, snapshot, pause } from './control.mjs';
import { until } from './ui.mjs';

const op = process.argv[2];
assert(['opened', 'returned', 'released'].includes(op));
const result = { op, samples: {} };
const savedPeer = snapshot().boundPeer;
const remote = action => carrierControl(action, savedPeer);
const sample = label => result.samples[label] = { host: snapshot(), peer: remote('snapshot') };
try {
  assert(snapshot().ready && snapshot().retained === 0);
  result.parts = parts(savedPeer);
  const token = result.parts.result.editors.find(row => row.label === 'focus.svg').token;
  const start = sample('start');
  const hostEvents = value => value.host.events.filter(e => e.seq > start.host.lastSequence);
  const peerEvents = value => value.peer.events.filter(e => e.sequence > start.peer.sequence);
  remote('drop-' + op);
  await control('admit', { peer: savedPeer, token });
  await until(() => {
    const value = snapshot();
    return value.events.some(e => e.seq > start.host.lastSequence && e.name === 'transport-stopped')
      && (value.retained === 0 || value.events.some(e => e.seq > start.host.lastSequence && e.name === 'parked'));
  }, 'lost reply reaches completion or parked state');
  const stopped = sample('stopped');
  if (op === 'returned') {
    assert.equal(stopped.host.retained, 1, 'lost initial and first-drain reply retains invocation');
    assert(stopped.host.watching);
    assert.equal(peerEvents(stopped).filter(e => e.name === 'activation-return').length, 1);
    run('input', 'key', 'f6');
    await until(() => snapshot().retained === 0, 'explicit listing observes already returned peer');
    run('input', 'key', 'escape');
  }
  const done = sample('finished');
  assert.equal(done.host.retained, 0);
  const count = op === 'opened' ? 0 : 1;
  assert.equal(peerEvents(done).filter(e => e.name === 'activation-enter').length, count);
  assert.equal(peerEvents(done).filter(e => e.name === 'activation-return').length, count);
  assert.equal(hostEvents(done).filter(e => e.name === 'native-enter').length, count);
  assert.equal(hostEvents(done).filter(e => e.name === 'native-return').length, count);
  const transport = done.peer.transportEvents.slice(start.peer.transportEvents.length);
  assert.equal(transport.filter(e => e.op === op && e.dropped).length, op === 'returned' ? 2 : 1);
  assert(op !== 'released' || transport.some(e => e.op === 'absent'), 'lost release is reobserved as absent in the same live peer');
  await control('dispose');
  await until(() => { const x = snapshot(); return !x.retained && !x.bindingRunning && !x.watching; }, 'source retires after actual work');
  sample('disposed');
  result.passed = true;
  console.log(`lost-${op}: actual return observed with ${count} activations and no replay`);
} finally {
  writeFileSync(new URL(`lost-${op}.json`, import.meta.url), JSON.stringify(result, null, 2) + '\n');
}
