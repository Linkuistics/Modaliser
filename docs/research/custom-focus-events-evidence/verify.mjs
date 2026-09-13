// Independent expected outcomes. Missing the window subscription must fail the
// same-app check while the application-departure control continues to pass.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const path = process.argv[2];
assert(path, 'pass a retained trial JSON');
const trial = JSON.parse(readFileSync(path));
const events = trial.after.events.filter(event => event.seq > trial.before.lastSequence);
const names = events.map(event => event.name);
const forToken = (name, token) => events.filter(event => event.name === name && event.token === token);
assert.equal(trial.after.dropped, 0, 'event inventory cannot be truncated');
assert(trial.before.ready, 'observer installed before the admission');
assert(names.includes('admitted'), 'actual row must reach admission');
if (trial.kind === 'same-app' || trial.kind === 'app-departure') {
  assert.equal(trial.before.focus.pid, trial.stimulus.before.pid);
  assert.notEqual(trial.stimulus.before.title, trial.stimulus.after.title, 'independent focus probe changes');
  if (trial.kind === 'same-app') {
    assert.equal(trial.stimulus.before.pid, trial.stimulus.after.pid, 'same native process');
    assert(names.includes('window-event'), 'native window event must arrive');
  } else {
    assert.notEqual(trial.stimulus.before.pid, trial.stimulus.after.pid, 'different native process');
    assert(names.includes('app-departure'), 'native application departure must arrive');
  }
  assert(forToken('result-cancelled', 102).length === 1, 'waiting selection cancelled by observed focus loss');
  assert.equal(forToken('worker-enter', 102).length, 0, 'waiting selection never gets a worker');
  assert.equal(forToken('result-cancelled', 101).length, 0, 'active worker stays owned before actual return');
}
console.log(`${trial.kind}: verified`);
