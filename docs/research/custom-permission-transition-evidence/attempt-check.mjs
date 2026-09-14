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
mock.module(new URL('drive.mjs', root), { namedExports: { run: () => { throw new Error('guest action forbidden in oracle check'); } } });
mock.module(new URL('layout-trial.mjs', root), { namedExports: { press: async () => { throw new Error('deliberate offline focus failure'); } } });
const { edge } = await import('./edge.mjs');
await assert.rejects(edge(label), /deliberate offline focus failure/);
const attempt = JSON.parse(readFileSync(path));
assert.equal(attempt.status, 'failed');
assert.equal(attempt.phase, 'focus');
assert(attempt.started && attempt.ended && attempt.error);
await assert.rejects(edge(label), /never reuse an attempted label/);
assert.deepEqual(readFileSync(new URL('actions.jsonl', root)), actions, 'no guest action occurred');
writeFileSync(new URL('attempt-check.json', root), JSON.stringify({ passed: true, retainedFailure: attempt, reusedLabelRejected: true, guestActions: 0 }, null, 2) + '\n');
console.log('failed attempt retained; reuse rejected; zero guest actions');
