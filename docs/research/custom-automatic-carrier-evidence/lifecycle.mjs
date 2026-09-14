import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { run } from './drive.mjs';
import { snapshot, control, pause } from './control.mjs';
import { parts, carrierControl } from './guest.mjs';
import { until, eventAfter } from './ui.mjs';
const value = {};
try {
  value.before = snapshot();
  assert(value.before.ready && value.before.retained === 0);
  value.listing = parts().result;
  const peer = value.listing.peer;
  const [alpha, beta] = ['alpha.txt', 'beta.txt'].map(name => value.listing.editors.find(editor => editor.label === name).token);
  for (let i = 0; i < 6; i++) {
    run('input', 'key', 'f6'); await pause(100); run('input', 'key', 'Escape');
  }
  value.repeated = snapshot();
  const repeated = value.repeated.events.filter(event => event.seq > value.before.lastSequence);
  assert.equal(repeated.filter(event => event.name === 'prepare-request').length, 6);
  assert(!repeated.some(event => ['automatic-bind', 'watch-installed', 'admitted'].includes(event.name)));
  assert(value.repeated.ready && value.repeated.bindingRunning && value.repeated.retained === 0);

  value.companionBefore = carrierControl('hold', peer);
  run('input', 'key', 'f6'); await pause(100); run('input', 'key', 'h');
  value.held = await until(() => { const state = carrierControl('state', peer); return state.held && state; }, 'command held');
  value.waiters = [];
  for (const token of [beta, alpha, beta]) value.waiters.push(await control('admit', { peer, token }));
  assert(value.waiters.every(state => state.retained === 2), 'only active and latest waiting remain');
  value.companionWaiting = carrierControl('state', peer);
  assert.equal(value.companionWaiting.events.filter(event => event.sequence > value.companionBefore.sequence && event.name === 'activation-enter').length, 1);
  value.parkedWithWaiter = await until(() => {
    const state = snapshot();
    const parked = state.events.findLast(event => event.name === 'parked');
    const drain = state.events.findLast(event => event.name === 'drain');
    return state.retained === 2 && parked && drain && parked.seq > drain.seq && state;
  }, 'retirement observer parked before controlled release');
  carrierControl('release', peer);
  await until(() => carrierControl('state', peer).events.some(event => event.name === 'activation-return' && event.sequence > value.companionBefore.sequence), 'old command returned');
  value.retrySequence = snapshot().lastSequence;
  await control('admit', { peer, token: beta });
  value.supersession = await until(() => eventAfter('result-returned', value.retrySequence), 'latest selection returned');
  value.companionAfter = carrierControl('state', peer);
  const effects = value.companionAfter.events.filter(event => event.sequence > value.companionBefore.sequence && ['activation-enter', 'activation-return'].includes(event.name));
  assert.deepEqual(effects.map(event => [event.name, event.value]), [
    ['activation-enter', alpha], ['activation-return', alpha], ['activation-enter', beta], ['activation-return', beta],
  ]);
  assert.equal(value.supersession.retained, 0);

  value.departureBefore = snapshot();
  value.departureCompanion = carrierControl('hold', peer);
  run('input', 'key', 'f6'); await pause(100); run('input', 'key', 'h');
  value.departureHeld = await until(() => { const state = carrierControl('state', peer); return state.held && state; }, 'departure command held');
  run('file', 'exec', 'open -a Finder', '--detach', '--timeout', '2');
  value.departure = await until(() => eventAfter('app-departure', value.departureBefore.lastSequence), 'native application departure');
  assert(!value.departure.ready && value.departure.retained === 1);
  assert(!value.departure.events.some(event => event.seq > value.departureBefore.lastSequence && event.name === 'watch-stopped'));
  value.stale = await control('stale-event');
  assert(value.stale.events.some(event => event.seq > value.departure.lastSequence && event.name === 'stale-window-event'));
  carrierControl('release', peer);
  await until(() => carrierControl('state', peer).events.some(event => event.name === 'activation-return' && event.sequence > value.departureCompanion.sequence), 'departure command returned');
  await control('admit', { peer, token: beta }); // cleanup signal; readiness still refuses this ticket
  value.retired = await until(() => eventAfter('watch-stopped', value.departureBefore.lastSequence), 'watch retained through command retirement');
  const completed = value.retired.events.findLast(event => event.name === 'result-cancelled');
  const stopped = value.retired.events.findLast(event => event.name === 'watch-stopped');
  assert(completed.seq < stopped.seq && value.retired.retained === 0);
  run('file', 'exec', 'open -a "Visual Studio Code"', '--detach', '--timeout', '2');
  await pause(250);
  value.focusReturned = snapshot();
  assert(!value.focusReturned.ready && value.focusReturned.retained === 0, 'focus gain alone cannot revive source readiness');
  console.log('Repeated listing coalesced; actual active/latest work serialized; native departure and stale cookie refused; subscription retired after actual return.');
} catch (error) { value.error = String(error); throw error; }
finally { writeFileSync(new URL('lifecycle.json', import.meta.url), JSON.stringify(value, null, 2) + '\n'); }
