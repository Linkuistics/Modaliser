// Offline experiment evidence; none of these results grants native admission.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync, lstatSync } from 'node:fs';
import { basename, join } from 'node:path';
import { readSnapshot, writeSnapshot } from './snapshot.mjs';
import { verifyWitness } from './oracles/witness-oracle.mjs';
import { verifyCausal } from './oracles/causal-oracle.mjs';

export const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const encode = value => Buffer.from(JSON.stringify(value) + '\n');
const counter = value => {
  assert(typeof value === 'string' && /^(0|[1-9][0-9]*)$/.test(value), 'invalid stream counter');
  const result = BigInt(value);
  assert(result < (1n << 64n) - 1n, 'stream counter exhausted');
  return result;
};
const time = value => assert(Number.isSafeInteger(value) && value >= 0, 'invalid time');
function validateConfig(config) {
  assert(['setup', 'measurement', 'cleanup'].includes(config.phase), 'invalid phase');
  time(config.startMs); time(config.capMs);
  assert(config.startMs < config.capMs, 'invalid phase cap');
  counter(config.witnessAfterSequence); counter(config.deliveryAfterSequence);
}
function writeJSON(directory, file, value) {
  const bytes = encode(value);
  writeFileSync(join(directory, file), bytes, { flag: 'wx' });
  return { file, bytes: bytes.length, sha256: hash(bytes) };
}
function readJSON(directory, ref) {
  assert(/^(start|seal|ref-[0-9]{6})\.json$/.test(ref.file), 'invalid reference');
  const file = join(directory, ref.file);
  assert(lstatSync(file).isFile(), 'reference must be a regular file');
  const bytes = readFileSync(file);
  assert.equal(bytes.length, ref.bytes, 'reference length changed');
  assert.equal(hash(bytes), ref.sha256, 'reference identity changed');
  return JSON.parse(bytes);
}

// mkdir is the exclusive ownership claim. An existing phase is never resumed,
// including after an interrupted writer. Failed writes retain their files.
export class PhaseWriter {
  #directory; #config; #start; #refs = []; #last; #closed = false;
  constructor(root, config) {
    validateConfig(config);
    this.#config = structuredClone(config);
    this.#last = config.startMs;
    this.#directory = join(root, config.phase);
    mkdirSync(this.#directory);
    this.#start = writeJSON(this.#directory, 'start.json', { version: 1, ...this.#config });
  }
  append(snapshot, timing) {
    assert(!this.#closed, 'phase writer closed; preserve its prefix');
    try {
      time(timing.startedMs); time(timing.completedMs);
      assert(timing.startedMs >= this.#last && timing.completedMs >= timing.startedMs,
        'snapshot order reversed');
      assert(timing.completedMs <= this.#config.capMs, 'snapshot exceeds phase cap');
      const ordinal = this.#refs.length + 1;
      assert(ordinal <= 999999, 'archive reference space exhausted');
      const id = String(ordinal).padStart(6, '0');
      const snapshotRef = writeSnapshot(this.#directory, `snapshot-${id}`, snapshot);
      const ref = writeJSON(this.#directory, `ref-${id}.json`, {
        phase: this.#config.phase, ordinal, timing: structuredClone(timing), snapshot: snapshotRef,
      });
      this.#refs.push(ref);
      this.#last = timing.completedMs;
      return structuredClone(ref);
    } catch (error) { this.#closed = true; throw error; }
  }
  seal({ endedMs, reason }) {
    assert(!this.#closed, 'phase writer closed; preserve its prefix');
    this.#closed = true;
    time(endedMs);
    assert(endedMs >= this.#last && endedMs <= this.#config.capMs, 'seal outside phase cap');
    assert(['completed', 'deadline', 'error'].includes(reason), 'invalid seal reason');
    return writeJSON(this.#directory, 'seal.json', {
      version: 1, phase: this.#config.phase, start: this.#start,
      endedMs, reason, references: this.#refs,
    });
  }
}

// expectedSeal is the external receipt root. Without it a prefix can be read,
// but it cannot be presented as a sealed measurement, even if seal.json exists.
export function readPhase(directory, expectedSeal) {
  assert(lstatSync(directory).isDirectory(), 'phase must be a directory');
  const files = readdirSync(directory).sort();
  let seal;
  if (expectedSeal) {
    assert.equal(expectedSeal.file, 'seal.json', 'wrong seal reference');
    seal = readJSON(directory, expectedSeal);
    assert.equal(seal.version, 1, 'unknown seal version');
  }
  const start = seal ? readJSON(directory, seal.start)
    : JSON.parse(readFileSync(join(directory, 'start.json')));
  assert.equal(start.version, 1, 'unknown archive version');
  validateConfig(start);
  assert.equal(basename(directory), start.phase, 'phase directory mismatch');
  if (seal) {
    assert.equal(seal.start.file, 'start.json', 'wrong start reference');
    assert.equal(seal.phase, start.phase, 'phase seal mismatch');
    time(seal.endedMs);
    assert(seal.endedMs >= start.startMs && seal.endedMs <= start.capMs, 'seal outside phase cap');
    assert(['completed', 'deadline', 'error'].includes(seal.reason), 'invalid seal reason');
  }
  const references = seal ? seal.references : files.filter(file => /^ref-[0-9]{6}\.json$/.test(file))
    .map(file => { const bytes = readFileSync(join(directory, file));
      return { file, bytes: bytes.length, sha256: hash(bytes) }; });
  assert(Array.isArray(references), 'missing archive references');
  const expected = new Set(['start.json']);
  if (files.includes('seal.json')) expected.add('seal.json');
  const snapshots = [];
  let last = start.startMs;
  let prefixError = null;
  for (const [index, ref] of references.entries()) {
    try {
      const id = String(index + 1).padStart(6, '0');
      assert.equal(ref.file, `ref-${id}.json`, 'duplicate or unordered archive reference');
      const entry = readJSON(directory, ref);
      assert.equal(entry.ordinal, index + 1, 'archive ordinal mismatch');
      assert.equal(entry.phase, start.phase, 'snapshot crosses phases');
      time(entry.timing.startedMs); time(entry.timing.completedMs);
      assert(entry.timing.startedMs >= last && entry.timing.completedMs >= entry.timing.startedMs,
        'snapshot order reversed');
      assert(entry.timing.completedMs <= (seal?.endedMs ?? start.capMs), 'snapshot exceeds phase cap');
      last = entry.timing.completedMs;
      assert.equal(entry.snapshot.file, `snapshot-${id}.json.gz`, 'duplicate or misplaced snapshot reference');
      assert(lstatSync(join(directory, entry.snapshot.file)).isFile(), 'snapshot must be a regular file');
      snapshots.push(readSnapshot(directory, entry.snapshot));
      expected.add(ref.file);
      expected.add(entry.snapshot.file);
    } catch (error) {
      if (seal) throw error;
      prefixError = error.message;
      break;
    }
  }
  const incompleteFiles = files.filter(file => !expected.has(file));
  if (seal) assert.deepEqual(files, [...expected].sort(), 'missing or unreferenced archive files; retain incomplete prefix');
  else if (incompleteFiles.length && !prefixError) prefixError = 'unreferenced files after valid prefix';
  return { config: start, sealed: Boolean(seal), reason: seal?.reason ?? 'unsealed',
    snapshots, references: references.slice(0, snapshots.length), prefixError, incompleteFiles };
}

function merge(snapshots, field, after) {
  const boundary = counter(after), rows = new Map();
  let previous = boundary;
  for (const snapshot of snapshots) {
    const stream = snapshot[field];
    assert(stream && Array.isArray(stream.events), 'missing bounded stream');
    const end = counter(stream.lastSequence), dropped = counter(stream.dropped);
    assert(end >= previous, 'backwards stream export');
    assert(stream.events.length <= 512 && dropped + BigInt(stream.events.length) === end,
      'invalid bounded stream');
    for (const [index, row] of stream.events.entries()) {
      const sequence = counter(row.seq);
      assert.equal(sequence, dropped + 1n + BigInt(index), 'bounded stream gap');
      if (sequence <= boundary) continue;
      if (rows.has(row.seq)) assert.deepEqual(rows.get(row.seq), row, 'conflicting stream overlap');
      rows.set(row.seq, row);
    }
    if (previous > boundary) assert(dropped < previous, 'missing stream overlap');
    previous = end;
  }
  assert.equal(BigInt(rows.size), previous - boundary, 'missing bounded stream prefix');
  return [...rows.values()];
}

const attempt = operation => {
  try { return { passed: true, result: operation() }; }
  catch (error) { return { passed: false, reason: error.message }; }
};

export function checkWorkerInterval(phase) {
  const result = { workerComplete: false, workerReason: 'unsealed archive',
    strictWitness: { passed: false, reason: 'incomplete worker interval' },
    causalWitness: { passed: false, reason: 'incomplete worker interval' }, nativeQualification: false };
  if (!phase.sealed) return result;
  const options = { witnessAfterSequence: phase.config.witnessAfterSequence,
    deliveryAfterSequence: phase.config.deliveryAfterSequence };
  try {
    const raw = merge(phase.snapshots, 'permissionWitness', options.witnessAfterSequence);
    const causal = merge(phase.snapshots, 'denialDelivery', options.deliveryAfterSequence);
    // Structural consistency is separate from qualification. The qualification
    // calls below retain the unchanged oracle's disagreement/recovery defaults.
    const structure = verifyWitness(phase.snapshots.map(s => s.permissionWitness), {
      afterSequence: options.witnessAfterSequence, requireDisagreement: false, requireRecovery: false });
    assert.equal(structure.pendingAtEnd, false, 'incomplete worker interval: occupied observation');
    const deliveries = new Map(), returns = new Map();
    for (const row of causal) {
      assert(['source-delivery', 'delivery-return'].includes(row.stage), 'unknown causal stage');
      if (row.observation === null) {
        assert(row.stage === 'source-delivery' && row.cause !== 'native-access-probe', 'unidentified native delivery');
        continue;
      }
      assert(counter(row.observation) > 0n, 'invalid native delivery identity');
      const target = row.stage === 'source-delivery' ? deliveries : returns;
      assert(!target.has(row.observation), 'duplicate delivery or return');
      target.set(row.observation, row);
    }
    for (const [observation, delivery] of deliveries) {
      const finish = raw.find(row => row.stage === 'observation-finished' && row.observation === observation);
      assert(finish?.denialDelivered && finish.revision === delivery.revision,
        'incomplete worker interval: missing matching raw finish');
      const returned = returns.get(observation);
      assert(returned && returned.revision === delivery.revision,
        'incomplete worker interval: missing actual causal return');
      assert(counter(delivery.seq) < counter(returned.seq), 'causal return precedes delivery');
      const worker = raw.find(row => row.stage === 'worker-result' && row.observation === observation);
      assert(worker && worker.time <= delivery.time && delivery.time <= returned.time
        && returned.time <= finish.time, 'causal return outside worker interval');
    }
    for (const observation of returns.keys()) assert(deliveries.has(observation), 'orphan causal return');
    for (const finish of raw.filter(row => row.stage === 'observation-finished' && row.denialDelivered)) {
      assert(deliveries.has(finish.observation), 'missing native delivery for raw finish');
    }
    result.workerComplete = true; result.workerReason = null;
    result.strictWitness = attempt(() => verifyWitness(phase.snapshots.map(s => s.permissionWitness),
      { afterSequence: options.witnessAfterSequence }));
    result.causalWitness = attempt(() => verifyCausal(phase.snapshots, options));
  } catch (error) { result.workerReason = error.message; }
  return result;
}
