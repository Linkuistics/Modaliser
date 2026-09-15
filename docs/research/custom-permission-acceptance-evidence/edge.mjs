// No deliberate settling delay between the real permission-switch return and
// the first key. This bounds the observed transition, not all OS schedules.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { run } from './drive.mjs';
import { control, pause } from './control.mjs';
import { capture } from './capture.mjs';
import { press } from './layout-trial.mjs';
import { stimulus } from './cohort.mjs';
import { consent } from './consent.mjs';
const root = new URL('.', import.meta.url);
export async function edge(label, permission = 'accessibility') {
  assert(/^[a-z-]+$/.test(label));
  assert(['accessibility', 'listen'].includes(permission));
  assert(!existsSync(new URL(label + '-edge.json', root)));
  const attemptPath = new URL(label + '-attempt.json', root);
  assert(!existsSync(attemptPath), 'never reuse an attempted label');
  const value = { label, permission, input: [] };
  const attempt = { label, started: new Date().toISOString(), status: 'running', evidence: value };
  const save = () => writeFileSync(attemptPath, JSON.stringify(attempt, null, 2) + '\n');
  const phase = name => { attempt.phase = name; save(); };
  const changePermission = mode => {
    const receipt = {started: new Date().toISOString()};
    value[mode + 'Host'] = receipt; save();
    const result = stimulus(mode, permission, response => {
      value[mode + 'Response'] = response; save();
    });
    receipt.ended = new Date().toISOString(); save();
    return result;
  };
  phase('focus');
  try {
    await press('f8');
    value.consent = JSON.parse(readFileSync(new URL(label + '-permissions.json', root)));
    value.permissionBefore = (await control('permission-state')).events.findLast(row => row.name === 'permission-state');
    value.beforeKeyboard = (await control('keyboard-sample')).events.findLast(row => row.name === 'keyboard-sample');
    const before = await capture(label + '-edge-before');
    phase('permission-off');
    value.off = changePermission('off');
    phase('physical-input');
    for (const key of ['q', 'down', 'x', 'up']) {
      const action = { key, started: new Date().toISOString(), downEntered: new Date().toISOString() };
      value.input.push(action); save();
      action.down = run('input', 'key-down', key); save(); await pause(120);
      action.upEntered = new Date().toISOString(); save();
      action.up = run('input', 'key-up', key); save(); await pause(300);
      action.ended = new Date().toISOString(); save();
    }
    phase('observe-denial');
    value.observation = (await control('permission-sample')).events.findLast(row => row.name === 'permission-sample'); save();
    value.afterKeyboard = (await control('keyboard-sample')).events.findLast(row => row.name === 'keyboard-sample'); save();
    const after = await capture(label + '-edge-after');
    // Diagnose both permission classes after the measured input interval.
    // Settings deep-link pane reuse was not reliable class evidence in setup.
    phase('inspect-consent-after-input');
    value.consentAfter = await consent(); save();
    phase('permission-on');
    value.on = changePermission('on'); save(); await pause(600);
    value.restoration = await control('permission-state');
    value.permissionRestored = value.restoration.events.findLast(row => row.name === 'permission-state'); save();
    writeFileSync(new URL(label + '-edge.json', root), JSON.stringify(value, null, 2) + '\n');
    const output = { label, permission, permissionBefore: value.permissionBefore, observation: value.observation,
      input: after.terminal.slice(before.terminal.length), consentAfter: value.consentAfter, permissionRestored: value.permissionRestored };
    attempt.status = 'complete'; attempt.ended = new Date().toISOString(); phase('recorded');
    console.log(JSON.stringify(output));
    return output;
  } catch (error) {
    attempt.status = 'failed'; attempt.ended = new Date().toISOString(); attempt.error = String(error); save();
    throw error;
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await edge(process.argv[2] ?? 'final', process.argv[3] ?? 'accessibility');
