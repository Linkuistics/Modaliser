import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';

const root = new URL('.', import.meta.url);
const output = new URL('inherited-verification.json', root);
assert(!existsSync(output), 'preserve every verification receipt');
const results = [];
for (const name of ['native-read-check.mjs', 'access-check.mjs', 'tap-cleanup-check.mjs',
  'escape-check.mjs', 'replay-check.mjs', 'arbitration-check.mjs', 'trace-check.mjs', 'review-controls.mjs']) {
  const started = new Date().toISOString();
  const result = spawnSync(process.execPath, [new URL(name, root).pathname], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  results.push({ name, started, ended: new Date().toISOString(), status: result.status,
    stdout: result.stdout, stderr: result.stderr, error: result.error?.message });
  writeFileSync(output, JSON.stringify(results, null, 2) + '\n');
  console.log(name + ': ' + result.status);
  assert.equal(result.status, 0, name + ': ' + result.stderr);
}
