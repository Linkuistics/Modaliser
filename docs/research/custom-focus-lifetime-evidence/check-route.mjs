import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const subjects = ['FocusCallbackRoute.swift', 'EmptyRoute.swift', 'RouteChecks.swift', 'check-route.mjs'];
const hash = value => createHash('sha256').update(value).digest('hex');
const inventory = () => Object.fromEntries(subjects.map(name => [name, hash(readFileSync(join(here, name)))]));
const before = inventory();
const source = readFileSync(join(here, 'FocusCallbackRoute.swift'), 'utf8');
const scratch = mkdtempSync(join(tmpdir(), 'k129-route-'));
const cases = [
  ['red', readFileSync(join(here, 'EmptyRoute.swift'), 'utf8'), 'current cookie delivers'],
  ['final', source],
  ['stale-cookie', source.replace('guard current.cookie == UInt(bitPattern: refcon) else { return false }', '_ = refcon'), 'old raw cookie cannot address successor'],
  ['retained-capture', source.replace('private var current: Entry?', 'private var current: Entry?\n    private var retired: Entry?').replace('        current = nil', '        retired = current\n        current = nil'), 'retirement releases old callback context'],
];
const records = [];
try {
  for (const [name, code, failedClaim] of cases) {
    if (name !== 'final' && name !== 'red') assert.notEqual(code, source);
    const path = join(scratch, `${name}.swift`);
    const binary = join(scratch, name);
    writeFileSync(path, code);
    const compile = spawnSync('swiftc', ['-parse-as-library', path, join(here, 'RouteChecks.swift'), '-o', binary], { encoding: 'utf8' });
    assert.equal(compile.status, 0, compile.stdout + compile.stderr);
    const result = spawnSync(binary, [], { encoding: 'utf8', timeout: 10000 });
    assert.equal(result.signal, null);
    assert(!result.error);
    const checks = JSON.parse(result.stdout);
    assert.equal(result.status, failedClaim ? 1 : 0);
    if (failedClaim) assert.equal(checks[failedClaim], false, `${name}: intended assertion must fail`);
    if (name !== 'red') assert.equal(checks['current cookie delivers'], true, `${name}: independent current delivery must remain live`);
    assert.equal(hash(readFileSync(path)), hash(code), 'compiled source moved');
    assert.deepEqual(inventory(), before, 'test subjects moved');
    records.push({ name, status: result.status, sourceSHA256: hash(code), checks, compiler: compile.stderr });
  }
  const tool = spawnSync('swiftc', ['--version'], { encoding: 'utf8' });
  assert.equal(tool.status, 0);
  writeFileSync(join(here, 'route-results.json'), JSON.stringify({ before, after: inventory(), toolchain: tool.stdout, records }, null, 2) + '\n');
  console.log('Route checks: final passes; red and two isolated mutations fail their intended assertions.');
} finally {
  rmSync(scratch, { recursive: true });
}
