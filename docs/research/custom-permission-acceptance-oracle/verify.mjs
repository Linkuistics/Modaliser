// Offline acceptance of frozen observations; never drives the guest.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { verifyCohort } from '../custom-permission-acceptance-evidence/settled-check.mjs';
import { verifyLifecycle } from '../custom-permission-acceptance-evidence/lifecycle.mjs';
import { verifyAttempts, attemptCounterexamples } from './attempts-check.mjs';
import { settledCounterexamples, lifecycleCounterexamples } from '../custom-permission-acceptance-evidence/oracle-check.mjs';
const root = new URL('../custom-permission-acceptance-evidence/', import.meta.url);
const read = name => JSON.parse(readFileSync(new URL(name, root)));
const text = name => readFileSync(new URL(name, root), 'utf8');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const oracle = JSON.parse(readFileSync(new URL('manifest.json', import.meta.url)));
for (const [name, digest] of Object.entries(oracle.inputs)) {
  assert.equal(hash(readFileSync(new URL(name, import.meta.url))), digest, 'offline oracle identity');
}
const label = process.argv[2] ?? 'final';
const result = read(label + '-cohort.json');
const states = Object.fromEntries(Object.entries(result.phases).map(([name, phase]) =>
  [name, { before: read(phase.before + '-state.json'), after: read(phase.after + '-state.json') }]));
const summary = verifyCohort(result, states);
const rejected = settledCounterexamples(result, states);
if (label.startsWith('pilot-')) {
  const lifecycle = existsSync(new URL(label + '-retry.json', root)) && read(label + '-retry.json').ended
    ? { proof: verifyLifecycle(label), rejected: lifecycleCounterexamples(label, name => read(name + '.json')) } : null;
  console.log(JSON.stringify({ label, summary, rejected, lifecycle }));
  process.exit(0);
}
const before = read('measurement-before.json'), after = read('measurement-after.json');
assert.deepEqual(after.inputs, before.inputs);
assert(Date.parse(before.time) < Date.parse(result.started));
assert(Date.parse(after.time) > Date.parse(result.ended));
for (const [path, digest] of Object.entries(before.inputs)) assert.equal(hash(readFileSync(new URL(path, root))), digest, path);
const build = read('candidate-build.json'), subject = read('subject.json');
const priorInterval = read(subject.priorInterval.path);
assert.equal(hash(readFileSync(new URL(subject.priorInterval.path, root))), subject.priorInterval.sha256);
for (const [name, digest] of Object.entries(priorInterval.archived)) {
  assert.equal(hash(readFileSync(new URL('initial-interval/' + name, root))), digest, 'retained first interval: ' + name);
}
const initialAttempt = read('initial-interval/' + priorInterval.attempt + '-attempt.json');
assert.equal(initialAttempt.status, 'complete');
assert.deepEqual(initialAttempt.evidence, read('initial-interval/' + priorInterval.attempt + '-edge.json'));
for (const [path, source] of Object.entries(subject.replacements)) {
  assert.equal(build.during[path], hash(readFileSync(new URL(source, root))), path);
}
for (const [path, digest] of Object.entries(build.before)) assert.equal(hash(readFileSync(path)), digest, path + ': restored build input');
const binary = read('candidate-binary-identity.json');
assert.equal(binary.compiled.sha256, build.binarySHA256);
assert.equal(binary.compiled.normalizedSHA256, binary.deployed.normalizedSHA256);
assert.equal(text('final-before-identity.txt'), text('final-after-identity.txt'));
const inventory = text('final-before-identity.txt').trim().split('\n');
assert(inventory.includes(binary.deployed.sha256 + '  /Applications/Modaliser.app/Contents/MacOS/Modaliser'));
assert(inventory.includes(read('helper-build.json').binarySHA256 + '  /tmp/k160-permission-stimulus'));
for (const [source, deployed] of [
  ['runtime-profile/settings.json', '/tmp/k141-profile/User/settings.json'],
  ['fixture/keybindings.json', '/tmp/k141-profile/User/keybindings.json'],
  ['config.scm', '/Users/admin/.config/modaliser/config.scm'],
  ['fixture/runtime.mjs', '/tmp/k141-runtime.mjs'], ['fixture/terminal.mjs', '/tmp/k141-terminal.mjs'],
  ['fixture/request.mjs', '/tmp/k148-request.mjs'], ['fixture/dispose-trigger.mjs', '/tmp/k148-dispose-trigger.mjs'],
  ['fixture/matrix-trigger.mjs', '/tmp/k154-matrix-trigger.mjs'], ['fixture/focus.svg', '/tmp/k141-one/focus.svg'],
  ['fixture/observer.cjs', '/tmp/k141-extensions/fixture.k41-observer/observer.cjs'],
  ['fixture/package.json', '/tmp/k141-extensions/fixture.k41-observer/package.json'],
]) assert(inventory.includes(hash(readFileSync(new URL(source, root))) + '  ' + deployed), source + ': exact deployed input');
const sys = inventory.filter(row => row.includes('/.config/modaliser/sys/'));
assert.equal(sys.length, 93);
for (const row of sys) {
  const [digest, path] = row.split('  ');
  assert.equal(hash(readFileSync(new URL('runtime-sys/sys/' + path.split('/.config/modaliser/sys/')[1], root))), digest);
}
const bounds = {before: before.time, after: after.time};
const exclusions = existsSync(new URL('exclusions.json', root)) ? read('exclusions.json').final : [];
const attemptFiles = Object.fromEntries(readdirSync(root).filter(name =>
  /-(attempt|edge|edge-before-state|edge-after-state)\.json$/.test(name)).map(name => [name, text(name)]));
const {edges, attempted, excluded} = verifyAttempts(subject, attemptFiles, bounds, exclusions);
assert(subject.priorInterval.consumedAttempts + attempted.length <= 3, 'original overall attempt bound');
for (const edge of edges) {
  assert.equal(edge.process, summary.granted.process); assert.equal(edge.targetPID, summary.granted.targetPID);
}
const attemptRejected = attemptCounterexamples(subject, attemptFiles, bounds, exclusions);
const lifecycle = verifyLifecycle(label, name => read(name + '.json'), bounds);
assert.equal(lifecycle.pid, summary.granted.process);
const lifecycleRejected = lifecycleCounterexamples(label, name => read(name + '.json'), bounds);
for (const pid of [summary.granted.process, summary.granted.targetPID]) {
  const rows = phase => text('processes-final-' + phase + '.txt').split('\n').filter(row => row.trim().startsWith(pid + ' '));
  assert.equal(rows('before').length, 1); assert.deepEqual(rows('after'), rows('before'));
}
const output = { task: subject.task, verifiedAt: new Date().toISOString(), oracle, summary, edges, lifecycle,
  returns: lifecycle.returns, attempted, excluded, priorInterval: {path: subject.priorInterval.path, reason: priorInterval.reason},
  rejected, lifecycleRejected, attemptRejected, hostInputs: Object.keys(before.inputs).length,
  guestInputs: inventory.length, qualification: 'accepted transition loss; settled input, stale-input cleanup, notice lifetime and explicit painted-image retry' };
writeFileSync(new URL('verification.json', root), JSON.stringify(output, null, 2) + '\n');
console.log(JSON.stringify(output, null, 2));
