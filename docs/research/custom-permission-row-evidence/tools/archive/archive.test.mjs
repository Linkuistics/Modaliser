import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { PhaseWriter, readPhase, checkWorkerInterval } from './archive.mjs';

const fixture = JSON.parse(readFileSync(new URL('./fixture.json', import.meta.url)));
const fresh = () => mkdtempSync(join(tmpdir(), 'row-archive-'));
const config = phase => ({ phase, startMs: 1000, capMs: 2000,
  witnessAfterSequence: '0', deliveryAfterSequence: '0' });
const copy = value => structuredClone(value);

test('exclusive phase writer round trips full snapshots and seals references only', () => {
  const root = fresh(), writer = new PhaseWriter(root, config('measurement'));
  writer.append(fixture, { startedMs: 1100, completedMs: 1200 });
  const receipt = writer.seal({ endedMs: 2000, reason: 'deadline' });
  const phase = readPhase(join(root, 'measurement'), receipt);
  assert.equal(phase.sealed, true);
  assert.deepEqual(phase.snapshots, [fixture]);
  assert.equal(checkWorkerInterval(phase).workerComplete, true);
  assert.equal(checkWorkerInterval(phase).causalWitness.passed, true);
  assert.equal(checkWorkerInterval(phase).nativeQualification, false);
  assert.throws(() => new PhaseWriter(root, config('measurement')), /EEXIST/);
  assert.throws(() => writer.append(fixture, { startedMs: 1500, completedMs: 1600 }), /closed/);
  assert.throws(() => writer.seal({ endedMs: 2000, reason: 'deadline' }), /closed/);
  assert(!readFileSync(join(root, 'measurement', 'seal.json'), 'utf8').includes('permissionWitness'));
});

test('errors preserve the prefix and cannot accept a later cleanup snapshot', () => {
  const root = fresh(), writer = new PhaseWriter(root, config('measurement'));
  writer.append(fixture, { startedMs: 1100, completedMs: 1200 });
  assert.throws(() => writer.append(fixture, { startedMs: 2100, completedMs: 2200 }), /cap/);
  const phase = readPhase(join(root, 'measurement'));
  assert.equal(phase.sealed, false);
  assert.deepEqual(phase.snapshots, [fixture]);
  assert.equal(checkWorkerInterval(phase).workerComplete, false);
  assert.throws(() => writer.append(fixture, { startedMs: 1300, completedMs: 1400 }), /closed/);
  assert.throws(() => writer.seal({ endedMs: 2000, reason: 'deadline' }), /closed/);
});

test('each phase owns a separate archive and cannot substitute another seal', () => {
  const root = fresh(), receipts = {};
  for (const phase of ['setup', 'measurement', 'cleanup']) {
    const writer = new PhaseWriter(root, config(phase));
    writer.append(fixture, { startedMs: 1100, completedMs: 1200 });
    receipts[phase] = writer.seal({ endedMs: 2000, reason: 'completed' });
  }
  assert.throws(() => readPhase(join(root, 'measurement'), receipts.cleanup), /length|identity/);
  assert.throws(() => new PhaseWriter(root, config('../escape')), /phase/);
});

test('unlisted, missing and changed snapshots cannot be hidden by a successful seal', () => {
  for (const mutation of ['extra', 'missing', 'changed']) {
    const root = fresh(), writer = new PhaseWriter(root, config('measurement'));
    writer.append(fixture, { startedMs: 1100, completedMs: 1200 });
    const receipt = writer.seal({ endedMs: 2000, reason: 'deadline' });
    const dir = join(root, 'measurement');
    const file = readdirSync(dir).find(name => name.endsWith('.json.gz'));
    if (mutation === 'extra') writeFileSync(join(dir, 'extra.json.gz'), 'tail');
    if (mutation === 'missing') unlinkSync(join(dir, file));
    if (mutation === 'changed') writeFileSync(join(dir, file), 'corrupt');
    assert.throws(() => readPhase(dir, receipt));
  }
});

test('complete worker checks retain occupied, unmatched and export-skew tails after a good pair', () => {
  const base = copy(fixture);
  // Synthetic continuing worker: the retained control's final stop would make
  // the tail reject for restart-after-stop before testing occupied ownership.
  assert.equal(base.permissionWitness.events.pop().stage, 'worker-stopped');
  base.permissionWitness.lastSequence = base.permissionWitness.events.at(-1).seq;
  const phase = snapshots => ({ sealed: true, config: config('measurement'), snapshots });
  for (const kind of ['occupied', 'skew', 'unmatched']) {
    const tail = copy(base);
    if (kind === 'occupied') {
      const raw = tail.permissionWitness;
      raw.events.push({ stage: 'observation-start', observation: '3', revision: '1',
        seq: String(BigInt(raw.lastSequence) + 1n) });
      raw.lastSequence = raw.events.at(-1).seq;
    } else {
      const causal = tail.denialDelivery;
      const delivery = copy(causal.events[0]);
      delivery.seq = '3'; delivery.observation = '3';
      causal.events.push(delivery); causal.lastSequence = '3';
      if (kind === 'skew') {
        causal.events.push({ ...copy(causal.events[1]), seq: '4', observation: '3' });
        causal.lastSequence = '4';
      }
    }
    const result = checkWorkerInterval(phase([base, tail]));
    assert.equal(result.workerComplete, false, kind);
    assert.match(result.workerReason, /occupied|finish|return/);
    assert.equal(result.nativeQualification, false);
  }
});

test('both stream overlaps reject conflicts, gaps, missing prefix and backwards exports', () => {
  for (const key of ['permissionWitness', 'denialDelivery']) {
    for (const kind of ['conflict', 'gap', 'backwards', 'oversized']) {
      const tail = copy(fixture), stream = tail[key];
      if (kind === 'conflict') stream.events[0].time += 1;
      if (kind === 'gap') stream.events.splice(1, 1);
      if (kind === 'backwards') { stream.events.pop(); stream.lastSequence = String(BigInt(stream.lastSequence) - 1n); }
      if (kind === 'oversized') stream.events = Array(513).fill(stream.events[0]);
      const result = checkWorkerInterval({ sealed: true, config: config('measurement'), snapshots: [fixture, tail] });
      assert.equal(result.workerComplete, false, key + kind);
      assert.match(result.workerReason, /overlap|bounded|backwards/);
    }
  }
});

test('interrupted append retains readable valid prefix and names incomplete files', () => {
  const root = fresh(), writer = new PhaseWriter(root, config('measurement'));
  writer.append(fixture, { startedMs: 1100, completedMs: 1200 });
  const directory = join(root, 'measurement');
  // Exclusive ref write fails after snapshot two was completely written.
  writeFileSync(join(directory, 'ref-000002.json'), '{partial');
  assert.throws(() => writer.append(fixture, { startedMs: 1300, completedMs: 1400 }), /EEXIST/);
  const phase = readPhase(directory);
  assert.deepEqual(phase.snapshots, [fixture]);
  assert.equal(phase.sealed, false);
  assert(phase.prefixError);
  assert.deepEqual(phase.incompleteFiles, ['ref-000002.json', 'snapshot-000002.json.gz']);
  assert.equal(checkWorkerInterval(phase).workerComplete, false);
});

test('every later delivery must follow its own worker result despite an earlier qualified pair', () => {
  const value = copy(fixture), raw = value.permissionWitness;
  raw.events.pop(); // Synthetic continuing worker, not a measured archive edit.
  const extra = copy(raw.events.slice(0, 5));
  for (const [index, row] of extra.entries()) {
    row.seq = String(15 + index);
    row.time += 10;
    row.revision = row.stage === 'loss' ? '2' : '1';
    if (row.observation) row.observation = '3';
  }
  raw.events.push(...extra); raw.lastSequence = '19';
  const delivery = copy(value.denialDelivery.events[0]);
  Object.assign(delivery, { observation: '3', seq: '3', revision: '1', captureBefore: '1',
    revisionBeforeSource: '2', revisionAfterSource: '2', time: delivery.time + 10 });
  const returned = { ...copy(value.denialDelivery.events[1]), observation: '3', seq: '4', revision: '1',
    time: value.denialDelivery.events[1].time + 10 };
  value.denialDelivery.events.push(delivery, returned); value.denialDelivery.lastSequence = '4';
  const phase = { sealed: true, config: config('measurement'), snapshots: [value] };
  assert.equal(checkWorkerInterval(phase).workerComplete, true);
  delivery.time = 1; returned.time = 2;
  const result = checkWorkerInterval(phase);
  assert.equal(result.workerComplete, false);
  assert.match(result.workerReason, /outside worker interval/);
});

test('overlapping exports cross both 512-row rings without losing or changing rows', () => {
  const raw = [], causal = [], snapshots = [];
  const ring = events => ({ events: copy(events.slice(-512)), lastSequence: String(events.length),
    dropped: String(Math.max(0, events.length - 512)) });
  for (let cycle = 0; cycle < 280; cycle++) {
    for (const row of copy(fixture.permissionWitness.events.slice(0, 14))) {
      row.seq = String(raw.length + 1); row.time += cycle;
      if (row.observation) row.observation = String(BigInt(row.observation) + BigInt(2 * cycle));
      row.revision = String(BigInt(row.revision) + BigInt(cycle));
      if (row.currentRevision) row.currentRevision = String(BigInt(row.currentRevision) + BigInt(cycle));
      raw.push(row);
    }
    for (const row of copy(fixture.denialDelivery.events)) {
      row.seq = String(causal.length + 1); row.time += cycle;
      row.observation = String(BigInt(row.observation) + BigInt(2 * cycle));
      row.revision = String(cycle);
      if (row.stage === 'source-delivery') {
        row.captureBefore = String(cycle);
        row.revisionBeforeSource = String(cycle + 1); row.revisionAfterSource = String(cycle + 1);
      }
      causal.push(row);
    }
    if (cycle % 10 === 0 || cycle === 279) snapshots.push({ permissionWitness: ring(raw), denialDelivery: ring(causal) });
  }
  const phase = { sealed: true, config: config('measurement'), snapshots };
  const result = checkWorkerInterval(phase);
  assert.equal(result.workerComplete, true, result.workerReason);
  assert.equal(result.causalWitness.passed, true, result.causalWitness.reason);
  assert.equal(result.strictWitness.result.events, 3920);
  const missingPrefix = checkWorkerInterval({ ...phase, snapshots: snapshots.slice(-1) });
  assert.equal(missingPrefix.workerComplete, false);
  assert.match(missingPrefix.workerReason, /prefix/);
});

test('a complete nonqualifying experiment remains consistent without relaxing qualification', () => {
  const value = copy(fixture);
  value.permissionWitness.events = value.permissionWitness.events.slice(7, 12)
    .map((row, index) => ({ ...row, seq: String(index + 1) }));
  value.permissionWitness.lastSequence = '5';
  value.denialDelivery = { events: [], dropped: '0', lastSequence: '0' };
  const result = checkWorkerInterval({ sealed: true, config: config('measurement'), snapshots: [value] });
  assert.equal(result.workerComplete, true, result.workerReason);
  assert.equal(result.strictWitness.passed, false);
  assert.match(result.strictWitness.reason, /missing true-trust/);
  assert.equal(result.causalWitness.passed, false);
  assert.equal(result.nativeQualification, false);
});
