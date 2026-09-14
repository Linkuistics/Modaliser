// Counterexample: a preparation wrapper remains live after both peers retire it.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { snapshot, control, pause } from './control.mjs';
import { parts, carrierControl } from './guest.mjs';
import { trigger } from './matrix-trigger.mjs';
import { until } from './ui.mjs';
const result = { samples: {} };
const peer = snapshot().boundPeer;
const remote = action => carrierControl(action, peer);
const sample = key => result.samples[key] = { host: snapshot(), peer: remote('snapshot') };
try {
  assert(snapshot().ready && snapshot().retained === 0);
  result.parts = parts(peer);
  const image = result.parts.result.editors.find(row => row.label === 'focus.svg').token;
  sample('start');
  remote('hold-layout');
  const triggered = await trigger('layout-held', [{ op: 'revoke' }], peer);
  await control('admit', { peer, token: image });
  result.trigger = await triggered();
  await until(() => snapshot().retained === 0, 'inherited carrier retired while layout wrapper remains held');
  const pending = sample('premature-retirement');
  assert(pending.peer.layoutHeld);
  assert.equal(pending.host.retained, 0);
  assert(pending.peer.events.some(event => event.name === 'activation-return'));
  await pause(1200);
  assert(sample('still-held').peer.layoutHeld);
  remote('release-layout');
  await until(() => !remote('snapshot').layoutHeld, 'actual layout wrapper returned');
  sample('released');
  await control('dispose');
  await until(() => !snapshot().watching && !snapshot().bindingRunning, 'source cleanup');
  sample('disposed');
  result.counterexample = true;
  console.log('COUNTEREXAMPLE: layout wrapper is pending after host and peer retire the invocation.');
} finally {
  writeFileSync(new URL('detached-layout-counterexample.json', import.meta.url), JSON.stringify(result, null, 2) + '\n');
}
