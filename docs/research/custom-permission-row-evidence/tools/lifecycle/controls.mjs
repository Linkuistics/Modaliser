import assert from 'node:assert/strict';
import { mkdirSync, readdirSync, readFileSync, writeFileSync, lstatSync, existsSync, realpathSync } from 'node:fs';
import { resolve, join, relative, dirname, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { PhaseWriter, hash } from '../archive/archive.mjs';
import { LifecycleRecorder } from './record.mjs';
import { inspectRun } from './check.mjs';
import { fixture, plan, interval, harmless } from './fixtures.mjs';

const source = dirname(fileURLToPath(import.meta.url));
const toolsRoot = dirname(source), repo = resolve(source, '../../../../..');
const parse = p => JSON.parse(readFileSync(p));
const write = (p, value) => writeFileSync(p, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
function inventory(root) {
  const files = {};
  function visit(dir) {
    for (const entry of readdirSync(dir).sort()) {
      const path = join(dir, entry), stat = lstatSync(path);
      assert(!stat.isSymbolicLink(), 'inventory does not follow symlinks');
      if (stat.isDirectory()) visit(path);
      else { assert(stat.isFile()); files[relative(root, path)] = hash(readFileSync(path)); }
    }
  }
  visit(root); return files;
}
function inputs(extra = []) {
  const paths = [process.execPath, join(repo, 'Package.swift'),
    ...Object.keys(inventory(source)).map(p => join(source, p)),
    ...Object.keys(inventory(join(toolsRoot, 'archive'))).map(p => join(toolsRoot, 'archive', p)),
    ...Object.keys(inventory(join(toolsRoot, 'archive-k219'))).map(p => join(toolsRoot, 'archive-k219', p)),
    ...extra];
  return Object.fromEntries([...new Set(paths)].sort().map(p => [p, hash(readFileSync(p))]));
}
function recheck(expected) {
  for (const [p, digest] of Object.entries(expected)) assert.equal(hash(readFileSync(p)), digest, 'input changed: ' + p);
}
function command(out, name, executable, args, input, compressed = false) {
  const result = spawnSync(executable, args, { cwd: repo, encoding: 'utf8', input, maxBuffer: 32 * 1024 * 1024 });
  const output = result.stdout ?? '';
  writeFileSync(join(out, name + (compressed ? '.json.gz' : '.log')),
    compressed ? gzipSync(output) : output + (result.stderr ?? ''), { flag: 'wx' });
  write(join(out, name + '-command.json'), { executable, args, exitCode: result.status,
    signal: result.signal, error: result.error?.message ?? null, stderr: result.stderr ?? '' });
  assert.equal(result.status, 0, 'command failed: ' + name);
  return output;
}
function build(out) {
  const swift = command(out, 'swift-path', '/usr/bin/xcrun', ['--find', 'swiftc']).trim();
  const sdk = command(out, 'sdk-path', '/usr/bin/xcrun', ['--show-sdk-path']).trim();
  command(out, 'swift-version', swift, ['--version']);
  command(out, 'os-version', '/usr/bin/sw_vers', []);
  const flags = ['-swift-version', '5', '-sdk', sdk, '-framework', 'AppKit', '-framework', 'ApplicationServices'];
  const scan = JSON.parse(command(out, 'dependency-scan', swift,
    ['-scan-dependencies', ...flags, join(source, 'Monitor.swift')], undefined, true));
  // Freeze all existing file paths named by Swift's transitive scan, including
  // headers, interfaces, overlays and plugins. Generated module cache paths
  // are listed separately; the subsequent full k215 freeze owns toolchain/runtime closure.
  const paths = new Set([realpathSync(swift), '/usr/bin/ld', '/usr/bin/xcrun', join(sdk, 'SDKSettings.json')]);
  const generated = new Set();
  function walk(value) {
    if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === 'object') Object.values(value).forEach(walk);
    else if (typeof value === 'string') {
      for (const path of value.split('#')) if (isAbsolute(path)) {
        if (existsSync(path) && lstatSync(path).isFile()) paths.add(path);
        else if (path.endsWith('.pcm') || path.endsWith('.swiftmodule')) generated.add(path);
      }
    }
  }
  walk(scan);
  const before = inputs([...paths]);
  write(join(out, 'inputs-before.json'), before);
  const binary = join(out, 'monitor');
  command(out, 'build', swift, [...flags, '-warnings-as-errors', join(source, 'Monitor.swift'), '-o', binary]);
  command(out, 'linked-libraries', '/usr/bin/otool', ['-L', binary]);
  command(out, 'help', binary, ['--help']);
  recheck(before);
  write(join(out, 'build-receipt.json'), { binary: 'monitor', sha256: hash(readFileSync(binary)), swift, sdk,
    generatedModulePaths: [...generated].sort(), inputs: before, runtime: 'Guest OS dylibs must be bound by k215 freeze.' });
  return { binary, before };
}
function generate(out) {
  assert(!out.startsWith(source + '/') && out !== source, 'output must be outside frozen source');
  mkdirSync(out);
  command(out, 'k219-revalidation', process.execPath, [join(toolsRoot, 'archive/controls.mjs'), '--verify', join(toolsRoot, 'archive-k219')]);
  const { binary, before } = build(out);
  command(out, 'tests', process.execPath, ['--test', join(source, 'lifecycle.test.mjs'), join(source, 'record.test.mjs')]);
  const raw = parse(join(toolsRoot, 'archive/fixture.json'));
  const cases = [];
  function create(name, mutate, expected = true, changeRaw = null, expectedReason = null) {
    const dir = join(out, name); mkdirSync(dir);
    const rows = fixture(); if (mutate) mutate(rows);
    rows.sort((a, b) => a.ms - b.ms);
    const replayInput = rows.map(row => JSON.stringify(row)).join('\n') + '\n';
    writeFileSync(join(dir, 'replay-input.jsonl'), replayInput, { flag: 'wx' });
    const stream = command(dir, 'replay', binary, ['--replay'], replayInput);
    const emitted = stream.trim().split('\n').map(line => JSON.parse(line));
    assert(emitted.every((row, i) => row.seq === i + 1 && row.session === emitted[0].session), 'native encoder sequence/session');
    assert.equal(emitted[0].mode, 'synthetic', 'replay cannot label native');
    const recorderRoot = join(dir, 'lifecycle');
    const recorder = new LifecycleRecorder(recorderRoot, plan);
    emitted.forEach(row => recorder.append(row));
    const seals = recorder.finish();
    const rawRoot = join(dir, 'worker'); mkdirSync(rawRoot);
    let worker;
    for (const phase of plan) {
      const writer = new PhaseWriter(rawRoot, { ...phase, witnessAfterSequence: '0', deliveryAfterSequence: '0' });
      let snapshot = structuredClone(raw);
      writer.append(snapshot, { startedMs: phase.startMs, completedMs: phase.startMs });
      if (phase.phase === 'measurement' && changeRaw) {
        changeRaw(snapshot);
        writer.append(snapshot, { startedMs: phase.startMs + 100, completedMs: phase.startMs + 100 });
      }
      const receipt = writer.seal({ endedMs: phase.capMs, reason: 'deadline' });
      write(join(rawRoot, phase.phase + '-receipt.json'), receipt);
      if (phase.phase === 'measurement') worker = { directory: join(rawRoot, phase.phase), receipt };
    }
    const input = { lifecycle: plan.map((p, i) => ({ directory: join(recorderRoot, p.phase), receipt: seals[i] })),
      worker, interval, controlProcess: harmless };
    write(join(dir, 'input.json'), input);
    const result = inspectRun(input);
    assert.equal(result.consistent, expected, name + ': ' + JSON.stringify(result));
    if (expectedReason) assert.match(JSON.stringify(result), expectedReason, name);
    write(join(dir, 'result.json'), result);
    cases.push({ name, input: name + '/input.json', result: name + '/result.json' });
  }
  create('positive', null);
  create('departure-return', rows => rows.push({ kind: 'deactivate', ms: 1250, wallMs: 101250, identity: interval.code },
    { kind: 'activate', ms: 1251, wallMs: 101251, identity: interval.code }), false, null, /departure/);
  create('missing-sample', rows => rows.splice(rows.findIndex(r => r.kind === 'sample' && r.ms === 1200), 1), false, null, /sample gap/);
  create('replacement', rows => { rows.find(r => r.ms === 1200).candidate = { ...interval.candidate, start: '200:1' }; }, false, null, /candidate identity/);
  create('process-exit', rows => rows.push({ kind: 'app-exit', ms: 1250, wallMs: 101250, identity: interval.candidate }), false, null, /process lifecycle/);
  create('window-change', rows => rows.push({ kind: 'window-change', ms: 1250, wallMs: 101250 }), false, null, /window event/);
  create('monitor-error', rows => rows.push({ kind: 'error', ms: 1250, wallMs: 101250, reason: 'observer lost' }), false, null, /monitor error/);
  create('missing-setup-control', rows => rows.splice(rows.findIndex(r => r.kind === 'app-exit'), 1), false, null, /harmless process exit/);
  create('slow-acquisition', rows => Object.assign(rows.find(r => r.ms === 1200),
    { startedMs: 1101, frontmostStartedMs: 1101, frontmostCompletedMs: 1101 }), false, null, /sample gap/);
  create('worker-export-skew', null, false, snapshot => {
    snapshot.denialDelivery.events.push({ ...snapshot.denialDelivery.events[0], seq: '3', observation: '3' });
    snapshot.denialDelivery.lastSequence = '3';
  }, /missing matching raw finish/);
  recheck(before);
  write(join(out, 'inputs-after.json'), inputs(Object.keys(before)));
  assert.deepEqual(parse(join(out, 'inputs-after.json')), before);
  write(join(out, 'cases.json'), cases);
  write(join(out, 'result.json'), { version: 1, scope: 'built monitor encoder and offline lifecycle/archive controls',
    inputs: before, outputs: inventory(out), cases: cases.length, nativeAdmission: false, nativeQualification: false });
  return { generated: true, cases: cases.length, nativeAdmission: false, nativeQualification: false };
}
function verify(out) {
  const result = parse(join(out, 'result.json')); recheck(result.inputs);
  const files = inventory(out); delete files['result.json'];
  assert.deepEqual(files, result.outputs, 'retained outputs changed');
  assert.deepEqual(inputs(Object.keys(result.inputs)), result.inputs, 'new or removed dependency');
  for (const row of parse(join(out, 'cases.json'))) {
    assert.deepEqual(inspectRun(parse(join(out, row.input))), parse(join(out, row.result)), 'case changed: ' + row.name);
  }
  const prior = spawnSync(process.execPath, [join(toolsRoot, 'archive/controls.mjs'), '--verify', join(toolsRoot, 'archive-k219')],
    { cwd: repo, encoding: 'utf8' });
  assert.equal(prior.status, 0, prior.stderr);
  return { revalidated: true, cases: result.cases, nativeAdmission: false, nativeQualification: false };
}
const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') {
  console.log(`Build/replay the independent lifecycle monitor without observing a desktop or allocating a guest.
Usage: node controls.mjs NEW_OUTPUT_DIRECTORY
       node controls.mjs --verify RETAINED_OUTPUT_DIRECTORY
Generation exclusively creates outputs; failures retain evidence. Verification replays offline readers and k219/k203.
Exit 0: checks pass. Exit 1: failure. Exit 2: usage. JSON results, never native admission.
Examples: node controls.mjs /tmp/new-lifecycle-controls
          node controls.mjs --verify /tmp/new-lifecycle-controls`);
} else if (args.length === 1 && !args[0].startsWith('--') || args.length === 2 && args[0] === '--verify') {
  try { console.log(JSON.stringify(args[0] === '--verify' ? verify(resolve(args[1])) : generate(resolve(args[0])))); }
  catch (error) { console.error(JSON.stringify({ code: 'CONTROL_FAILED', reason: error.message })); process.exitCode = 1; }
} else {
  console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2;
}
