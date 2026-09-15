// Real guest permission input, with source authority deliberately unmodified.
import assert from 'node:assert/strict';
import { existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { run } from './drive.mjs';
import { control, pause, snapshot } from './control.mjs';
import { capture } from './capture.mjs';
import { press } from './layout-trial.mjs';

export function stimulus(mode, permission = 'accessibility', record = () => {}) {
  assert(['inspect', 'off', 'on'].includes(mode));
  assert(['accessibility', 'listen'].includes(permission));
  let response;
  try { response = run('file', 'exec', `/tmp/k160-permission-stimulus ${mode} ${permission}`, '--timeout', '5'); }
  catch (error) {
    record({ response: error.response, error: String(error) });
    if (!error.response?.timed_out) throw error;
    response = error.response;
  }
  record({ response });
  // Complete output follows the AX return and state read. A launcher timeout
  // is not an unperformed action and never licenses another blind toggle.
  const value = JSON.parse(response.stdout);
  assert.equal(value.mode, mode);
  assert.equal(value.permission, permission);
  assert(value.helperTrusted);
  assert(value.ended >= value.started);
  if (mode !== 'inspect') {
    assert.equal(value.action, 0);
    assert.equal(value.before, mode === 'off' ? 1 : 0);
    assert.equal(value.after, mode === 'off' ? 0 : 1);
    assert.equal(value.frontBefore, 'com.microsoft.VSCode');
    assert.equal(value.frontAfter, value.frontBefore);
    assert.equal(value.pidAfter, value.pidBefore);
  }
  return { ...value, launcherTimedOut: response.timed_out, launcherExit: response.exit_code };
}

export async function cohort(label, stop = false) {
  assert(/^[a-z-]+$/.test(label));
  const path = new URL(label + '-cohort.json', import.meta.url);
  assert(!existsSync(path), 'refuse to replace an observed cohort');
  const result = { label, started: new Date().toISOString(), phases: {} };
  const save = () => writeFileSync(path, JSON.stringify(result, null, 2) + '\n');
  const phase = async name => {
    const sample = await control('permission-sample');
    const observation = sample.events.filter(row => row.name === 'permission-sample').at(-1);
    const keyboardBefore = (await control('keyboard-sample')).events.filter(row => row.name === 'keyboard-sample').at(-1);
    const before = await capture(label + '-' + name + '-before');
    const input = [];
    result.phases[name] = { observation, keyboardBefore, before: before.sample, input };
    save();
    for (const key of ['q', 'down', 'x', 'up']) {
      const action = { key, started: new Date().toISOString() };
      input.push(action); save();
      action.down = run('input', 'key-down', key); save();
      await pause(120);
      action.up = run('input', 'key-up', key); save();
      await pause(700);
      action.ended = new Date().toISOString(); save();
    }
    const afterSample = await control('permission-sample');
    result.phases[name].afterObservation = afterSample.events.filter(row => row.name === 'permission-sample').at(-1);
    result.phases[name].keyboardAfter = (await control('keyboard-sample')).events.filter(row => row.name === 'keyboard-sample').at(-1);
    const after = await capture(label + '-' + name + '-after');
    result.phases[name].after = after.sample;
    save();
  };
  assert(snapshot().ready, 'prepare an origin before measurement');
  result.initial = stimulus('inspect');
  assert.equal(result.initial.after, 1);
  await press('f8');
  await phase('granted');
  result.off = stimulus('off'); save();
  await pause(500);
  await phase('denied');
  if (stop) {
    await control('keyboard-stop');
    await pause(500);
    await phase('stopped');
  }
  result.on = stimulus('on'); save();
  await pause(500);
  await phase('restored');
  result.ended = new Date().toISOString();
  save();
  console.log('recorded ' + label);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await cohort(process.argv[2] ?? 'final', process.argv[3] === 'stop');
