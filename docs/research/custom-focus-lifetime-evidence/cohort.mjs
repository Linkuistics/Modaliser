import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const here = 'docs/research/custom-focus-lifetime-evidence';
const read = name => JSON.parse(readFileSync(`${here}/${name}`));
const hash = value => createHash('sha256').update(value).digest('hex');
const subjects = [...new Set([
  ...Object.keys(read('final-build.json').before),
  ...Object.keys(read('assembly.json').inputs),
  ...readdirSync(here).filter(name => /\.(mjs|swift|scm)$/.test(name)).map(name => `${here}/${name}`),
  'vscode-extension/tsconfig.json', 'vscode-extension/package-lock.json',
  ...readdirSync('vscode-extension/src').map(name => `vscode-extension/src/${name}`),
  `${here}/final-build.json`, `${here}/assembly.json`,
  '/tmp/modaliser-k129-final/Modaliser', '/tmp/k129-probe',
])].sort();
const inventory = () => Object.fromEntries(subjects.map(path => [path, hash(readFileSync(path))]));
const before = inventory();
writeFileSync(`${here}/local-before.json`, JSON.stringify(before, null, 2) + '\n');
const records = [];
try {
  for (const [script, ...args] of [['identity.mjs', 'final-before'], ['replacement.mjs'], ['trial.mjs', 'final'], ['lifecycle.mjs'], ['identity.mjs', 'final-after']]) {
    const result = spawnSync(process.execPath, [resolve(here, script), ...args], { encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 });
    records.push({ script, args, status: result.status, signal: result.signal, stdout: result.stdout, stderr: result.stderr });
    console.log(`${script}: ${result.stdout.trim()}`);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(inventory(), before, `${script}: input changed during native measurement`);
  }
} finally {
  const after = inventory();
  writeFileSync(`${here}/local-after.json`, JSON.stringify(after, null, 2) + '\n');
  writeFileSync(`${here}/cohort-results.json`, JSON.stringify({ subjects: subjects.length, unchanged: JSON.stringify(before) === JSON.stringify(after), records }, null, 2) + '\n');
}
