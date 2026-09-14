import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { run } from './drive.mjs';
import { carrierControl } from './guest.mjs';
import { control, snapshot, pause } from './control.mjs';
import { until } from './ui.mjs';
import { trigger } from './trigger.mjs';

const arm = process.argv[2];
assert(['inherited', 'candidate'].includes(arm));
const result = { arm, samples: {}, failures: [] };
const sample = label => {
  const value = { host: snapshot(), peer: carrierControl('snapshot') };
  result.samples[label] = value;
  return value;
};
const count = (value, name) => value.host.events.filter(event => event.name === name).length;
const press = async key => {
  run('input', 'key-down', key); await pause(120); run('input', 'key-up', key);
};
const save = () => writeFileSync(new URL(`${arm}-cleanup.json`, import.meta.url), JSON.stringify(result, null, 2) + '\n');
try {
  assert(snapshot().ready, 'begin with the explicitly acquired source');
  run('input', 'click', '759', '141'); await pause(300);
  await press('f8');
  carrierControl('hold-command');
  const start = sample('start');
  const disposedByTrigger = await trigger('command-held');
  await press('f6'); await pause(300); await press('h');
  result.trigger = await disposedByTrigger();
  assert(result.trigger.observed.commandHeld);
  const disposed = sample('disposed');
  assert.equal(disposed.host.retained, 1);
  assert(disposed.host.watching);
  const cancelled = disposed.host.events.find(e => e.seq > start.host.lastSequence && e.name === 'cancel-signal');
  const stopped = disposed.host.events.find(e => e.seq > start.host.lastSequence && e.name === 'transport-stopped');
  assert(cancelled && (!stopped || cancelled.seq < stopped.seq), 'disposal cancellation precedes transport observation');
  await until(() => snapshot().events.some(e => e.seq > start.host.lastSequence && e.name === 'parked'), 'first drain parked');
  const parked = sample('parked-after-dispose');
  assert(parked.peer.commandHeld && parked.host.retained === 1 && parked.host.watching);
  await press('f6'); await pause(1500);
  const unavailable = sample('list-while-held');
  run('screen', 'capture', '-o', new URL(`${arm}-cleanup-unavailable.png`, import.meta.url).pathname);
  if (count(unavailable, 'retirement-scheduled') !== count(parked, 'retirement-scheduled') + 1) result.failures.push('listing did not schedule one drain');
  if (unavailable.host.feedback !== 'finishing') result.failures.push('cleanup feedback absent');
  assert.equal(unavailable.host.retained, 1);
  // The already-refused row is also an explicit cleanup request.
  await press('h'); await pause(1500);
  const refused = sample('refused-row');
  run('screen', 'capture', '-o', new URL(`${arm}-cleanup-refused.png`, import.meta.url).pathname);
  assert.equal(count(refused, 'retirement-scheduled'), count(unavailable, 'retirement-scheduled') + 1);
  assert.equal(refused.host.retained, 1);
  carrierControl('release-command');
  await until(() => !carrierControl('snapshot').commandHeld, 'actual navigation return');
  await pause(300);
  const returned = sample('returned-without-request');
  assert.equal(returned.host.retained, 1, 'peer return alone cannot retire parked observation');
  await press('f6'); await pause(600);
  const retried = sample('list-after-return');
  if (retried.host.retained !== 0) result.failures.push('listing did not retire returned operation');
  if (retried.host.watching) result.failures.push('watchers did not retire after all returns');
  const newEvents = retried.peer.events.filter(e => e.sequence > start.peer.sequence);
  assert.equal(newEvents.filter(e => e.name === 'activation-enter').length, 1);
  assert.equal(newEvents.filter(e => e.name === 'command-enter').length, 1);
  assert.equal(newEvents.filter(e => e.name === 'command-return').length, 1);
  assert.equal(newEvents.filter(e => e.name === 'image-hook-enter').length, 0);
  assert.equal(count(retried, 'native-enter'), count(start, 'native-enter'));
  if (arm === 'inherited') {
    assert.deepEqual(result.failures, ['listing did not schedule one drain', 'cleanup feedback absent', 'listing did not retire returned operation', 'watchers did not retire after all returns']);
    // Retire this control subject through its existing explicit admission path.
    await press('h'); await until(() => snapshot().retained === 0, 'inherited refused-row cleanup');
  } else assert.deepEqual(result.failures, []);
  sample('finished');
  await press('escape');
  console.log(JSON.stringify({ arm, observedFailures: result.failures, samples: Object.keys(result.samples) }));
} finally { save(); }
