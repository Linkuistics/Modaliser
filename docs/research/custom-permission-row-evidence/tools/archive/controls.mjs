#!/usr/bin/env node
import assert from 'node:assert/strict';
import { mkdirSync, readdirSync, readFileSync, writeFileSync, lstatSync, unlinkSync } from 'node:fs';
import { resolve, join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { PhaseWriter, hash } from './archive.mjs';
import { inspectArchive } from './read.mjs';

const source = dirname(fileURLToPath(import.meta.url));
const repo = resolve(source, '../../../../..');
const predecessor = join(repo, 'docs/research/custom-permission-row-evidence/repaired/verify-instrument.mjs');
const parse = file => JSON.parse(readFileSync(file));
const write = (file, value) => writeFileSync(file, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
function inventory(root, excluded = []) {
  const result = {};
  function visit(directory) {
    for (const name of readdirSync(directory).sort()) {
      const path = join(directory, name), rel = relative(root, path);
      if (excluded.includes(rel)) continue;
      const stat = lstatSync(path);
      assert(!stat.isSymbolicLink(), 'inventory cannot follow symlinks');
      if (stat.isDirectory()) visit(path);
      else { assert(stat.isFile()); result[rel] = hash(readFileSync(path)); }
    }
  }
  visit(root); return result;
}
function dependencies() {
  const files = inventory(source), modules = new Set();
  for (const file of Object.keys(files).filter(file => file.endsWith('.mjs'))) {
    const text = readFileSync(join(source, file), 'utf8');
    assert(!/\bimport\s*\(/.test(text), 'dynamic import needs an explicit inventory entry');
    for (const match of text.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)) {
      const target = match[1];
      if (target.startsWith('node:')) modules.add(target);
      else {
        assert(target.startsWith('.'), 'undeclared external module');
        const path = relative(source, resolve(dirname(join(source, file)), target));
        assert(Object.hasOwn(files, path), 'import missing from source inventory: ' + path);
      }
    }
  }
  return { files, modules: [...modules].sort(), node: process.version,
    executable: process.execPath, executableSHA256: hash(readFileSync(process.execPath)),
    externalInputs: Object.fromEntries([predecessor,
      join(repo, 'docs/research/custom-permission-row-evidence/instrument-result.json'),
      ...parse(join(source, 'provenance.json')).map(row => join(repo, row.source))]
      .map(file => [relative(repo, file), hash(readFileSync(file))])) };
}
function verifyProvenance() {
  for (const row of parse(join(source, 'provenance.json'))) {
    const bytes = readFileSync(join(repo, row.source));
    assert.equal(hash(bytes), row.sha256 ?? row.sourceSHA256, 'predecessor source changed');
    if (row.source.endsWith('oracle.mjs')) assert.deepEqual(readFileSync(join(repo, row.copy)), bytes);
    if (row.selector) {
      const value = JSON.parse(bytes).results.find(row => row.mode === 'recovery').snapshot;
      assert.deepEqual(parse(join(repo, row.copy)), value, 'fixture no longer matches selected control');
    }
  }
}
function command(out, name, args) {
  const result = spawnSync(process.execPath, args, { cwd: repo, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  writeFileSync(join(out, `${name}.log`), (result.stdout ?? '') + (result.stderr ?? ''), { flag: 'wx' });
  write(join(out, `${name}.json`), { command: [process.execPath, ...args], exitCode: result.status,
    signal: result.signal, error: result.error?.message ?? null });
  assert.equal(result.status, 0, `control failed; retain ${name}.log`);
}
function generate(out) {
  assert(out !== source && !out.startsWith(source + '/'), 'output must be outside the frozen source directory');
  mkdirSync(out);
  verifyProvenance();
  const inputs = dependencies();
  write(join(out, 'inputs-before.json'), inputs);
  command(out, 'k203-revalidation', [predecessor]);
  command(out, 'tests', ['--test', join(source, 'snapshot.test.mjs'), join(source, 'archive.test.mjs')]);
  const fixture = parse(join(source, 'fixture.json'));
  const cases = [];
  const create = (name, snapshots, mutate, expectedComplete = true, phase = 'measurement') => {
    const root = join(out, name); mkdirSync(root);
    const writer = new PhaseWriter(root, { phase, startMs: 1000, capMs: 2000,
      witnessAfterSequence: '0', deliveryAfterSequence: '0' });
    snapshots.forEach((snapshot, index) => writer.append(snapshot,
      { startedMs: 1100 + 100 * index, completedMs: 1150 + 100 * index }));
    const receipt = writer.seal({ endedMs: 2000, reason: 'deadline' });
    const directory = join(root, phase);
    if (mutate) mutate(directory, receipt);
    write(join(root, 'seal-receipt.json'), receipt);
    const result = inspectArchive(directory, receipt);
    assert.equal(result.workerComplete, expectedComplete, name);
    cases.push({ name, directory: `${name}/${phase}`, receipt: `${name}/seal-receipt.json`, result });
  };
  create('positive', [fixture, fixture]);
  create('setup', [fixture], null, true, 'setup');
  create('cleanup', [fixture], null, true, 'cleanup');
  const continuing = structuredClone(fixture);
  continuing.permissionWitness.events.pop();
  continuing.permissionWitness.lastSequence = continuing.permissionWitness.events.at(-1).seq;
  for (const kind of ['occupied', 'unmatched', 'export-skew', 'raw-conflict', 'causal-conflict', 'missing-return']) {
    const tail = structuredClone(continuing);
    if (kind === 'occupied') {
      const raw = tail.permissionWitness;
      raw.events.push({ stage: 'observation-start', observation: '3', revision: '1', seq: '15' });
      raw.lastSequence = '15';
    } else if (kind === 'unmatched' || kind === 'export-skew') {
      tail.denialDelivery.events.push({ ...structuredClone(tail.denialDelivery.events[0]), seq: '3', observation: '3' });
      tail.denialDelivery.lastSequence = '3';
      if (kind === 'export-skew') {
        tail.denialDelivery.events.push({ ...tail.denialDelivery.events[1], seq: '4', observation: '3' });
        tail.denialDelivery.lastSequence = '4';
      }
    } else if (kind.endsWith('conflict')) {
      tail[kind === 'raw-conflict' ? 'permissionWitness' : 'denialDelivery'].events[0].time += 1;
    } else { tail.denialDelivery.events.pop(); tail.denialDelivery.lastSequence = '1'; }
    create(kind, kind === 'missing-return' ? [tail] : [continuing, tail], null, false);
  }
  create('missing-file', [fixture], directory => unlinkSync(join(directory, 'snapshot-000001.json.gz')), false);
  create('corrupt-file', [fixture], directory => writeFileSync(join(directory, 'snapshot-000001.json.gz'), 'corrupt'), false);
  create('unreferenced-tail', [fixture], directory => writeFileSync(join(directory, 'snapshot-000002.json.gz'), 'uncommitted'), false);
  // These deliberately faulty writer outputs have internally recomputed hashes.
  // The reader must reject their structure, not merely their changed checksums.
  const rewrite = (directory, receipt, editEntry, editSeal) => {
    const seal = parse(join(directory, 'seal.json'));
    if (editEntry) {
      const entry = parse(join(directory, seal.references[0].file));
      editEntry(entry);
      const bytes = Buffer.from(JSON.stringify(entry) + '\n');
      writeFileSync(join(directory, seal.references[0].file), bytes);
      Object.assign(seal.references[0], { bytes: bytes.length, sha256: hash(bytes) });
    }
    if (editSeal) editSeal(seal);
    const bytes = Buffer.from(JSON.stringify(seal) + '\n');
    writeFileSync(join(directory, 'seal.json'), bytes);
    Object.assign(receipt, { bytes: bytes.length, sha256: hash(bytes) });
  };
  create('duplicate-reference', [fixture, fixture], (dir, ref) => rewrite(dir, ref, null,
    seal => { seal.references[1] = seal.references[0]; }), false);
  create('decoded-length', [fixture], (dir, ref) => rewrite(dir, ref,
    entry => { entry.snapshot.decodedBytes++; }), false);
  create('decoded-digest', [fixture], (dir, ref) => rewrite(dir, ref,
    entry => { entry.snapshot.decodedSHA256 = '0'.repeat(64); }), false);
  create('cross-phase', [fixture], (dir, ref) => rewrite(dir, ref,
    entry => { entry.phase = 'cleanup'; }), false);
  create('cap-extension', [fixture], (dir, ref) => rewrite(dir, ref,
    entry => { entry.timing.completedMs = 2001; }), false);
  const nonqualifying = structuredClone(fixture);
  nonqualifying.permissionWitness.events = nonqualifying.permissionWitness.events.slice(7, 12)
    .map((row, index) => ({ ...row, seq: String(index + 1) }));
  nonqualifying.permissionWitness.lastSequence = '5';
  nonqualifying.denialDelivery = { events: [], lastSequence: '0', dropped: '0' };
  create('complete-nonqualifying', [nonqualifying]);
  assert.equal(cases.at(-1).result.strictWitness.passed, false);
  write(join(out, 'cases.json'), cases);
  const after = dependencies(); assert.deepEqual(after, inputs, 'control inputs changed during run');
  write(join(out, 'inputs-after.json'), after);
  write(join(out, 'result.json'), { version: 1, scope: 'offline archive controls only',
    source, dependencies: inputs, outputs: inventory(out), cases: cases.length,
    nativeAdmission: false, nativeQualification: false });
  return { generated: true, cases: cases.length, nativeAdmission: false, nativeQualification: false };
}
function verify(out) {
  const receipt = parse(join(out, 'result.json'));
  verifyProvenance();
  assert.deepEqual(receipt.dependencies, dependencies(), 'archive control source/toolchain changed');
  assert.deepEqual(receipt.outputs, inventory(out, ['result.json']), 'retained archive outputs changed');
  for (const row of parse(join(out, 'cases.json'))) {
    assert.deepEqual(inspectArchive(join(out, row.directory), parse(join(out, row.receipt))), row.result,
      'retained control result changed: ' + row.name);
  }
  const prior = spawnSync(process.execPath, [predecessor], { cwd: repo, encoding: 'utf8' });
  assert.equal(prior.status, 0, 'k203 revalidation failed: ' + prior.stderr);
  return { revalidated: true, cases: receipt.cases, nativeAdmission: false, nativeQualification: false };
}

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') {
  console.log(`Offline compressed archive controls. Never starts a guest or app.
Usage: node controls.mjs NEW_OUTPUT_DIRECTORY
       node controls.mjs --verify RETAINED_OUTPUT_DIRECTORY
Generate exclusively into a NEW directory; failures keep their prefix and logs.
Verification reads retained receipts, replays every archive and revalidates k203.
Exit 0: checks pass. Exit 1: failure. Exit 2: usage error. Results are JSON.
Examples:
  node controls.mjs /tmp/row-archive-controls
  node controls.mjs --verify /tmp/row-archive-controls`);
} else if (args.length === 1 && !args[0].startsWith('--') || args.length === 2 && args[0] === '--verify') {
  try { console.log(JSON.stringify(args[0] === '--verify' ? verify(resolve(args[1])) : generate(resolve(args[0])))); }
  catch (error) { console.error(JSON.stringify({ code: 'CONTROL_FAILED', reason: error.message })); process.exitCode = 1; }
} else {
  console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help for arguments and examples.' })); process.exitCode = 2;
}
