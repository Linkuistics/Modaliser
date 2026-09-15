// Compile real candidate sources against controlled reads. No GUI/AX call occurs.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = new URL('.', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');
const gate = read('KeyboardPermissionGate.swift');
const worker = read('PermissionAccessWorker.swift');
const replace = (source, pattern, replacement) => {
  assert(pattern.test(source), 'mutation must change an existing check');
  return source.replace(pattern, replacement);
};
const variants = [
  ['gate', gate, worker, 'gate-check.swift', true],
  ['worker', gate, worker, 'access-worker-check.swift', true],
  ['trust-only', replace(gate, /,\s*usableRevision == observationRevision/, ''), worker, 'gate-check.swift', false],
  ['stale-positive-grant', replace(replace(gate, /revision == observationRevision,\s*/, ''),
    /usableRevision = revision/, 'usableRevision = observationRevision'), worker, 'access-worker-check.swift', false],
  ['stop-forgets-call', gate, replace(worker, /stopped = true/, 'stopped = true; running = false'), 'access-worker-check.swift', false],
  ['stopped-success', gate, replace(worker, /if !self\.stopped, case \.usable = result/, 'if case .usable = result'), 'access-worker-check.swift', false],
  ['unknown-success', gate, replace(worker, /case \.usable = result/, '({ if case .denied = result { return false }; return true }())'), 'access-worker-check.swift', false],
];
const directory = mkdtempSync(join(tmpdir(), 'k173-access-'));
const results = [];
try {
  for (const [name, gateSource, workerSource, check, expected] of variants) {
    const files = ['Gate.swift', 'Worker.swift', 'Check.swift'].map(name => join(directory, name));
    [gateSource, workerSource, read(check)].forEach((source, i) => writeFileSync(files[i], source));
    const binary = join(directory, name);
    const build = spawnSync('swiftc', [...files, '-o', binary], { encoding: 'utf8' });
    assert.equal(build.status, 0, name + ': ' + build.stderr);
    const run = spawnSync(binary, [], { encoding: 'utf8', timeout: 15000 });
    const result = { name, status: run.status, signal: run.signal, output: run.stdout,
      failure: run.stderr.split('\n')[0], error: run.error?.message };
    results.push(result);
    assert(!run.error, name + ': test must terminate, not time out');
    assert.equal(run.status === 0, expected, JSON.stringify(result));
  }
  const hashes = Object.fromEntries(['KeyboardPermissionGate.swift', 'PermissionAccessWorker.swift',
    'gate-check.swift', 'access-worker-check.swift', 'access-check.mjs'].map(name =>
    [name, createHash('sha256').update(read(name)).digest('hex')]));
  const evidence = { scope: 'deterministic candidate source; no native permission qualification', hashes, results };
  writeFileSync(new URL('access-check.json', root), JSON.stringify(evidence, null, 2) + '\n');
  console.log(JSON.stringify(evidence));
} finally { rmSync(directory, { recursive: true, force: true }); }
