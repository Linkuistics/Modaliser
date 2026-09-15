// Bounded coordination verification. Runtime subjects remain unqualified.
// First run records one immutable input interval; later runs validate that
// interval and its receipts without replacing it or rerunning guest actions.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';

const repo = process.cwd();
const here = resolve('docs/research/custom-permission-access-evidence');
const local = name => resolve(here, name);
const readJSON = path => JSON.parse(readFileSync(path));
const sha = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const save = (name, value) => writeFileSync(local(name), JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
const build = readJSON(local('candidate-build.json'));
const subject = readJSON(local('subject.json'));
const files = directory => readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
  const path = resolve(directory, entry.name);
  return entry.isDirectory() ? files(path) : entry.isFile() ? [path] : [];
});
const inputs = () => {
  const paths = [
    ...files(here).filter(path => {
      const name = relative(here, path);
      return /^(fixture|runtime-sys|runtime-profile)\//.test(name) ||
        (!name.includes('/') && (/\.(swift|mjs|scm)$/.test(name) || name === '.swift-format'));
    }),
    ...['subject.json', 'candidate-build.json', 'helper-build.json', 'build-environment.json',
      'setup-archives.json', 'guest-environment.json', 'review.json', 'inherited-inputs.json',
      'graph-evidence.json', 'setup-exclusion.json', 'development-exclusions.json', 'vm-stop.json'].map(local),
    resolve('docs/research/custom-native-permission-coordination.md'),
    resolve('docs/specs/vscode-native-editor-transaction.md'),
    ...Object.keys(build.before).map(path => resolve(repo, path)),
    ...Object.values(subject.replacements).map(local),
  ];
  return Object.fromEntries([...new Set(paths)].sort().map(path => [relative(repo, path), sha(path)]));
};

assert.equal(build.status, 0);
for (const [path, expected] of Object.entries(build.before)) {
  assert.equal(sha(resolve(repo, path)), expected, 'original build input changed: ' + path);
}
for (const [injected, source] of Object.entries(subject.replacements)) {
  assert.equal(build.during[injected], sha(local(source)), 'built candidate source mismatch: ' + source);
}
for (const path of Object.keys(build.during).filter(path => path.startsWith('Sources/') && !(path in build.before))) {
  assert(!existsSync(resolve(repo, path)), 'temporary injection not removed: ' + path);
}
const binaryPresent = existsSync(build.binary);
if (binaryPresent) assert.equal(sha(build.binary), build.binarySHA256, 'compiled binary changed');
assert.equal(readJSON(local('vm-stop.json')).stopped, true);

const current = inputs();
if (existsSync(local('verification.json'))) {
  const record = readJSON(local('verification.json'));
  assert.equal(record.passed, true);
  assert.deepEqual(readJSON(local('coordination-before.json')).inputs, current, 'retained inputs changed');
  assert.deepEqual(readJSON(local('coordination-after.json')).inputs, current);
  for (const [name, expected] of Object.entries(record.receiptHashes)) assert.equal(sha(local(name)), expected, name);
  console.log(JSON.stringify({ passed: true, mode: 'retained interval revalidated', inputs: Object.keys(current).length,
    originalBuildInputs: Object.keys(build.before).length, binaryPresent, runtimeQualified: false }));
  process.exit(0);
}

assert(binaryPresent, 'first verification requires the compiled candidate binary');
save('coordination-before.json', { scope: 'host coordination checks only', at: new Date().toISOString(), inputs: current });
const env = { ...process.env, DEVELOPER_DIR: '/Library/Developer/CommandLineTools' };
const commands = [];
for (const name of ['access-check', 'tap-cleanup-check', 'escape-check', 'replay-check', 'arbitration-check']) {
  const command = ['node', local(name + '.mjs')];
  const run = spawnSync(command[0], command.slice(1), { encoding: 'utf8', env, timeout: 60000 });
  commands.push({ command: ['node', relative(repo, command[1])], status: run.status,
    stdout: run.stdout, stderr: run.stderr, error: run.error?.message });
  assert.equal(run.status, 0, name + ': ' + run.stdout + run.stderr);
  if (name === 'arbitration-check') save('arbitration-check.json', JSON.parse(run.stdout));
}
const formatted = ['PermissionAccessWorker.swift', 'NativePermissionProbe.swift', 'KeyboardPermissionGate.swift',
  'access-worker-check.swift', 'gate-check.swift'];
const formatArgs = ['swift-format', 'lint', '--strict', '--configuration', local('.swift-format'), ...formatted.map(local)];
const format = spawnSync('xcrun', formatArgs, { encoding: 'utf8', env });
commands.push({ command: ['xcrun', ...formatArgs.map(path => path.startsWith(repo) ? relative(repo, path) : path)],
  status: format.status, stdout: format.stdout, stderr: format.stderr });
assert.equal(format.status, 0, format.stderr);

const after = inputs();
assert.deepEqual(after, current, 'coordination inputs changed during checks');
save('coordination-after.json', { scope: 'host coordination checks only', at: new Date().toISOString(), inputs: after });
const receiptNames = ['access-check.json', 'tap-cleanup-check.json', 'escape-check.json', 'replay-check.json',
  'arbitration-check.json', 'candidate-build.log'];
const record = { passed: true, runtimeQualified: false, binaryDeployed: false,
  inputCount: Object.keys(current).length, originalBuildInputs: Object.keys(build.before).length,
  binarySHA256: build.binarySHA256, commands,
  receiptHashes: Object.fromEntries(receiptNames.map(name => [name, sha(local(name))])),
  limits: 'Deterministic sources/seams only; inherited runtime copies unverified in setup clone; k174 owns native acceptance.' };
save('verification.json', record);
console.log(JSON.stringify({ passed: true, inputs: record.inputCount, originalBuildInputs: record.originalBuildInputs,
  checks: commands.length, runtimeQualified: false, binaryDeployed: false }));
