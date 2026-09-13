import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url));
const mode = process.argv[2];
assert(['red', 'final'].includes(mode));
const names = ['FocusCallbackRoute.swift', 'ReentrantChecks.swift', 'check-reentry.mjs'];
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const inventory = () => Object.fromEntries(names.map(name => [name, hash(readFileSync(join(here, name)))]));
const before = inventory();
const scratch = mkdtempSync(join(tmpdir(), 'k129-reentry-'));
const results = [];
try {
  for (const optimization of ['-Onone', '-O']) {
    const binary = join(scratch, optimization);
    const compile = spawnSync('swiftc', [optimization, '-parse-as-library', ...names.slice(0, 2).map(name => join(here, name)), '-o', binary], { encoding: 'utf8' });
    assert.equal(compile.status, 0, compile.stdout + compile.stderr);
    const result = spawnSync(binary, [], { encoding: 'utf8', timeout: 10000 });
    assert(!result.error, 'timeout or launch failure is not evidence');
    if (mode === 'red' && optimization === '-Onone') {
      assert.equal(result.signal, 'SIGABRT');
      assert.match(result.stderr, /Simultaneous accesses[\s\S]*modification requires exclusive access/);
    } else {
      assert.equal(result.signal, null);
      assert.equal(result.status, 0, result.stderr);
      assert.match(result.stdout, /^PASS: in-flight capture/);
    }
    assert.deepEqual(inventory(), before);
    results.push({ optimization, status: result.status, signal: result.signal, stdout: result.stdout, stderr: result.stderr });
  }
  writeFileSync(join(here, `${mode}-reentry.json`), JSON.stringify({ mode, before, after: inventory(), results }, null, 2) + '\n');
  console.log(`${mode}: reentrant capture lifetime characterized in debug and optimized builds`);
} finally { rmSync(scratch, { recursive: true }); }
