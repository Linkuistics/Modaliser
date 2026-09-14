// Offline fault injection; every possible guest action is replaced by a throw.
// Run with node --experimental-test-module-mocks attempt-check.mjs.
import assert from 'node:assert/strict';
import { mock } from 'node:test';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
const root = new URL('.', import.meta.url);
const label = 'oracle-failed-attempt';
const path = new URL(label + '-attempt.json', root);
if (existsSync(path)) rmSync(path); // Only this deliberately synthetic oracle record.
const actions = readFileSync(new URL('actions.jsonl', root));
let failFocus = true;
mock.module(new URL('drive.mjs', root), { exports: { run: (...args) => {
  if (args.join(' ') === 'input key-down q') return { ok: true, key: 'q' };
  if (args.join(' ') === 'input key-up q') throw new Error('deliberate offline keyup failure');
  throw new Error('guest action forbidden in oracle check');
} } });
mock.module(new URL('layout-trial.mjs', root), { exports: { press: async () => { if (failFocus) throw new Error('deliberate offline focus failure'); } } });
mock.module(new URL('control.mjs', root), { exports: { control: async () => ({ events: [] }), pause: async () => {} } });
mock.module(new URL('capture.mjs', root), { exports: { capture: async () => ({ terminal: '' }) } });
mock.module(new URL('permissions.mjs', root), { exports: { pane: async () => { throw new Error('unexpected later phase'); } } });
mock.module(new URL('cohort.mjs', root), { exports: { stimulus: (mode, permission, record) => { const value = { mode, permission, before: 1, after: 0, action: 0 }; record({ response: value }); return value; } } });
const { edge } = await import('./edge.mjs');
await assert.rejects(edge(label), /deliberate offline focus failure/);
const attempt = JSON.parse(readFileSync(path));
assert.equal(attempt.status, 'failed');
assert.equal(attempt.phase, 'focus');
assert(attempt.started && attempt.ended && attempt.error);
await assert.rejects(edge(label), /never reuse an attempted label/);
assert.deepEqual(readFileSync(new URL('actions.jsonl', root)), actions, 'no guest action occurred');
const keyLabel = 'oracle-keyup-failure';
const keyPath = new URL(keyLabel + '-attempt.json', root);
if (existsSync(keyPath)) rmSync(keyPath);
const consentPath = new URL(keyLabel + '-permissions.json', root);
writeFileSync(consentPath, '{}');
failFocus = false;
try { await assert.rejects(edge(keyLabel), /deliberate offline keyup failure/); }
finally { rmSync(consentPath); }
const partial = JSON.parse(readFileSync(keyPath));
assert.equal(partial.status, 'failed');
assert.equal(partial.evidence.off.after, 0);
assert.equal(partial.evidence.offResponse.response.action, 0);
assert.deepEqual(partial.evidence.input.map(row => row.key), ['q']);
assert(partial.evidence.input[0].down.ok && partial.evidence.input[0].upEntered);
assert.equal(partial.evidence.input[0].up, undefined);
assert.deepEqual(readFileSync(new URL('actions.jsonl', root)), actions);
writeFileSync(new URL('attempt-check.json', root), JSON.stringify({ passed: true, retainedFailure: attempt, partialKeyFailure: partial, reusedLabelRejected: true, guestActions: 0 }, null, 2) + '\n');
console.log('failed focus and partial keyup attempts retained; reuse rejected; zero guest actions');
