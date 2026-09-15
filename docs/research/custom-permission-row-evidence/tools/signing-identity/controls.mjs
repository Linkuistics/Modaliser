import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync, readdirSync, lstatSync, realpathSync } from 'node:fs';
import { resolve, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';
import { createSigningFreeze, verifySigningFreeze } from './check.mjs';
import { hash } from '../freeze/freeze.mjs';

const source = dirname(fileURLToPath(import.meta.url)), tools = dirname(source);
const repo = resolve(source, '../../../../..');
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
  const startedAtMs = Date.now();
  const child = spawnSync(process.execPath, args, { cwd: repo, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  const completedAtMs = Date.now();
  if (out) {
    writeFileSync(join(out, name + '.stdout'), child.stdout ?? '', { flag: 'wx' });
    writeFileSync(join(out, name + '.stderr'), child.stderr ?? '', { flag: 'wx' });
    write(join(out, name + '-launcher.json'), { executable: process.execPath, args, cwd: repo,
      startedAtMs, completedAtMs, status: child.status, signal: child.signal, error: child.error?.message ?? null });
  }
  assert(!child.error && child.signal === null && child.status === 0, name + ' failed: ' + child.stderr + child.stdout);
  if (name === 'tests') {
    const cases = child.stdout.split('\n').filter(line => /^(?:not )?ok \d+ - /.test(line));
    assert(cases.length > 0 && cases.every(line => line.startsWith('ok ') && !/# (SKIP|TODO)/.test(line)), 'missing passing per-case evidence');
    return { name, cases };
  }
  return { name, result: JSON.parse(child.stdout) };
}
const predecessor = out => run('predecessor', [join(tools, 'reference-inventory/controls.mjs'), '--verify', join(tools, 'reference-inventory-k226')], out);
const tests = out => run('tests', ['--test', '--test-reporter=tap', join(source, 'binary.test.mjs'), join(source, 'check.test.mjs')], out);
const consume = (anchor, start) => verifySigningFreeze(anchor.path, anchor.sha256, start, anchor.publishedAtMs);
function actualSpec() {
  // Exact historical subjects, never freshly signed or executed by this tool.
  // Receipts: custom-permission-authority-evidence/candidate-binary-identity.json,
  // custom-permission-entry-evidence/candidate-binary-identity.json and row-evidence/instrument-result.json.
  const instrument = { path: '/tmp/modaliser-k201-candidate-9wkVU9/Modaliser',
    sha256: '79797c0cfbca39a99c3385b37f7608e5e308d3178ebd2afd4471effaae2862ba' };
  return { version: 1, pairs: [
    { name: 'rejected-retained-deployment',
      compiled: { path: '/tmp/modaliser-k169-candidate/Modaliser', sha256: 'a813743c621a8485b1151e4e9836b117c019810a554100c5c40cf51b08adb615' },
      deployed: { path: '/tmp/k169-deployed-Modaliser', sha256: 'b1c5838a28e98205d9f0be905316a50b5c6636395b91c6b323f965c6ebe65e15' } },
    { name: 'repaired-retained-deployment',
      compiled: { path: '/tmp/modaliser-k178-candidate/Modaliser', sha256: '02de70cc65c0b4c3bbd702b99cafd1030adb7de6f659c2eb62bdf3e8cc620754' },
      deployed: { path: '/tmp/k181-deployed-Modaliser', sha256: '4b2eef79d648793a17d414a25e53f6a4e5bcc654acb14cc07ebfcf51f6a9afd8' } },
    { name: 'instrument-self-check-not-deployed', compiled: instrument, deployed: instrument },
  ] };
}
function historicalComparisons(result) {
  for (const [name, prefix, normalized] of [
    ['rejected-retained-deployment', 22722752, '1d50da0f6c92ca2e6277e7a80e8cca3e170ef9233f5b4e233098461495bcd139'],
    ['repaired-retained-deployment', 22793840, 'b70c3b5de58741381d18a9cdc5454a5823339f6a3cdb6150171bea2e14219ef1'],
  ]) {
    assert.equal(result.pairs[name].matchingPrefixBytes, prefix, 'historical prefix changed');
    assert.equal(result.pairs[name].compiled.normalizedSHA256, normalized, 'historical normalized identity changed');
  }
}
async function generate(out) {
  mkdirSync(out);
  const prerequisite = predecessor(out); // Predecessor owns its earlier verification interval.
  const spec = join(out, 'spec.json'); write(spec, actualSpec());
  const anchor = createSigningFreeze(spec, join(out, 'signing'));
  while (Date.now() <= anchor.publishedAtMs) await setTimeout(1);
  const startedAtMs = Date.now(), before = consume(anchor, startedAtMs);
  historicalComparisons(before); write(join(out, 'verification-before.json'), before);
  const checks = tests(out), after = consume(anchor, startedAtMs);
  assert.deepEqual(after, before, 'measured inputs changed');
  write(join(out, 'verification-after.json'), after);
  write(join(out, 'result.json'), { version: 1, nodeVersion: process.version, nodePath: realpathSync.native(process.execPath),
    anchor, startedAtMs, prerequisite, checks, outputs: inventory(out), completeEnvironment: false,
    nativeAdmission: false, nativeQualification: false, signatureTrustVerified: false, instrumentDeployed: false, guestSlotsReserved: 0 });
  return { generated: true, cases: checks.cases.length, nativeAdmission: false, completeEnvironment: false };
}
function verify(out) {
  const result = parse(join(out, 'result.json')), outputs = inventory(out); delete outputs['result.json'];
  assert.equal(result.version, 1);
  assert.deepEqual(outputs, result.outputs, 'control outputs changed');
  assert.equal(process.version, result.nodeVersion, 'Node version changed');
  assert.equal(realpathSync.native(process.execPath), result.nodePath, 'Node executable path changed');
  assert.deepEqual(parse(join(out, 'spec.json')), actualSpec(), 'actual signing subjects changed');
  assert.deepEqual(predecessor(), result.prerequisite, 'predecessor replay changed');
  const before = consume(result.anchor, result.startedAtMs);
  historicalComparisons(before); assert.deepEqual(before, parse(join(out, 'verification-before.json')));
  assert.deepEqual(tests(), result.checks, 'per-case replay changed');
  assert.deepEqual(consume(result.anchor, result.startedAtMs), before);
  assert.deepEqual(before, parse(join(out, 'verification-after.json')));
  return { revalidated: true, cases: result.checks.cases.length, nativeAdmission: false,
    completeEnvironment: false, signatureTrustVerified: false, instrumentDeployed: false };
}
const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') console.log(`Check retained binary signing comparisons and synthetic rejecting controls.
Usage: node controls.mjs NEW_OUTPUT_DIRECTORY
       node controls.mjs --verify RETAINED_OUTPUT_DIRECTORY
Creation is exclusive and preserves partial failure. Verification is read-only
apart from disposable synthetic test fixtures. Neither form signs or runs candidates.
The original /tmp subjects must remain readable; absence is a refusal, not a retry
with a replacement guest. The instrument self-pair does not establish deployment.
The root result.json is the externally trusted output manifest (retained in VCS).
Each named test and all frozen input/output hashes are compared on replay.
Exit 0: bounded consistency; 1: JSON refusal; 2: usage. See SIGNING.md.
Examples: node controls.mjs /tmp/new-signing-controls
          node controls.mjs --verify /tmp/new-signing-controls`);
else if ((args.length === 1 && !args[0].startsWith('-')) || (args.length === 2 && args[0] === '--verify')) {
  try { console.log(JSON.stringify(args[0] === '--verify' ? verify(resolve(args[1])) : await generate(resolve(args[0])))); }
  catch (error) { console.error(JSON.stringify({ code: 'SIGNING_CONTROLS_REFUSED', reason: error.message, nativeAdmission: false })); process.exitCode = 1; }
} else { console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2; }
