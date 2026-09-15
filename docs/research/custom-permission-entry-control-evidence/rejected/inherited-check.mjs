import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../custom-permission-authority-evidence/', import.meta.url);
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const before = JSON.parse(readFileSync(new URL('measurement-before.json', root)));
const after = JSON.parse(readFileSync(new URL('measurement-after.json', root)));
assert.deepEqual(before.inputs, after.inputs);
for (const [path, digest] of Object.entries(before.inputs)) assert.equal(hash(new URL(path, root)), digest, path);
const run = name => {
  const path = new URL(name, root).pathname;
  const result = spawnSync(process.execPath, [path], { encoding: 'utf8' });
  assert(!result.error);
  return { path, sha256: hash(path), status: result.status, stdout: result.stdout, stderr: result.stderr };
};
const baseline = run('baseline-check.mjs');
assert.equal(baseline.status, 1);
assert(baseline.stderr.includes('actual permission denial must revoke source readiness'));
const observation = run('observation-check.mjs');
assert.equal(observation.status, 0);
const diagnostic = JSON.parse(observation.stdout);
assert(diagnostic.observations.some(row => row.trusted && row.axError === -25211 && row.ready));
const result = { scope: 'Reverification of the retained k171 actual-runtime control; no new guest baseline is claimed.',
  inheritedInputs: Object.keys(before.inputs).length, baseline, observation };
writeFileSync(new URL('inherited-verification.json', import.meta.url), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ inheritedInputs: result.inheritedInputs, failingBaselineConfirmed: true, disagreementConfirmed: true }));
