import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { run } from './drive.mjs';
import { control, snapshot, pause } from './control.mjs';
import { read, carrierControl } from './guest.mjs';
import { until } from './ui.mjs';

const [arm, stage] = process.argv.slice(2);
assert(['inherited', 'candidate'].includes(arm));
assert(['native-queue', 'parked'].includes(stage));
const result = { arm, stage, samples: {} };
const lifetime = () => JSON.parse(read('/tmp/k153-lifetime.json'));
const sample = label => result.samples[label] = { host: snapshot(), lifetime: lifetime(), peer: carrierControl('snapshot') };
const dead = () => lifetime().events.some(e => e.name === 'controller-deinit');
const press = async key => { run('input', 'key-down', key); await pause(120); run('input', 'key-up', key); await pause(150); };
try {
  assert(snapshot().ready, 'begin with an explicitly acquired source');
  assert(!dead(), 'a fresh controller process is required');
  if (stage === 'native-queue') await control('hold', { stage });
  else carrierControl('hold-command');
  run('input', 'click', '759', '141'); await pause(200);
  await press('escape');
  const start = sample('start');
  await press('f6'); await press('h');
  await until(() => stage === 'native-queue' ? snapshot().lifetime.held.includes(stage) : carrierControl('snapshot').commandHeld, 'owned pending work');
  sample('held');
  await control('dispose');
  if (stage === 'parked') await until(() => snapshot().events.some(e => e.seq > start.host.lastSequence && e.name === 'parked'), 'parked after disposal');
  await until(() => !snapshot().bindingRunning, 'acquisition returned independently');
  await control('release-owner');
  await pause(300);
  const released = sample('registration-released');
  result.prematureControllerRelease = dead();
  if (arm === 'inherited') assert(result.prematureControllerRelease, 'inherited weak routes must expose premature controller release');
  else assert(!result.prematureControllerRelease, 'one strong owner must retain outstanding work');
  assert.equal(released.host.retained, 1);
  assert(released.host.watching);
  if (arm === 'candidate') run('screen', 'capture', '-o', new URL(`${arm}-owner-${stage}-feedback.png`, import.meta.url).pathname);
  // Replacement requests may clean up, but may not create another owner yet.
  await press('f6'); await pause(1300);
  const refused = sample('replacement-refused');
  if (arm === 'candidate') {
    assert.equal(refused.host.retained, 1);
    assert(refused.host.watching && !dead());
    assert(refused.lifetime.events.some(e => e.name === 'replacement-refused'));
    assert.equal(refused.lifetime.events.filter(e => e.name === 'owner-installed').length, 1);
  }
  if (stage === 'native-queue') {
    const path = new URL('release-native-queue.txt', import.meta.url);
    writeFileSync(path, stage);
    run('file', 'upload', path.pathname, '/tmp/k153-release.json');
    await until(() => !lifetime().held.includes(stage), 'queued native job resumed');
  } else {
    carrierControl('release-command');
    await until(() => !carrierControl('snapshot').commandHeld, 'actual navigation returned');
  }
  await pause(200);
  const returned = sample('call-returned');
  if (arm === 'candidate') {
    if (stage === 'parked') {
      assert(!dead(), 'return alone does not retire parked cleanup');
      await press('escape'); await press('f6');
    }
    await until(dead, 'controller retires after actual cleanup');
    const retired = sample('controller-retired');
    assert.equal(retired.host.retained, 0);
    assert(!retired.host.bindingRunning && !retired.host.watching);
    assert.equal(retired.host.feedback, null);
    assert(retired.host.events.some(e => e.name === 'result-disposed'));
    // Instrument commands belong to the old controller. Do not replay its
    // release-owner file when the real listing installs a fresh registration.
    const emptyCommand = new URL('replacement-command.json', import.meta.url);
    writeFileSync(emptyCommand, '{}\n');
    run('file', 'upload', emptyCommand.pathname, '/tmp/k141-command.json');
    await press('escape'); await press('f6');
    await until(() => snapshot().ready, 'fresh registration after retirement');
    const replacement = sample('replacement-ready');
    assert.equal(replacement.lifetime.events.filter(e => e.name === 'owner-installed').length, 2);
  } else {
    assert.equal(returned.host.retained, 1, 'released controller cannot report retirement');
  }
  await press('escape');
  console.log(JSON.stringify({ arm, stage, prematureControllerRelease: result.prematureControllerRelease }));
} finally {
  writeFileSync(new URL(`${arm}-owner-${stage}.json`, import.meta.url), JSON.stringify(result, null, 2) + '\n');
}
