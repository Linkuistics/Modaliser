import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync, readdirSync, lstatSync, realpathSync } from 'node:fs';
import { resolve, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';
import { createLinkFreeze, verifyLinkFreeze } from './link-freeze.mjs';
import { hash } from '../freeze/freeze.mjs';

const source = dirname(fileURLToPath(import.meta.url)), tools = dirname(source);
const repo = resolve(source, '../../../../..');
const parse = path => JSON.parse(readFileSync(path));
const write = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
function inventory(root) {
  const files = {};
  function walk(path) {
    const stat = lstatSync(path);
    assert(!stat.isSymbolicLink(), 'control output symlink');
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
const predecessor = out => run('predecessor', [join(tools, 'freeze/controls.mjs'), '--verify', join(tools, 'freeze-k221')], out);
const tests = out => run('tests', ['--test', '--test-reporter=tap', join(source, 'link-freeze.test.mjs')], out);
const consume = (anchor, started) => verifyLinkFreeze(anchor.path, anchor.sha256, started, anchor.publishedAtMs);

async function generate(out, linkedInput) {
  mkdirSync(out);
  assert(lstatSync(linkedInput).isSymbolicLink(), 'supply an actual symbolic link as LINKED_INPUT');
  assert.equal(realpathSync.native(linkedInput), realpathSync.native(process.execPath), 'LINKED_INPUT must resolve to the running Node executable');
  // Prerequisite replay is separate from the measured filesystem test interval.
  // Its transitive subject checks remain owned by the unchanged k221 verifier.
  const prerequisite = predecessor(out);
  const plan = join(out, 'inputs.json');
  write(plan, { version: 1, roots: [source, join(tools, 'freeze'), join(tools, 'freeze-k221'), linkedInput], exclusions: [] });
  const anchor = createLinkFreeze(plan, join(out, 'freeze'));
  while (Date.now() <= anchor.publishedAtMs) await setTimeout(1);
  const startedAtMs = Date.now(), before = consume(anchor, startedAtMs);
  assert(before.links > 0, 'actual linked input was not recorded');
  write(join(out, 'verification-before.json'), before);
  const checks = tests(out);
  const after = consume(anchor, startedAtMs);
  assert.deepEqual(after, before, 'measured inputs changed');
  write(join(out, 'verification-after.json'), after);
  const result = { version: 1, nodeVersion: process.version, anchor, startedAtMs, linkedInput,
    prerequisite, checks, outputs: inventory(out), nativeAdmission: false, nativeQualification: false, guestSlotsReserved: 0 };
  write(join(out, 'result.json'), result);
  return { generated: true, cases: checks.cases.length, links: before.links, nativeAdmission: false };
}
function verify(out) {
  const result = parse(join(out, 'result.json')), outputs = inventory(out);
  delete outputs['result.json'];
  assert.deepEqual(outputs, result.outputs, 'control outputs changed');
  assert.equal(process.version, result.nodeVersion, 'Node version changed');
  assert.equal(realpathSync.native(result.linkedInput), realpathSync.native(process.execPath), 'Node executable changed');
  assert.deepEqual(predecessor(), result.prerequisite, 'predecessor replay changed');
  const before = consume(result.anchor, result.startedAtMs);
  assert.deepEqual(before, parse(join(out, 'verification-before.json')));
  assert.deepEqual(tests(), result.checks, 'per-case replay changed');
  assert.deepEqual(consume(result.anchor, result.startedAtMs), before);
  assert.deepEqual(before, parse(join(out, 'verification-after.json')));
  return { revalidated: true, cases: result.checks.cases.length, links: before.links, nativeAdmission: false };
}
const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') console.log(`Exercise link-aware input freezing and revalidate k221 without guest operations.
Usage: node controls.mjs NEW_OUTPUT_DIRECTORY LINKED_NODE_EXECUTABLE
       node controls.mjs --verify RETAINED_OUTPUT_DIRECTORY
Creation is exclusive and preserves partial failures. Supply an actual symlink to
the running Node executable. It is frozen alongside these tools and k221 artifacts.
The predecessor replay precedes the measured filesystem-control interval.
Verify is read-only except private disposable test fixtures; it compares every
named outcome, exact input/output hashes, and the original start/publication anchor.
Selected actual inputs establish filesystem behavior, never full environment closure.
Exit 0: passed; 1: refusal; 2: usage.
Examples: node controls.mjs /tmp/new-link-controls /opt/homebrew/bin/node
          node controls.mjs --verify /tmp/new-link-controls`);
else if (args.length === 2) {
  try { console.log(JSON.stringify(args[0] === '--verify' ? verify(resolve(args[1])) : await generate(resolve(args[0]), resolve(args[1])))); }
  catch (error) { console.error(JSON.stringify({ code: 'CONTROL_REFUSED', reason: error.message, nativeAdmission: false })); process.exitCode = 1; }
} else { console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2; }
