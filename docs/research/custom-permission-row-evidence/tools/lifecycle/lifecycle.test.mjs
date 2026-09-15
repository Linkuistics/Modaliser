import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PhaseWriter } from '../archive/archive.mjs';
import { inspectLifecycle } from './read.mjs';

export const code = { pid: 10, start: '100:1', bundle: 'com.microsoft.VSCode' };
export const candidate = { pid: 20, start: '100:2', bundle: 'com.modaliser' };
export const interval = { startMs: 100, endMs: 500, code, candidate, window: '1' };
export function fixture() {
  const rows = [
    { kind: 'start', ms: 0, mode: 'synthetic', initialTargets: [] },
    { kind: 'ready', ms: 0 },
    { kind: 'app-launch', ms: 10, identity: code },
    { kind: 'app-launch', ms: 20, identity: candidate },
    { kind: 'window-observer', ms: 30, identity: code },
    ...Array.from({ length: 7 }, (_, i) => ({ kind: 'sample', ms: i * 100, startedMs: i * 100,
      frontmostStartedMs: i * 100, frontmostCompletedMs: i * 100,
      frontmost: code, code, candidate, window: '1' })),
    { kind: 'end', ms: 600 },
  ].sort((a, b) => a.ms - b.ms);
  return rows.map((row, index) => ({ version: 1, session: 'test-session', seq: index + 1,
    wallMs: 100000 + row.ms, ...row }));
}
export function archive(root, rows, phase = 'measurement') {
  mkdirSync(root);
  const writer = new PhaseWriter(root, { phase, startMs: 0, capMs: 600,
    witnessAfterSequence: '0', deliveryAfterSequence: '0' });
  for (const row of rows) writer.append({ lifecycle: [row] }, { startedMs: row.ms, completedMs: row.ms });
  return writer.seal({ endedMs: 600, reason: 'completed' });
}
function check(rows, bounds = interval, phase = 'measurement') {
  const root = join(mkdtempSync(join(tmpdir(), 'lifecycle-')), 'case');
  const receipt = archive(root, rows, phase);
  return inspectLifecycle(join(root, phase), receipt, bounds);
}
test('continuous unchanged protected interval is consistent but never native qualification', () => {
  const result = check(fixture());
  assert.equal(result.lifecycleComplete, true, result.reason);
  assert.equal(result.nativeQualification, false);
});
for (const [name, mutate, reason] of [
  ['missing sequence', rows => rows.splice(7, 1), /sequence/],
  ['missing sample with renumbered stream', rows => {
    rows.splice(rows.findIndex(row => row.kind === 'sample' && row.ms === 300), 1);
    rows.forEach((row, i) => { row.seq = i + 1; });
  }, /sample gap/],
  ['departure and return between samples', rows => {
    rows.push({ ...rows[0], kind: 'deactivate', ms: 250, identity: code });
    rows.push({ ...rows[0], kind: 'activate', ms: 251, identity: code });
    rows.sort((a, b) => a.ms - b.ms).forEach((row, i) => { row.seq = i + 1; });
  }, /departure/],
  ['same PID replacement', rows => { rows.find(row => row.ms === 300).candidate = { ...candidate, start: '200:1' }; }, /candidate/],
  ['window replacement', rows => { rows.find(row => row.ms === 300).window = '2'; }, /window/],
  ['native window event between samples', rows => { Object.assign(rows.find(row => row.ms === 300), { kind: 'window-change' }); }, /window/],
  ['process exit during interval', rows => { Object.assign(rows.find(row => row.ms === 300), { kind: 'app-exit', identity: candidate }); }, /process/],
  ['native observer error', rows => { Object.assign(rows.find(row => row.ms === 300), { kind: 'error', reason: 'AX notification unsupported' }); }, /monitor error/],
  ['missing interval end', rows => { rows.splice(rows.findIndex(row => row.ms === 500)); }, /end coverage/],
  ['session replacement', rows => { rows[7].session = 'different'; }, /session/],
  ['already running before recorder', rows => { rows[0].initialTargets = [code]; }, /before target launches/],
  ['slow acquisition hidden by completion cadence', rows => {
    Object.assign(rows.find(row => row.kind === 'sample' && row.ms === 200),
      { startedMs: 101, frontmostStartedMs: 101, frontmostCompletedMs: 101 });
  }, /sample gap/],
  ['invalid acquisition timestamp', rows => { rows.find(row => row.kind === 'sample').startedMs = -1; }, /sample timing/],
]) test(name, () => {
  const rows = fixture(); mutate(rows);
  const result = check(rows);
  assert.equal(result.lifecycleComplete, false);
  assert.match(result.reason, reason);
});
test('empty or reversed protected interval refuses', () => {
  assert.equal(check(fixture(), { ...interval, endMs: 100 }).lifecycleComplete, false);
});
