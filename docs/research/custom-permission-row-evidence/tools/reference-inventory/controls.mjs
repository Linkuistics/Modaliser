import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync, readdirSync, lstatSync, realpathSync } from 'node:fs';
import { resolve, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';
import { createReferenceFreeze, verifyReferenceFreeze } from './check.mjs';
import { hash } from '../freeze/freeze.mjs';

const source = dirname(fileURLToPath(import.meta.url)), tools = dirname(source);
const repo = resolve(source, '../../../../..'), evidence = dirname(tools), repaired = join(evidence, 'repaired');
const parse = path => JSON.parse(readFileSync(path));
const write = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
function inventory(root) {
  const files = {};
  function walk(path) {
    const stat = lstatSync(path); assert(!stat.isSymbolicLink(), 'control output symlink');
    if (stat.isDirectory()) for (const name of readdirSync(path).sort()) walk(join(path, name));
    else { assert(stat.isFile()); files[relative(root, path)] = hash(readFileSync(path)); }
  }
  walk(root); return files;
}
function run(name, args, out) {
  const child = spawnSync(process.execPath, args, { cwd: repo, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  if (out) {
    writeFileSync(join(out, name + '.stdout'), child.stdout ?? '', { flag: 'wx' });
    writeFileSync(join(out, name + '.stderr'), child.stderr ?? '', { flag: 'wx' });
    write(join(out, name + '-launcher.json'), { executable: process.execPath, args, status: child.status,
      signal: child.signal, error: child.error?.message ?? null });
  }
  assert.equal(child.status, 0, name + ' failed: ' + child.stderr + child.stdout);
  if (name === 'tests') {
    const cases = child.stdout.split('\n').filter(line => /^(?:not )?ok \d+ - /.test(line));
    assert(cases.length > 0 && cases.every(line => line.startsWith('ok ')), 'missing passing per-case evidence');
    return { name, cases };
  }
  return { name, result: JSON.parse(child.stdout) };
}
const predecessor = out => run('predecessor', [join(tools, 'link-freeze/controls.mjs'), '--verify', join(tools, 'link-freeze-k224')], out);
const tests = out => run('tests', ['--test', '--test-reporter=tap', join(source, 'check.test.mjs')], out);
const consume = (anchor, started) => verifyReferenceFreeze(anchor.path, anchor.sha256, started, anchor.publishedAtMs);
function actualSpec() {
  const build = join(repaired, 'instrument-build-k203');
  return { version: 1, repo,
    rejectedReceipt: join(repo, 'docs/research/custom-permission-authority-evidence/candidate-build.json'),
    repairedReceipt: join(repo, 'docs/research/custom-permission-verdict-evidence/candidate-build.json'),
    rejectedCopy: join(repaired, 'references/rejected-candidate-build.json'),
    repairedCopy: join(repaired, 'baseline/candidate-build.json'),
    instrumentResult: join(evidence, 'instrument-result.json'), instrumentBuild: join(build, 'result.json'),
    instrumentBefore: join(build, 'before.json'), instrumentDuring: join(build, 'during.json'),
    replacements: join(build, 'replacement-map.json'), expected: {
      rejected: 'a813743c621a8485b1151e4e9836b117c019810a554100c5c40cf51b08adb615',
      repaired: '02de70cc65c0b4c3bbd702b99cafd1030adb7de6f659c2eb62bdf3e8cc620754',
      instrumented: '79797c0cfbca39a99c3385b37f7608e5e308d3178ebd2afd4471effaae2862ba' } };
}
async function generate(out) {
  mkdirSync(out);
  const prerequisite = predecessor(out); // Its own immutable checks own that earlier interval.
  const spec = join(out, 'spec.json'); write(spec, actualSpec());
  const anchor = createReferenceFreeze(spec, join(out, 'references'));
  while (Date.now() <= anchor.publishedAtMs) await setTimeout(1);
  const startedAtMs = Date.now(), before = consume(anchor, startedAtMs);
  write(join(out, 'verification-before.json'), before);
  const checks = tests(out), after = consume(anchor, startedAtMs);
  assert.deepEqual(after, before, 'measured inputs changed');
  write(join(out, 'verification-after.json'), after);
  write(join(out, 'result.json'), { version: 1, nodeVersion: process.version, nodePath: realpathSync.native(process.execPath),
    anchor, startedAtMs, prerequisite, checks, outputs: inventory(out), completeEnvironment: false,
    nativeAdmission: false, nativeQualification: false, guestSlotsReserved: 0 });
  return { generated: true, cases: checks.cases.length, references: Object.keys(before.binaries), nativeAdmission: false };
}
function verify(out) {
  const result = parse(join(out, 'result.json')), outputs = inventory(out); delete outputs['result.json'];
  assert.deepEqual(outputs, result.outputs, 'control outputs changed');
  assert.equal(process.version, result.nodeVersion, 'Node version changed');
  assert.equal(realpathSync.native(process.execPath), result.nodePath, 'Node executable path changed');
  assert.deepEqual(predecessor(), result.prerequisite, 'predecessor replay changed');
  const before = consume(result.anchor, result.startedAtMs);
  assert.deepEqual(before, parse(join(out, 'verification-before.json')));
  assert.deepEqual(tests(), result.checks, 'per-case replay changed');
  assert.deepEqual(consume(result.anchor, result.startedAtMs), before);
  assert.deepEqual(before, parse(join(out, 'verification-after.json')));
  return { revalidated: true, cases: result.checks.cases.length, references: Object.keys(before.binaries), nativeAdmission: false };
}
const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') console.log(`Exercise the reference inventory against actual retained builds and synthetic controls.
Usage: node controls.mjs NEW_OUTPUT_DIRECTORY
       node controls.mjs --verify RETAINED_OUTPUT_DIRECTORY
Creation is exclusive and preserves partial failures. No builds or guest actions.
Original reference binaries must still exist at their retained receipt paths.
Verify checks all named output/input hashes and replays each synthetic case.
Predecessor validation has its own interval before this reference/test freeze.
Exit 0: passed bounded consistency; 1: non-admission/refusal; 2: usage.
Examples: node controls.mjs /tmp/new-reference-controls
          node controls.mjs --verify /tmp/new-reference-controls`);
else if ((args.length === 1 && !args[0].startsWith('-')) || (args.length === 2 && args[0] === '--verify')) {
  try { console.log(JSON.stringify(args[0] === '--verify' ? verify(resolve(args[1])) : await generate(resolve(args[0])))); }
  catch (error) { console.error(JSON.stringify({ code: 'REFERENCE_CONTROLS_REFUSED', reason: error.message, nativeAdmission: false })); process.exitCode = 1; }
} else { console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2; }
