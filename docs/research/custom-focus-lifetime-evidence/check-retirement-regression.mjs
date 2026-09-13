import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const names = ['FocusCallbackRoute.swift', 'ReentrantChecks.swift', 'check-retirement-regression.mjs'];
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const inventory = () => Object.fromEntries(names.map(name => [name, hash(readFileSync(join(here, name)))]));
const before = inventory();
const source = readFileSync(join(here, names[0]), 'utf8');
const keepalive = `        let retiring = current
        current = nil
        // Capture destruction may reenter install(). End current's exclusive
        // modification before releasing the old entry.
        withExtendedLifetime(retiring) {}`;
assert.equal(source.split(keepalive).length, 2, 'the reviewed retirement seam must match exactly');
const scratch = mkdtempSync(join(tmpdir(), 'k129-retirement-regression-'));
const results = [];
try {
  for (const [variant, route] of [['final', source], ['no-keepalive', source.replace(keepalive, '        current = nil')]]) {
    const candidate = join(scratch, `${variant}.swift`);
    writeFileSync(candidate, route);
    for (const optimization of ['-Onone', '-O']) {
      const binary = join(scratch, `${variant}${optimization}`);
      const compile = spawnSync('swiftc', [optimization, '-parse-as-library', candidate, join(here, 'ReentrantChecks.swift'), '-o', binary], { encoding: 'utf8' });
      assert.equal(compile.status, 0, compile.stdout + compile.stderr);
      const result = spawnSync(binary, [], { encoding: 'utf8', timeout: 10000 });
      assert(!result.error, 'timeout or launch failure is not evidence');
      if (variant === 'no-keepalive' && optimization === '-Onone') {
        assert.equal(result.signal, 'SIGABRT');
        assert.match(result.stderr, /Simultaneous accesses[\s\S]*modification requires exclusive access/);
      } else {
        assert.equal(result.signal, null);
        assert.equal(result.status, 0, result.stderr);
        assert.match(result.stdout, /^PASS: in-flight capture/);
      }
      results.push({ variant, optimization, sourceSHA256: hash(route), status: result.status, signal: result.signal, stdout: result.stdout, stderr: result.stderr });
      assert.deepEqual(inventory(), before);
    }
  }
  writeFileSync(join(here, 'retirement-regression.json'), JSON.stringify({ before, after: inventory(), results }, null, 2) + '\n');
  console.log('Final retirement passes both modes; removing its keepalive reproduces the debug exclusivity abort.');
} finally {
  rmSync(scratch, { recursive: true });
}
