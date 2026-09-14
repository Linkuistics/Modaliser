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
const root = new URL('.', import.meta.url);
export async function edge(label, permission = 'accessibility') {
  assert(/^[a-z-]+$/.test(label));
  assert(['accessibility', 'listen'].includes(permission));
  assert(!existsSync(new URL(label + '-edge.json', root)));
  const attemptPath = new URL(label + '-attempt.json', root);
  assert(!existsSync(attemptPath), 'never reuse an attempted label');
  const attempt = { label, started: new Date().toISOString(), status: 'running' };
  const phase = name => {
    attempt.phase = name;
    writeFileSync(attemptPath, JSON.stringify(attempt, null, 2) + '\n');
  };
  phase('focus');
  try {
  await press('f8');
  const permissionBefore = (await control('permission-state')).events.findLast(row => row.name === 'permission-state');
  const beforeKeyboard = (await control('keyboard-sample')).events.findLast(row => row.name === 'keyboard-sample');
  const before = await capture(label + '-edge-before');
  phase('permission-off');
  const off = stimulus('off', permission);
  phase('physical-input');
  const input = [];
  for (const key of ['q', 'down', 'x', 'up']) {
    const action = { key, started: new Date().toISOString() };
    action.down = run('input', 'key-down', key); await pause(120);
    action.up = run('input', 'key-up', key); await pause(300);
    action.ended = new Date().toISOString(); input.push(action);
  }
  phase('observe-denial');
  const sample = await control('permission-sample');
  const observation = sample.events.findLast(row => row.name === 'permission-sample');
  const afterKeyboard = (await control('keyboard-sample')).events.findLast(row => row.name === 'keyboard-sample');
  const after = await capture(label + '-edge-after');
  phase('permission-on');
  const on = stimulus('on', permission); await pause(600);
  const permissionRestored = (await control('permission-state')).events.findLast(row => row.name === 'permission-state');
  const value = { label, permission, permissionBefore, permissionRestored,
    off, on, beforeKeyboard, afterKeyboard, observation, input };
  writeFileSync(new URL(label + '-edge.json', root), JSON.stringify(value, null, 2) + '\n');
  const output = { label, permission, permissionBefore, observation,
    input: after.terminal.slice(before.terminal.length), permissionRestored };
  attempt.status = 'complete';
  attempt.ended = new Date().toISOString();
  phase('verified-observation');
  console.log(JSON.stringify(output));
  return output;
  } catch (error) {
    attempt.status = 'failed';
    attempt.ended = new Date().toISOString();
    attempt.error = String(error);
    writeFileSync(attemptPath, JSON.stringify(attempt, null, 2) + '\n');
    throw error;
  }
}
export function verifyEdge(label) {
  const read = name => JSON.parse(readFileSync(new URL(name + '.json', root)));
  const result = read(label + '-edge'), before = read(label + '-edge-before-state'), after = read(label + '-edge-after-state');
  const document = state => state.runtime.results.flatMap(row => row.entries.map(entry => entry.result.result?.value)).find(value => value?.url?.endsWith('/workbench.html'));
  for (const state of [before, after]) {
    const doc = document(state);
    assert(doc.focused && doc.active.tag === 'TEXTAREA' && doc.active.classes.includes('xterm-helper-textarea'));
    assert(state.tabs.focused && state.host.error === null && state.host.dropped === 0);
    assert.equal(state.host.events.find(row => row.name === 'boot').pid, result.observation.process);
  }
  for (const [sample, state] of [[result.beforeKeyboard, before], [result.afterKeyboard, after]]) assert.deepEqual(state.host.events.find(row => row.name === 'keyboard-sample' && row.id === sample.id), sample);
  assert.deepEqual(after.host.events.find(row => row.name === 'permission-sample' && row.id === result.observation.id), result.observation);
  assert.equal(result.observation.trustedAfter, false);
  assert.equal(result.observation.axError, -25211);
  assert.equal(result.off.frontBefore, 'com.microsoft.VSCode');
  assert.equal(result.off.frontAfter, result.off.frontBefore);
  assert.equal(result.off.pidBefore, result.off.pidAfter);
  assert.equal(result.observation.targetPID, result.off.pidBefore);
  assert.equal(result.observation.frontPID, result.off.pidBefore);
  assert.notEqual(before.publication, after.publication);
  assert.equal(before.runtime.sample, before.publication);
  assert.equal(after.runtime.sample, after.publication);
  assert.deepEqual(result.input.map(row => row.key), ['q', 'down', 'x', 'up']);
  for (const action of result.input) assert(action.down.ok && action.up.ok && action.down.key === action.key && action.up.key === action.key && Date.parse(action.ended) > Date.parse(action.started));
  const events = result.afterKeyboard.probe.events.filter(row => row.seq > result.beforeKeyboard.probe.lastSequence);
  assert.equal(events.length, result.afterKeyboard.probe.lastSequence - result.beforeKeyboard.probe.lastSequence);
  assert(after.terminal.startsWith(before.terminal));
  const rows = after.terminal.slice(before.terminal.length).trim().split('\n').filter(Boolean).map(JSON.parse);
  assert(rows.every(row => row.time > document(before).time));
  const keys = rows.map(row => row.text).join('');
  const loss = events.find(row => row.stage === 'permission-suspended');
  assert(loss && !loss.trusted && !loss.enabled);
  assert(loss.time >= result.off.actionReturned && result.observation.started > loss.time);
  const value = { label, input: keys, lossAfterSwitchReturn: loss.time - result.off.actionReturned, tapStages: events.map(row => row.stage), passed: keys === 'q\x1b[Bx\x1b[A' };
  writeFileSync(new URL(label + '-edge-check.json', root), JSON.stringify(value, null, 2) + '\n');
  // Always retain a transition loss. A failed edge is a qualification limit,
  // never a reason to replace the observation with a later settled run.
  return value;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === 'verify') console.log(JSON.stringify(verifyEdge(process.argv[3])));
  else await edge(process.argv[2] ?? 'final', process.argv[3] ?? 'accessibility');
}
