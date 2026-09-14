import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { run } from './drive.mjs';
import { control, snapshot, pause } from './control.mjs';
import { read } from './guest.mjs';
import { until } from './ui.mjs';

const mode = process.argv[2];
assert(['deferred', 'synchronous'].includes(mode));
const result = { mode, samples: {} };
const life = () => JSON.parse(read('/tmp/k153-lifetime.json'));
const dead = () => life().events.some(e => e.name === 'controller-deinit');
const sample = label => result.samples[label] = { host: snapshot(), lifetime: life() };
const count = value => value.host.lifetime.counters['source-enable'] ?? 0;
const press = async key => { run('input', 'key', key); await pause(150); };
try {
  assert(snapshot().ready && !dead(), 'fresh ready controller required');
  await control('revoke');
  await until(() => !snapshot().bindingRunning, 'old source returned');
  await control('registration-deferred', { value: mode === 'deferred' });
  for (const stage of ['source-reply', 'source-return', 'registration-cleanup']) await control('hold', { stage });
  await press('escape'); await press('f6');
  await until(() => snapshot().lifetime.held.includes('source-reply'), 'bound reply held');
  sample('reply-held');
  // Remove the actual strong registration property. Its ARC destructor is also
  // the path used when NativeLibrary itself releases its stored properties.
  await control('release-owner');
  await until(() => snapshot().lifetime.held.includes('registration-cleanup'), 'queued destructor cleanup held');
  const released = sample('registration-released');
  assert(!dead() && released.host.bindingRunning && released.host.watching);
  assert.equal(released.host.disposed, mode === 'synchronous');
  await control('release', { stage: 'source-reply' });
  if (mode === 'deferred') {
    await until(() => (snapshot().lifetime.counters['source-enable'] ?? 0) > count(released), 'broken destructor begins enabling after release');
  } else {
    await until(() => snapshot().lifetime.held.includes('source-return'), 'cancelled reply reaches held return');
  }
  const returnedReply = sample('reply-returned');
  result.enablesAfterRegistrationRelease = count(returnedReply) - count(released);
  assert.equal(result.enablesAfterRegistrationRelease, mode === 'deferred' ? 1 : 0);
  assert(returnedReply.host.lifetime.held.includes('registration-cleanup'));
  assert(!dead() && returnedReply.host.bindingRunning && returnedReply.host.watching);
  await control('release', { stage: 'registration-cleanup' });
  await until(() => snapshot().lifetime.held.includes('source-return'), 'source return remains independently held');
  const returning = sample('return-held');
  assert(returning.host.disposed && returning.host.watching && !dead());
  await control('release', { stage: 'source-return' });
  await until(dead, 'registration owner retires after actual worker return');
  const retired = sample('retired');
  assert(!retired.host.watching && !retired.host.bindingRunning && retired.host.retained === 0);
  await press('escape'); await press('f6');
  await until(() => snapshot().ready, 'explicit replacement registration');
  sample('replacement-ready');
  await control('registration-deferred', { value: false });
  await press('escape');
  console.log(JSON.stringify({ mode, enablesAfterRegistrationRelease: result.enablesAfterRegistrationRelease }));
} finally {
  writeFileSync(new URL(`registration-${mode}.json`, import.meta.url), JSON.stringify(result, null, 2) + '\n');
}
