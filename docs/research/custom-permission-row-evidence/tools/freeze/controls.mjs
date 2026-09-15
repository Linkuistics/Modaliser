import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync, readdirSync, lstatSync, realpathSync } from 'node:fs';
import { resolve, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';
import { createFreeze, verifyFreeze, hash } from './freeze.mjs';

const source = dirname(fileURLToPath(import.meta.url)), tools = dirname(source);
const repo = resolve(source, '../../../../..');
const parse = path => JSON.parse(readFileSync(path));
const write = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
function inventory(root) {
  const files = {};
  function walk(path) {
    const stat = lstatSync(path);
    assert(!stat.isSymbolicLink(), 'control output symlink');
    if (stat.isDirectory()) for (const child of readdirSync(path).sort()) walk(join(path, child));
    else { assert(stat.isFile()); files[relative(root, path)] = hash(readFileSync(path)); }
  }
  walk(root); return files;
}
function runChecks(out = null) {
  const commands = [
    ['tests', ['--test', '--test-reporter=tap', join(source, 'freeze.test.mjs')]],
    ['lifecycle', [join(tools, 'lifecycle/controls.mjs'), '--verify', join(tools, 'lifecycle-k220')]],
    ['composition', [join(tools, 'composition/check.mjs'), '--verify', join(tools, 'composition-k213')]],
  ];
  const results = [];
  for (const [name, args] of commands) {
    const child = spawnSync(process.execPath, args, { cwd: repo, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
    if (out) {
      writeFileSync(join(out, name + '.stdout'), child.stdout ?? '', { flag: 'wx' });
      writeFileSync(join(out, name + '.stderr'), child.stderr ?? '', { flag: 'wx' });
      write(join(out, name + '-launcher.json'), { executable: process.execPath, args,
        status: child.status, signal: child.signal, error: child.error?.message ?? null });
    }
    assert.equal(child.status, 0, name + ' failed: ' + child.stderr + child.stdout);
    if (name === 'tests') {
      const cases = child.stdout.split('\n').filter(line => /^(?:not )?ok \d+ - /.test(line));
      assert(cases.length > 0 && cases.every(line => line.startsWith('ok ')), 'no passing test evidence');
      results.push({ name, cases });
    } else results.push({ name, result: JSON.parse(child.stdout) });
  }
  return results;
}
async function generate(out) {
  mkdirSync(out);
  const roots = ['freeze', 'lifecycle', 'lifecycle-k220', 'archive', 'archive-k219', 'composition', 'composition-k213']
    .map(path => join(tools, path));
  roots.push(realpathSync(process.execPath), resolve(tools, '../instrument-result.json'));
  const plan = join(out, 'plan.json');
  write(plan, { version: 1, roots, exclusions: [] });
  const receipt = createFreeze(plan, join(out, 'freeze'));
  // A real local control start after receipt publication, not a fabricated
  // future timestamp. Native clock/launcher correspondence belongs to k223.
  while (Date.now() <= receipt.publishedAtMs) await setTimeout(1);
  const startedAtMs = Date.now();
  const before = verifyFreeze(receipt.path, receipt.sha256, startedAtMs, receipt.publishedAtMs);
  write(join(out, 'verification-before.json'), before);
  const checks = runChecks(out);
  const after = verifyFreeze(receipt.path, receipt.sha256, startedAtMs, receipt.publishedAtMs);
  assert.deepEqual(after, before, 'freeze verification changed');
  write(join(out, 'verification-after.json'), after);
  const result = { version: 1, receipt, startedAtMs, checks, outputs: inventory(out),
    nativeAdmission: false, nativeQualification: false, guestSlotsReserved: 0 };
  write(join(out, 'result.json'), result);
  return { generated: true, cases: checks[0].cases.length, nativeAdmission: false };
}
function verify(out) {
  const result = parse(join(out, 'result.json')), outputs = inventory(out);
  delete outputs['result.json'];
  assert.deepEqual(outputs, result.outputs, 'control outputs changed');
  const before = verifyFreeze(result.receipt.path, result.receipt.sha256, result.startedAtMs, result.receipt.publishedAtMs);
  assert.deepEqual(before, parse(join(out, 'verification-before.json')));
  assert.deepEqual(runChecks(), result.checks, 'per-item check result changed');
  assert.deepEqual(verifyFreeze(result.receipt.path, result.receipt.sha256, result.startedAtMs, result.receipt.publishedAtMs), before);
  return { revalidated: true, cases: result.checks[0].cases.length, nativeAdmission: false };
}
const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') console.log(`Exercise freeze receipts on actual predecessor artifacts and synthetic filesystem controls.
Usage: node controls.mjs NEW_OUTPUT_DIRECTORY
       node controls.mjs --verify RETAINED_OUTPUT_DIRECTORY
Generation exclusively creates a new root. Failures preserve all partial evidence.
Verification is read-only except temporary test fixtures, and rechecks every named
test plus lifecycle/composition prerequisites. No desktop or guest operations.
Exit 0: checks pass (never native admission); 1: failure; 2: usage.
Examples: node controls.mjs /tmp/new-freeze-controls
          node controls.mjs --verify /tmp/new-freeze-controls`);
else if ((args.length === 1 && !args[0].startsWith('--')) || (args.length === 2 && args[0] === '--verify')) {
  try { console.log(JSON.stringify(args[0] === '--verify' ? verify(resolve(args[1])) : await generate(resolve(args[0])))); }
  catch (error) { console.error(JSON.stringify({ code: 'CONTROL_REFUSED', reason: error.message, nativeAdmission: false })); process.exitCode = 1; }
} else { console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2; }
