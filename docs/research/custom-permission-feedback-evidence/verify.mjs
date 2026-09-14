// Offline oracles consume the recorded runtime observations, not event claims alone.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { verifyDenial } from './denial.mjs';
import { verify } from './layout-trial.mjs';
const root = new URL('.', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');
const json = name => JSON.parse(read(name + '.json'));
const sample = name => json(name + '-state');
const digest = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const cohort = ['final-denial', 'final-departure-denial', 'final-disposal-denial'];
for (const name of cohort) {
  const result = json(name + '-check');
  verifyDenial(sample(name + '-start'), sample(name + '-refused'), result.started, result.marker);
}
const red = json('red-denial-check');
assert.throws(() => verifyDenial(sample('red-denial-start'), sample('red-denial-refused'), red.started, red.marker),
  /actual denial must explain how to restore permission/);
const green = json('final-denial-check');
const start = sample('final-denial-start');
const refused = sample('final-denial-refused');
for (const [name, mutate] of [
  ['missing notice', value => { value.host.feedback = null; }],
  ['false authority', value => { value.host.ready = true; }],
  ['replayed row', value => { value.host.events.push({ seq: value.host.lastSequence + 1, name: 'admitted' }); }],
  ['wrong saved token', value => { value.host.events.findLast(event => event.name === 'refused-unavailable').token += 1; }],
  ['input leakage', value => { value.terminal += 'leak'; }],
]) {
  const changed = structuredClone(refused); mutate(changed);
  assert.throws(() => verifyDenial(start, changed, green.started, green.marker), name);
}
const retry = json('final-explicit-retry');
verify(retry, sample(retry.name + '-start'), sample(retry.name + '-before'), sample(retry.name + '-after'));
for (const name of ['final-tracking', 'final-departure', 'final-disposal']) assert(json(name + '-check').passed);
assert(json('final-tracking-check').mode.includes('Tracking'));
const trackedUI = json('final-tracking-expiry-ui');
assert(!trackedUI.windows.some(window => window.title === 'Accessibility permission is required'));
for (const name of ['final-tracking-closed', 'final-departed', 'final-disposed']) {
  const host = sample(name).host;
  for (const field of ['originWanted', 'watching', 'axWatching', 'ready', 'bindingRunning']) assert.equal(host[field], false, name + ': ' + field);
  assert.equal(host.feedback, null); assert.equal(host.renderedFeedback, null); assert.equal(host.retained, 0);
}
const pid = start.host.events.find(event => event.name === 'boot').pid;
for (const name of ['final-denial-refused', 'final-restored-idle', 'final-explicit-retry-after', 'final-departed', 'final-disposed', 'final-disposal-restored']) {
  assert.equal(sample(name).host.events.find(event => event.name === 'boot').pid, pid, 'one final candidate process');
}
for (const name of ['final-restored-idle', 'final-departure-restored', 'final-disposal-restored']) {
  const host = sample(name).host;
  const lastRefusal = host.events.findLast(event => event.name === 'refused-unavailable');
  assert(!host.events.some(event => event.seq > lastRefusal.seq && ['admitted', 'binding-ready', 'native-enter'].includes(event.name)), 'restoration never replays');
}
const processes = phase => read('processes-' + phase + '.txt').trim().split('\n')
  .filter(line => /^\s*\d+\s/.test(line) && (/\/Applications\/Modaliser.app\/Contents\/MacOS\/Modaliser$/.test(line) || /\/Applications\/Visual Studio Code.app\/Contents\/MacOS\/Code --user-data-dir/.test(line)));
assert.equal(processes('before').length, 2, 'both main process identities');
assert.deepEqual(processes('after'), processes('before'), 'Code and Modaliser processes unchanged');
assert.equal(read('final-after-identity.txt'), read('final-before-identity.txt'), 'all deployed input bytes unchanged');
const frozen = json('measurement-before');
assert.deepEqual(json('measurement-after').inputs, frozen.inputs);
for (const [path, hash] of Object.entries(frozen.inputs)) assert.equal(digest(new URL(path, root)), hash, path);
const build = json('final-build');
assert.equal(build.status, 0);
assert.equal(digest(new URL('FocusExperiment.swift', root)), build.experimentSHA256);
for (const [path, hash] of Object.entries(build.before)) assert.equal(digest(path), hash, 'restored build input: ' + path);
const binary = json('final-binary-identity');
assert.equal(binary.compiled.sha256, build.binarySHA256);
assert.equal(binary.compiled.normalizedSHA256, binary.deployed.normalizedSHA256);
assert(read('final-before-identity.txt').includes(binary.deployed.sha256 + '  /Applications/Modaliser.app/Contents/MacOS/Modaliser\n'));
console.log('PASS: inherited failure; three actual denials; five rejected corruptions; native image retry; tracking expiry, departure, disposal; fixed processes and input identities');
