// Reproduce the reviewed cycle through an actual overlay row and companion.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { run } from './drive.mjs';
import { control, snapshot, pause } from './control.mjs';
import { carrierControl, parts } from './guest.mjs';
import { eventAfter, until } from './ui.mjs';

export function verifyRetirement(value) {
  assert.equal(value.parked.retained, 1);
  assert.equal(value.parked.ready, false);
  assert(value.parked.events.some(event => event.name === 'parked' && event.seq > value.before.lastSequence));
  assert(value.released.events.some(event => event.name === 'activation-return' && event.sequence > value.companionBefore.sequence));
  assert.equal(value.stillRetained.retained, 1, 'companion return alone cannot retire a closed observation');
  const events = value.after.events.filter(event => event.seq > value.retrySequence);
  const refused = events.find(event => event.name === 'refused-unavailable');
  const drain = events.find(event => event.name === 'drain');
  const retired = events.find(event => event.name === 'peer-retired');
  const returned = events.find(event => event.name === 'result-cancelled');
  assert(refused && drain && retired && returned, 'refused selection must retry and finish retained retirement');
  assert(refused.seq < drain.seq && drain.seq < retired.seq && retired.seq < returned.seq);
  assert(!events.some(event => event.name === 'admitted' || event.name === 'connect'), 'refused row creates no invocation');
  assert.equal(value.after.retained, 0);
  assert.equal(value.companionAfter.events.filter(event => event.name === 'activation-enter').length,
    value.released.events.filter(event => event.name === 'activation-enter').length);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
if (process.argv[2] === 'verify') {
  verifyRetirement(JSON.parse(readFileSync(process.argv[3])));
} else {
  const variant = process.argv[2];
  assert(['before-retry', 'final-retry'].includes(variant));
  const value = { variant, before: snapshot(), listing: parts().result };
  const savedPeer = value.listing.peer;
  value.companionBefore = carrierControl('hold', savedPeer);
  run('input', 'key', 'f6');
  value.ready = await until(() => snapshot().ready && snapshot(), 'automatic source ready');
  run('input', 'key', 'j');
  value.held = await until(() => {
    const state = carrierControl('state', savedPeer);
    return state.held && state;
  }, 'actual command held at adapter return seam');
  await control('revoke');
  value.parked = await until(() => eventAfter('parked', value.before.lastSequence), 'bounded drain parked');
  carrierControl('release', savedPeer);
  value.released = await until(() => {
    const state = carrierControl('state', savedPeer);
    return state.events.some(event => event.name === 'activation-return' && event.sequence > value.companionBefore.sequence) && state;
  }, 'actual activation returned');
  value.stillRetained = snapshot();
  value.retrySequence = value.stillRetained.lastSequence;
  run('input', 'key', 'f6');
  await pause(250);
  run('input', 'key', 'j');
  await until(() => eventAfter('refused-unavailable', value.retrySequence), 'refused actual row');
  await pause(400);
  value.after = snapshot();
  value.companionAfter = carrierControl('state', savedPeer);
  writeFileSync(new URL(`${variant}.json`, import.meta.url), JSON.stringify(value, null, 2) + '\n');
  if (variant === 'before-retry') {
    assert.throws(() => verifyRetirement(value), /refused selection must retry/);
    console.log('RED: the reviewed retirement cycle is reproduced by the actual companion and overlay.');
  } else {
    verifyRetirement(value);
    console.log('GREEN: a refused actual row retires the prior command without a new invocation.');
  }
}
}
