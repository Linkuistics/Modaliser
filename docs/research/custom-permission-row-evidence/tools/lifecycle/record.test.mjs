import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { LifecycleRecorder } from './record.mjs';
import { inspectLifecycle } from './read.mjs';

const code = { pid: 10, start: '100:1', bundle: 'Code' };
const candidate = { pid: 20, start: '100:2', bundle: 'Modaliser' };
const root = () => join(mkdtempSync(join(tmpdir(), 'phase-recorder-')), 'lifecycle');
const plan = [
  { phase: 'setup', startMs: 0, capMs: 200 },
  { phase: 'measurement', startMs: 200, capMs: 500 },
  { phase: 'cleanup', startMs: 500, capMs: 800 },
];
const rows = () => [
  { kind: 'start', ms: 0, mode: 'synthetic', initialTargets: [] },
  { kind: 'ready', ms: 0 },
  { kind: 'app-launch', ms: 10, identity: code },
  { kind: 'app-launch', ms: 20, identity: candidate },
  { kind: 'window-observer', ms: 30, identity: code },
  ...[100, 200, 300, 400, 500, 600].map(ms => ({ kind: 'sample', ms, startedMs: ms,
    frontmostStartedMs: ms, frontmostCompletedMs: ms, code, candidate, frontmost: code, window: '1' })),
  { kind: 'end', ms: 700 },
].map((r, i) => ({ ...r, version: 1, seq: i + 1, session: 'record-test', wallMs: 10000 + r.ms }));

test('live recorder writes three independent phase archives consumed by the offline reader', () => {
  const out = root();
  const recorder = new LifecycleRecorder(out, plan);
  rows().forEach(row => recorder.append(row));
  const receipts = recorder.finish();
  const phases = plan.map((p, i) => ({ directory: join(out, p.phase), receipt: receipts[i] }));
  const result = inspectLifecycle(phases, undefined, { startMs: 200, endMs: 500, code, candidate, window: '1' });
  assert.equal(result.lifecycleComplete, true, result.reason);
  assert.equal(result.nativeQualification, false);
  assert.throws(() => new LifecycleRecorder(out, plan), /EEXIST/);
  assert.throws(() => recorder.finish(), /failed recorder/);
});
test('trailing data after end cannot publish a successful receipt root', () => {
  const out = root(); const recorder = new LifecycleRecorder(out, plan);
  rows().forEach(row => recorder.append(row));
  assert.throws(() => recorder.append({ seq: 99, ms: 701 }), /closed/);
  assert.throws(() => recorder.finish(), /failed recorder/);
  assert.equal(existsSync(join(out, 'receipts.json')), false);
});
test('missing end preserves incomplete prefix without publishing receipts', () => {
  const out = root(); const recorder = new LifecycleRecorder(out, plan);
  rows().slice(0, -1).forEach(row => recorder.append(row));
  assert.throws(() => recorder.finish(), /missing monitor end/);
  assert.equal(existsSync(join(out, 'receipts.json')), false);
});
test('cap overrun cannot be repaired by appending cleanup', () => {
  const recorder = new LifecycleRecorder(root(), plan);
  recorder.append(rows()[0]);
  assert.throws(() => recorder.append({ ...rows()[1], ms: 801 }), /cap/);
  assert.throws(() => recorder.append(rows()[1]), /closed/);
});
