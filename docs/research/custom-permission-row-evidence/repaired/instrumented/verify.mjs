// Freeze and verify this headless instrument once; later runs only revalidate it.
// Run from the repository root. No app, AX permission or host input is exercised.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const repo = resolve(here, '../../..');
assert.equal(process.cwd(), repo, 'run from the repository root');
const environment = { ...process.env, DEVELOPER_DIR: '/Library/Developer/CommandLineTools' };
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const digest = path => hash(readFileSync(path));
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const write = (name, value) => writeFileSync(resolve(here, name), JSON.stringify(value, null, 2) + '\n');
const sorted = entries => Object.fromEntries(entries.sort(([a], [b]) => a.localeCompare(b)));
const files = directory => readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
  if (['.git', '.build'].includes(entry.name)) return [];
  const path = resolve(directory, entry.name);
  return entry.isDirectory() ? files(path) : entry.isFile() ? [path] : [];
});
const hashPaths = paths => sorted([...new Set(paths)].map(path => [relative(repo, path), digest(path)]));
const buildInventory = () => hashPaths([
  ...files(resolve(repo, 'Sources')), ...files(resolve(repo, '.build/checkouts')),
  ...['Package.swift', 'Package.resolved', '.build/workspace-state.json'].map(path => resolve(repo, path)),
]);

function checkSubject() {
  const build = json(resolve(here, 'candidate-build.json'));
  const subject = json(resolve(here, 'subject.json'));
  assert.equal(subject.task, 'custom-native-permission-verdict-instrument-k178');
  assert.equal(build.variant, 'candidate');
  assert.equal(build.status, 0);
  assert.deepEqual(buildInventory(), build.before, 'production/dependency input drift or incomplete restoration');
  const expected = { ...build.before };
  for (const [injected, source] of Object.entries(subject.replacements)) {
    expected[injected] = digest(resolve(here, source));
  }
  const engine = readFileSync(resolve(repo, 'Sources/Modaliser/SchemeEngine.swift'), 'utf8');
  const marker = '        // Register primitive libraries';
  assert.equal(engine.split(marker).length, 2);
  expected['Sources/Modaliser/SchemeEngine.swift'] = hash(engine.replace(marker,
    '        try context.libraries.register(libraryType: FocusEventExperimentLibrary.self)\n'
    + '        try context.environment.import(FocusEventExperimentLibrary.name)\n' + marker));
  assert.deepEqual(build.during, expected, 'compiled injection differs from the published candidate');
  assert.equal(digest(build.binary), build.binarySHA256, 'compiled binary drift');
  const inherited = json(resolve(here, 'inherited-source.json'));
  const modified = new Set(['NativePermissionProbe.swift', 'PermissionAccessWorker.swift',
    'KeyboardPermissionGate.swift', 'KeyboardCapture.swift', 'InputProbe.swift', 'build.mjs']);
  for (const [path, sha] of Object.entries(inherited)) {
    assert.equal(digest(resolve(repo, path)), sha, 'predecessor changed: ' + path);
    if (!modified.has(basename(path))) {
      assert.equal(digest(resolve(here, basename(path))), sha, 'unexpected copied-input change: ' + path);
    }
  }
  assert.equal(digest(resolve(here, '.swift-format')),
    digest(resolve(repo, 'docs/research/custom-permission-access-evidence/.swift-format')));
  return { build, inherited };
}

function frozenInputs() {
  const { build, inherited } = checkSubject();
  const local = files(here).filter(path => /\.(?:swift|mjs)$/.test(path));
  const artifacts = ['.swift-format', 'subject.json', 'inherited-source.json',
    'candidate-build.json', 'candidate-build.log', 'toolchain.json', 'graph-evidence.json',
    'review.json', 'review-red.json', 'review-red.log', 'native-read-red.log'];
  const documents = ['docs/research/custom-native-permission-verdict-instrument.md',
    'docs/specs/vscode-native-editor-transaction.md',
    'docs/research/custom-permission-access-evidence/.swift-format',
    'docs/research/custom-native-host-evidence/HostAdmission.swift',
    'docs/research/custom-focus-lifetime-evidence/FocusCallbackRoute.swift'];
  return hashPaths([...local, ...artifacts.map(path => resolve(here, path)),
    ...documents.map(path => resolve(repo, path)),
    ...Object.keys(build.before).map(path => resolve(repo, path)),
    ...Object.keys(inherited).map(path => resolve(repo, path))]);
}

function run(name, command, args) {
  const result = spawnSync(command, args, { cwd: repo, env: environment, encoding: 'utf8',
    timeout: 55000, maxBuffer: 16 * 1024 * 1024 });
  const receipt = { name, command, args, status: result.status, signal: result.signal,
    stdout: result.stdout, stderr: result.stderr, error: result.error?.message };
  write(name + '-receipt.json', receipt);
  assert(!result.error, name + ': ' + result.error?.message);
  assert.equal(result.status, 0, name + ': ' + result.stdout + result.stderr);
  process.stdout.write(name + ': passed\n');
  return resolve(here, name + '-receipt.json');
}

const finalPath = resolve(here, 'verification.json');
const mode = process.argv[2] ?? (existsSync(finalPath) ? 'revalidate' : 'freeze');
assert(['freeze', 'revalidate'].includes(mode));
if (mode === 'revalidate') {
  const verification = json(finalPath);
  assert.equal(verification.passed, true);
  assert.equal(verification.nativeQualification, false);
  assert.deepEqual(frozenInputs(), json(resolve(here, 'inputs-before.json')));
  assert.deepEqual(json(resolve(here, 'inputs-before.json')), json(resolve(here, 'inputs-after.json')));
  for (const [path, sha] of Object.entries(verification.receipts)) {
    assert.equal(digest(resolve(repo, path)), sha, 'receipt drift: ' + path);
  }
  console.log(JSON.stringify({ revalidated: true, nativeQualification: false,
    inputCount: verification.inputCount, commands: verification.commands.length }));
} else {
  assert(!existsSync(finalPath), 'a frozen run is immutable; use a new copied subject for revisions');
  const before = frozenInputs();
  write('inputs-before.json', before);
  const checks = ['native-read-check', 'access-check', 'tap-cleanup-check', 'escape-check',
    'replay-check', 'arbitration-check', 'trace-check', 'review-controls'];
  const receipts = checks.map(name => run(name, process.execPath, [resolve(here, name + '.mjs')]));
  receipts.push(run('format', 'xcrun', ['swift-format', 'lint', '--strict',
    '--configuration', resolve(here, '.swift-format'),
    ...['KeyboardPermissionGate.swift', 'PermissionAccessWorker.swift', 'NativePermissionProbe.swift']
      .map(path => resolve(here, path))]));
  const after = frozenInputs();
  write('inputs-after.json', after);
  assert.deepEqual(after, before, 'an input changed during the verification run');
  const results = ['native-read-check.json', 'access-check.json', 'tap-cleanup-check.json',
    'escape-check.json', 'replay-check.json', 'trace-check.json', 'review-check.json',
    'inputs-before.json', 'inputs-after.json'];
  const { build, inherited } = checkSubject();
  write('verification.json', {
    task: 'custom-native-permission-verdict-instrument-k178',
    passed: true, nativeQualification: false, guest: null,
    inputCount: Object.keys(before).length, inheritedInputs: Object.keys(inherited).length,
    binarySHA256: build.binarySHA256, commands: [...checks, 'format'],
    receipts: hashPaths([...receipts, ...results.map(path => resolve(here, path))]),
    scope: 'Exact candidate and controlled native/evaluator boundaries; full experiment build verified. No native cohort.',
  });
  console.log(JSON.stringify({ frozen: true, inputCount: Object.keys(before).length,
    nativeQualification: false, binarySHA256: build.binarySHA256 }));
}
