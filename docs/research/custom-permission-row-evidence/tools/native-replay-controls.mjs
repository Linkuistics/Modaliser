// Offline subprocess replay; invoke only on the extracted inert guard receipts.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

try {
  assert.equal(process.argv.length, 3, 'usage: node native-replay-controls.mjs <guard-receipt-root>');
  const root = resolve(process.argv[2]);
  const input = readFileSync(join(root, 'fixtures.json'), 'utf8');
  const names = ['guards', 'stale-target', 'ancestor', 'identity', 'remove-selection',
    'remove-url', 'remove-association', 'add-reappearance', 'picker', 'press-exposure', 'selection-exposure'];
  for (const name of names) {
    const expected = JSON.parse(JSON.parse(readFileSync(join(root, `${name}-run.json`), 'utf8')).stdout);
    for (let run = 0; run < 16; run++) {
      const actual = spawnSync(join(root, name), [], { input, encoding: 'utf8' });
      assert.equal(actual.status, 0, `${name} replay ${run}: ${actual.stderr}`);
      assert.deepEqual(JSON.parse(actual.stdout), expected, `${name} replay ${run} differs`);
    }
  }
  console.log(JSON.stringify({ passed: true, executables: names.length, runsPerExecutable: 16,
    comparison: 'every raw result row', nativeAdmission: false }));
} catch (error) {
  console.error(JSON.stringify({ passed: false, error: error.message, nativeAdmission: false }));
  process.exitCode = 1;
}
