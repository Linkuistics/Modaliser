// Offline execution receipts. Never launches an app or reserves a guest.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, relative, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
const root = resolve('docs/research/custom-permission-row-evidence/repaired');
const subject = resolve(root, 'instrumented');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const digest = path => hash(readFileSync(path));
const json = path => JSON.parse(readFileSync(path));
const save = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
function inventory(directory) {
  return Object.fromEntries(readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    if (['.git', '.build'].includes(entry.name)) return [];
    const path = resolve(directory, entry.name);
    return entry.isDirectory() ? Object.entries(inventory(path))
      : entry.isFile() ? [[relative(process.cwd(), path), digest(path)]] : [];
  }).sort(([a], [b]) => a.localeCompare(b)));
}
const production = () => ({ ...inventory('Sources'), ...inventory('.build/checkouts'),
  ...Object.fromEntries(['Package.swift', 'Package.resolved', '.build/workspace-state.json'].map(path => [path, digest(path)])) });
const inputs = () => ({ ...inventory(subject), ...inventory(resolve(root, 'baseline')),
  [relative(process.cwd(), resolve(root, 'audit-result.json'))]: digest(resolve(root, 'audit-result.json')),
  [relative(process.cwd(), resolve(root, 'instrument-copy-map.json'))]: digest(resolve(root, 'instrument-copy-map.json')),
  [relative(process.cwd(), resolve(root, 'instrument.mjs'))]: digest(resolve(root, 'instrument.mjs')),
  [relative(process.cwd(), resolve(root, 'causal-mutation-check.mjs'))]: digest(resolve(root, 'causal-mutation-check.mjs')),
  'docs/specs/native-permission-row-entry.md': digest('docs/specs/native-permission-row-entry.md') });

function command(output, name, executable, args, timeout = 120000) {
  const start = new Date().toISOString();
  const run = spawnSync(executable, args, { encoding: 'utf8', timeout, maxBuffer: 32 * 1024 * 1024 });
  const log = resolve(output, name + '.log');
  writeFileSync(log, run.stdout + run.stderr, { flag: 'wx' });
  const receipt = { executable, args, cwd: process.cwd(), start, end: new Date().toISOString(),
    status: run.status, signal: run.signal, error: run.error?.message ?? null, log, logSHA256: digest(log) };
  save(resolve(output, name + '.json'), receipt);
  assert.equal(run.status, 0, `${name} failed; inspect ${log}. Retain this output and use a new directory after correction.`);
  return receipt;
}

function controls(output) {
  const temporary = mkdtempSync('/tmp/modaliser-k201-controls-');
  const copied = resolve(temporary, 'subject');
  cpSync(subject, copied, { recursive: true });
  const before = inventory(copied);
  save(resolve(output, 'temporary-before.json'), before);
  const programs = ['native-read-check', 'access-check', 'tap-cleanup-check', 'escape-check', 'replay-check',
    'arbitration-check', 'trace-check', 'review-controls', 'causal-check', 'generation-check', 'overhead-check'];
  try {
    for (const name of programs) {
      command(output, name, process.execPath, [resolve(copied, name + '.mjs')]);
    }
    command(output, 'causal-mutations', process.execPath, [resolve(root, 'causal-mutation-check.mjs'), copied]);
    const after = inventory(copied);
    const allowed = new Set(['native-read-check.json', 'access-check.json', 'tap-cleanup-check.json', 'escape-check.json',
      'replay-check.json', 'trace-check.json', 'review-check.json', 'causal-check.json', 'generation-check.json', 'overhead-check.json']);
    for (const path of new Set([...Object.keys(before), ...Object.keys(after)])) {
      if (!allowed.has(basename(path))) assert.equal(after[path], before[path], 'control changed undeclared input: ' + path);
    }
    save(resolve(output, 'temporary-after.json'), after);
    for (const name of allowed) cpSync(resolve(copied, name), resolve(output, 'output-' + name));
    return { programs: [...programs, 'causal-mutations'], temporary, nativeQualification: false };
  } finally { rmSync(temporary, { recursive: true, force: true }); }
}

function build(output) {
  const audit = json(resolve(root, 'audit-result.json'));
  const retained = json(resolve(root, 'baseline/candidate-build.json'));
  const rejected = json(resolve(root, 'references/rejected-candidate-build.json'));
  const before = production();
  assert.deepEqual(before, retained.before, 'production/dependencies differ from retained build input');
  const sourceMap = Object.fromEntries(Object.entries(audit.replacements).map(([target, value]) =>
    [target, { source: resolve(subject, basename(value.copy)), baselineSHA256: value.sha256,
      sha256: digest(resolve(subject, basename(value.copy))) }]));
  const enginePath = 'Sources/Modaliser/SchemeEngine.swift';
  const engineOriginal = readFileSync(enginePath);
  const marker = '        // Register primitive libraries';
  assert.equal(engineOriginal.toString().split(marker).length, 2);
  const engine = Buffer.from(engineOriginal.toString().replace(marker,
    '        try context.libraries.register(libraryType: FocusEventExperimentLibrary.self)\n'
    + '        try context.environment.import(FocusEventExperimentLibrary.name)\n' + marker));
  const injections = [[enginePath, engine], ...Object.entries(sourceMap).map(([path, value]) => [path, readFileSync(value.source)])];
  const originals = new Map();
  for (const [path] of injections) {
    if (!before[path]) assert(!existsSync(path), 'refuse to overwrite generated path: ' + path);
    originals.set(path, before[path] ? readFileSync(path) : null);
  }
  save(resolve(output, 'before.json'), before);
  save(resolve(output, 'replacement-map.json'), { sourceMap, engine: { path: enginePath,
    before: hash(engineOriginal), injected: hash(engine), marker } });
  const written = [];
  let result;
  try {
    for (const [path, bytes] of injections) { writeFileSync(path, bytes); written.push([path, bytes]); }
    const during = production();
    const expected = { ...before, ...Object.fromEntries(injections.map(([path, bytes]) => [path, hash(bytes)])) };
    assert.deepEqual(during, expected, 'unexpected build input replacement');
    for (const entry of audit.bootstrap) {
      assert.equal(during[entry.path], entry.sha256, 'bootstrap changed in actual build inputs');
      assert.equal(retained.before[entry.path], entry.sha256);
      assert.equal(rejected.before[entry.path], entry.sha256);
    }
    save(resolve(output, 'during.json'), during);
    save(resolve(output, 'bootstrap.json'), audit.bootstrap);
    command(output, 'swift-build', 'swift', ['build', '-c', 'debug'], 1200000);
    assert.deepEqual(production(), during, 'build inputs moved during compilation');
    const binaryRoot = mkdtempSync('/tmp/modaliser-k201-candidate-');
    const binary = resolve(binaryRoot, 'Modaliser');
    cpSync('.build/debug/Modaliser', binary);
    const binarySHA256 = digest(binary);
    assert.notEqual(binarySHA256, retained.binarySHA256, 'instrumented bytes reused repaired reference identity');
    assert.notEqual(binarySHA256, rejected.binarySHA256, 'instrumented bytes reused rejected reference identity');
    result = { binary, binarySHA256, references: { repaired: retained.binarySHA256, rejected: rejected.binarySHA256 },
      bootstrap: audit.bootstrap, nativeQualification: false };
  } finally {
    const errors = [];
    for (const [path, bytes] of written.reverse()) {
      if (!existsSync(path) || digest(path) !== hash(bytes)) { errors.push(path); continue; }
      const original = originals.get(path);
      if (original === null) rmSync(path); else writeFileSync(path, original);
    }
    const after = production();
    save(resolve(output, 'after.json'), after);
    assert.equal(errors.length, 0, 'concurrent edits retained; inspect and restore other owned injections: ' + errors.join(', '));
    assert.deepEqual(after, before, 'production restoration mismatch');
  }
  return result;
}

if (process.argv.includes('--help')) {
  console.log(`Freeze offline controls or a full separate candidate build; never launch a GUI or guest.
Usage: node docs/research/custom-permission-row-evidence/repaired/instrument.mjs <controls|build> <new-output-directory>
Each output directory must not exist. Partial runs are retained; never overwrite or resume them.
Build temporarily injects the audited replacements into Sources and restores only its own bytes in finally.
Do not run concurrently with another source writer/build. Abrupt process termination may require manual restoration using before.json.
JSON stdout reports the result; JSON stderr and exit 1 report failure. Exit 0 is offline success, never native admission.
Examples:
  node docs/research/custom-permission-row-evidence/repaired/instrument.mjs controls /tmp/k201-controls-new
  node docs/research/custom-permission-row-evidence/repaired/instrument.mjs build /tmp/k201-build-new`);
} else {
  const [action, directory, extra] = process.argv.slice(2);
  let output, before, created = false;
  try {
    assert(['controls', 'build'].includes(action) && directory && !extra, 'use --help for controls/build and a new output directory');
    output = resolve(directory);
    assert(!existsSync(output), 'output exists; retain it and choose a new directory');
    assert(!output.startsWith(subject + '/') && !output.startsWith(resolve(root, 'baseline') + '/'),
      'output must be outside immutable subject trees');
    mkdirSync(output, { recursive: true });
    created = true;
    before = inputs();
    save(resolve(output, 'inputs-before.json'), before);
    command(output, 'audit-revalidate', process.execPath, [resolve(root, 'run-audit.mjs'), 'revalidate']);
    const versions = [['node', ['--version']], ['swift', ['--version']], ['xcrun', ['--show-sdk-path']],
      ['xcrun', ['--show-sdk-version']], ['sw_vers', []]];
    for (const [index, [executable, args]] of versions.entries()) command(output, 'toolchain-' + index, executable, args);
    const result = action === 'controls' ? controls(output) : build(output);
    const after = inputs();
    save(resolve(output, 'inputs-after.json'), after);
    assert.deepEqual(after, before, 'instrument/baseline inputs changed during run');
    save(resolve(output, 'result.json'), { action, passed: true, result, nativeAdmission: false });
    console.log(JSON.stringify({ output, action, passed: true, result, nativeAdmission: false }));
  } catch (error) {
    if (created && !existsSync(resolve(output, 'failure.json'))) {
      save(resolve(output, 'failure.json'), { action, error: error.message, nativeAdmission: false });
    }
    console.error(JSON.stringify({ code: 'INSTRUMENT_FAILED', error: error.message, output, nativeAdmission: false }));
    process.exitCode = 1;
  }
}
