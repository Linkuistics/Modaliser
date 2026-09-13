// Expected native outcomes, independent of fixture control dispatch.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function verify(trial) {
  const events = trial.after.events.filter(event => event.seq > trial.before.lastSequence);
  const named = name => events.filter(event => event.name === name);
  const token = (name, value) => named(name).filter(event => event.token === value);
  assert.equal(trial.after.dropped, 0);
  assert.equal(trial.after.error, null);
  assert(trial.before.ready);
  assert.equal(trial.before.events[0].pid, trial.after.events[0].pid);
  assert.equal(trial.before.focus.pid, trial.stimulus.before.pid);
  for (const probe of Object.values(trial.stimulus)) {
    assert(probe.trusted && probe.windowRead === 0 && probe.titleRead === 0);
  }
  assert.notEqual(trial.stimulus.before.title, trial.stimulus.after.title);
  assert.equal(trial.stimulus.before.bundle, 'com.microsoft.VSCode');
  if (trial.kind === 'same-app') {
    assert.equal(trial.stimulus.before.pid, trial.stimulus.after.pid);
    assert(named('window-event').length > 0, 'native window event must arrive');
    assert.equal(named('app-departure').length, 0, 'attribute cancellation to a window event');
  } else {
    assert.equal(trial.kind, 'app-departure');
    assert.notEqual(trial.stimulus.before.pid, trial.stimulus.after.pid);
    assert(named('app-departure').length > 0, 'native application departure must arrive');
    // This phase includes prior window cancellation; the fresh 402 lifecycle
    // phase independently attributes waiting cancellation to app departure.
  }
  for (const value of [101, 102]) assert.equal(token('admitted', value).length, 1);
  assert.equal(token('worker-enter', 101).length, 1);
  assert.equal(token('worker-enter', 102).length, 0);
  assert.equal(token('result-cancelled', 102).length, 1);
  assert.equal(token('result-cancelled', 101).length, 0);
  assert.equal(trial.pending.retained, 2);
  assert.equal(trial.after.retained, 1);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  verify(JSON.parse(readFileSync(process.argv[2])));
  console.log('native stimulus and waiting cancellation: verified');
}
