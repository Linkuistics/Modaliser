// Deliberately break the actual capture adapter in an isolated copy.
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
const root = new URL('.', import.meta.url);
const subject = process.argv[2] ? resolve(process.argv[2]) : new URL('instrumented', root);
const temporary = mkdtempSync('/tmp/modaliser-k201-red-');
const results = [];
try {
  for (const [name, before, after] of [
    ['lost-native-identity', 'observation: observation, revision: revision, origin: origin', 'origin: origin'],
    ['lost-source-origin', 'origin: origin)', 'origin: [:])'],
  ]) {
    const directory = temporary + '/' + name;
    cpSync(subject, directory, { recursive: true });
    const path = directory + '/KeyboardCapture.swift';
    const original = readFileSync(path, 'utf8');
    assert.equal(original.split(before).length, 2, 'mutation must match exactly once');
    writeFileSync(path, original.replace(before, after));
    const run = spawnSync(process.execPath, [directory + '/causal-check.mjs'], { encoding: 'utf8', timeout: 60000 });
    assert.equal(run.status, 1, 'broken adapter escaped positive causal schedule');
    assert.match(run.stderr, /native delivery lost identity|orphan delivery return|changed source recipient/);
    results.push({ name, status: run.status, stdout: run.stdout, stderr: run.stderr });
  }
  console.log(JSON.stringify({ results, nativeQualification: false }));
} finally { rmSync(temporary, { recursive: true, force: true }); }
