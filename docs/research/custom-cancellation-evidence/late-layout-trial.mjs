import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { snapshot, control } from './control.mjs';
import { parts, carrierControl } from './guest.mjs';
import { trigger } from './matrix-trigger.mjs';
import { until } from './ui.mjs';
const expected = process.argv[2];
assert(['open', 'sealed'].includes(expected));
const result = { expected, samples: {} };
const peer = snapshot().boundPeer;
const remote = action => carrierControl(action, peer);
const sample = key => result.samples[key] = { host: snapshot(), peer: remote('snapshot') };
try {
  assert(snapshot().ready && snapshot().retained === 0);
  result.parts = parts(peer);
  const image = result.parts.result.editors.find(row => row.label === 'focus.svg').token;
  sample('start');
  remote('hold-hook');
  const triggered = await trigger('hook-held', [], peer, { lateLayout: true, token: image });
  await control('admit', { peer, token: image });
  result.trigger = await triggered();
  await until(() => snapshot().retained === 0, 'invocation retired');
  const retired = sample('retired');
  assert.equal(retired.peer.layoutHeld, expected === 'open');
  if (expected === 'open') {
    assert(result.trigger.late.peer.layoutHeld);
    remote('release-layout');
    await until(() => !remote('snapshot').layoutHeld, 'late response wrapper returned');
  } else {
    assert.deepEqual(result.trigger.late.reply, { op: 'refused' });
    assert(!result.trigger.late.peer.layoutHeld);
  }
  sample('released');
  await control('dispose');
  await until(() => !snapshot().watching && !snapshot().bindingRunning, 'source cleanup');
  sample('disposed');
  result.passed = true;
  console.log(expected === 'open' ? 'COUNTEREXAMPLE: normal hook return admits a new unowned layout read.' : 'Finishing hook refuses late layout requests before they start.');
} finally {
  writeFileSync(new URL('late-layout-' + expected + '.json', import.meta.url), JSON.stringify(result, null, 2) + '\n');
}
