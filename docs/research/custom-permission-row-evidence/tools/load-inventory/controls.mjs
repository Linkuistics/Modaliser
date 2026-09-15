import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync, readdirSync, lstatSync, realpathSync } from 'node:fs';
import { resolve, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';
import { createLoadFreeze, verifyLoadFreeze } from './check.mjs';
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
  const child = spawnSync(process.execPath, args, { cwd: repo, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, timeout: 600000 });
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
const predecessor = out => run('predecessor', [join(tools, 'source-inventory/controls.mjs'), '--verify', join(tools, 'source-k236')], out);
const tests = out => run('tests', ['--test', '--test-reporter=tap', join(source, 'binary.test.mjs'), join(source, 'check.test.mjs')], out);
const consume = (anchor, start) => verifyLoadFreeze(anchor, start);
function retainedPairs() {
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
function actualSpec() {
  const binaries = [];
  for (const pair of retainedPairs().pairs) for (const side of ['compiled', 'deployed']) {
    const input = pair[side];
    if (!binaries.some(b => b.path === input.path)) binaries.push({ name: pair.name + '-' + side, ...input });
  }
  return { version: 1, binaries, provenance: [
    join(tools, 'signing-k230/spec.json'), join(tools, 'source-k236/spec.json'),
    join(tools, 'source-k236/result.json'), join(tools, 'source-k236/request.json'),
    join(repo, 'docs/research/custom-permission-authority-evidence/candidate-binary-identity.json'),
    join(repo, 'docs/research/custom-permission-entry-evidence/candidate-binary-identity.json'),
    join(dirname(tools), 'instrument-result.json'),
  ] };
}
function summarize(result) {
  return Object.fromEntries(Object.entries(result.binaries).map(([name, binary]) => [name, {
    commands: binary.commands.length, unresolvedDependencies: binary.dependencies.length,
    dependencyNames: binary.dependencies.map(d => d.name),
    runPaths: binary.commands.filter(c => c.kind === 'rpath').map(c => c.name),
    loaderEnvironment: binary.commands.filter(c => c.kind === 'environment').map(c => c.name),
  }]));
}
async function generate(out) {
  mkdirSync(out);
  const prerequisite = predecessor(out); // Predecessor owns its earlier verification interval.
  const spec = join(out, 'spec.json'); write(spec, actualSpec());
  const anchor = createLoadFreeze(spec, join(out, 'loads'));
  while (Date.now() <= anchor.publishedAtMs) await setTimeout(1);
  const startedAtMs = Date.now(), before = consume(anchor, startedAtMs);
  write(join(out, 'request.json'), { anchor, originalStartupMs: startedAtMs });
  write(join(out, 'verification-before.json'), before);
  const checks = tests(out), after = consume(anchor, startedAtMs);
  assert.deepEqual(after, before, 'measured inputs changed');
  write(join(out, 'verification-after.json'), after);
  write(join(out, 'result.json'), { version: 1, nodeVersion: process.version, nodePath: realpathSync.native(process.execPath),
    anchor, startedAtMs, prerequisite, checks, summary: summarize(before), outputs: inventory(out), completeEnvironment: false,
    nativeAdmission: false, nativeQualification: false, signatureTrustVerified: false, instrumentDeployed: false, guestSlotsReserved: 0 });
  return { generated: true, cases: checks.cases.length, summary: summarize(before), nativeAdmission: false, completeEnvironment: false };
}
function verify(out) {
  const result = parse(join(out, 'result.json')), outputs = inventory(out); delete outputs['result.json'];
  assert.equal(result.version, 1);
  assert.deepEqual(outputs, result.outputs, 'control outputs changed');
  assert.equal(process.version, result.nodeVersion, 'Node version changed');
  assert.equal(realpathSync.native(process.execPath), result.nodePath, 'Node executable path changed');
  assert.deepEqual(parse(join(out, 'spec.json')), actualSpec(), 'actual load subjects changed');
  assert.equal(result.anchor.path, join(out, 'loads/completed.json'), 'load root mismatch');
  assert.deepEqual(parse(join(out, 'request.json')), { anchor: result.anchor, originalStartupMs: result.startedAtMs });
  const before = consume(result.anchor, result.startedAtMs);
  assert.deepEqual(before, parse(join(out, 'verification-before.json')));
  assert.deepEqual(predecessor(), result.prerequisite, 'predecessor replay changed');
  assert.deepEqual(summarize(before), result.summary, 'load summary changed');
  assert.deepEqual(tests(), result.checks, 'per-case replay changed');
  assert.deepEqual(consume(result.anchor, result.startedAtMs), before);
  assert.deepEqual(before, parse(join(out, 'verification-after.json')));
  const finalOutputs = inventory(out); delete finalOutputs['result.json'];
  assert.deepEqual(finalOutputs, result.outputs, 'outputs changed during replay');
  return { revalidated: true, cases: result.checks.cases.length, nativeAdmission: false,
    completeEnvironment: false, signatureTrustVerified: false, instrumentDeployed: false, summary: summarize(before) };
}
const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') console.log(`Check retained binary load declarations and synthetic rejecting controls.
Usage: node controls.mjs NEW_OUTPUT_DIRECTORY
       node controls.mjs --verify RETAINED_OUTPUT_DIRECTORY
Creation is exclusive and preserves partial failure. Verification creates only
scratch fixtures. Neither form signs, resolves or executes candidate binaries.
Replays k236 and all its predecessors with a ten-minute per-launcher cap.
Missing originals refuse without a replacement guest. Static dependency names
are not resolution or complete environment evidence. All native gates stay closed.
The root result.json is the externally trusted output manifest (retain in VCS).
Replay checks each named test and frozen input/output digests. See LOADS.md.
Exit 0: bounded consistency; 1: JSON refusal; 2: usage.
Examples: node controls.mjs /tmp/new-load-controls
          node controls.mjs --verify /tmp/new-load-controls`);
else if ((args.length === 1 && !args[0].startsWith('-')) || (args.length === 2 && args[0] === '--verify')) {
  try { console.log(JSON.stringify(args[0] === '--verify' ? verify(resolve(args[1])) : await generate(resolve(args[0])))); }
  catch (error) { console.error(JSON.stringify({ code: 'LOAD_CONTROLS_REFUSED', reason: error.message, nativeAdmission: false })); process.exitCode = 1; }
} else { console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2; }
