// Freeze the reproducible trust/API disagreement already reached by preflight.
// This is a rejected-candidate diagnostic, not an authority qualification.
import assert from 'node:assert/strict';
import { existsSync, writeFileSync } from 'node:fs';
import { run } from './drive.mjs';
import { control, pause } from './control.mjs';
import { capture } from './capture.mjs';
import { stimulus } from './cohort.mjs';
import { until } from './authority.mjs';
const root = new URL('.', import.meta.url);
const path = new URL('final-observation.json', root);
assert(!existsSync(path));
const result = { started: new Date().toISOString(), samples: [], input: {},
  initialState: 'Actual Accessibility denial and held queued publication carried from preflight; no authority is reset to create this diagnostic.' };
const save = () => writeFileSync(path, JSON.stringify(result, null, 2) + '\n');
save();
async function sample(name) {
  await control('permission-sample'); await control('keyboard-sample');
  const value = await capture('final-observation-' + name);
  result.samples.push(value.sample); save(); return value;
}
async function keys(name) {
  const input = result.input[name] = []; save();
  for (const key of ['q', 'down', 'x', 'up']) {
    const action = { key, started: new Date().toISOString() }; input.push(action); save();
    action.down = run('input', 'key-down', key); save(); await pause(120);
    action.up = run('input', 'key-up', key); save(); await pause(700);
    action.ended = new Date().toISOString(); save();
  }
}
const denied = await sample('denied-before');
const probe = denied.host.events.findLast(e => e.name === 'permission-sample');
assert(probe.trustedBefore && probe.trustedAfter && probe.axError === -25211, 'reproduce the actual contradictory native observations');
assert(!denied.host.ready && denied.host.bindingWanted && denied.host.bindingRunning);
assert(denied.host.lifetime.held.includes('source-publication'));
await keys('denied'); await sample('denied-after');
await control('release', { stage: 'source-publication' });
const stale = await sample('stale-ready');
assert(stale.host.ready, 'this candidate incorrectly publishes readiness while AX access is disabled');
result.on = stimulus('on'); save(); await pause(700);
await sample('restored-before'); await keys('restored'); await sample('restored-after');
// Actual application departure, distinct from permission-first cancellation.
await control('depart-app');
await until(h => !h.ready && h.lifetime.held.includes('source-return'), 'source wrapper remains retained at its actual return seam');
result.departed = await control('snapshot'); save();
await control('release', { stage: 'source-return' });
await until(h => !h.bindingRunning && !h.watching && !h.axWatching, 'source and subscriptions drain after actual wrapper return');
result.drained = await control('snapshot');
result.ended = new Date().toISOString(); save();
console.log('Captured trust/API disagreement, stale publication, denied/restored input, and actual-departure drain. Candidate remains rejected.');
