// Verify the retained final cohort without driving a desktop.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const here = 'docs/research/custom-source-binding-evidence';
const read = name => JSON.parse(readFileSync(`${here}/${name}`));
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const names = ['positive', 'close', 'hidden-marker', 'missing-marker', 'invalid-frame',
  'positive-second', 'wrong-admission', 'positive-window', 'window-change', 'other-peer',
  'positive-replacement-start', 'replacement', 'stale-peer', 'positive-after-replacement',
  'stale-cookie', 'app-drain', 'unfocused', 'positive-final', 'dispose'];
const inputs = new Map();
const records = names.map(name => read(`cohort-${name}.json`));
for (const record of [...records, read('overlay.json')]) {
  assert.equal(record.passed, true, record.failure ?? record.trial);
  assert.equal(record.inputsUnchanged, true);
  for (const state of [record.before, ...(record.steps ?? []).map(step => step.state), record.after]) {
    assert.equal(state.error, null);
    assert.equal(state.dropped, 0);
    assert.equal(state.lastSequence, state.events.length, 'complete event sequence');
    state.events.forEach((event, index) => assert.equal(event.seq, index + 1));
  }
  for (const [path, value] of Object.entries(record.localInputs)) {
    if (inputs.has(path)) assert.equal(value, inputs.get(path), `cohort input changed: ${path}`);
    inputs.set(path, value);
  }
}
const events = record => record.after.events.filter(event => event.seq > record.before.lastSequence);
function noReadiness(record) {
  assert(!events(record).some(event => event.name === 'binding-ready'), 'invalid source must never publish readiness');
}
for (const name of ['hidden-marker', 'missing-marker', 'invalid-frame', 'other-peer', 'stale-peer', 'unfocused']) {
  noReadiness(records.find(record => record.trial === name));
}
const positives = records.filter(record => record.label === 'positive');
for (const record of positives) {
  const observed = events(record).find(event => event.name === 'binding-observed');
  const ready = events(record).find(event => event.name === 'binding-ready');
  assert(observed && ready && observed.seq < ready.seq);
  assert.equal(observed.peer, record.details.peer);
  assert.equal(observed.pid, record.details.native.pid);
  assert.equal(record.details.native.pid, record.details.repeat.pid);
  assert.equal(record.details.native.title, record.details.repeat.title);
}
assert.equal(new Set(positives.map(record => record.details.marker)).size, positives.length,
  'each replacement must obtain a fresh marker');
const window = records.find(record => record.label === 'window-change');
assert.equal(window.details.native.pid, window.details.other.pid);
assert.notEqual(window.details.native.title, window.details.other.title);
assert.notEqual(window.details.originalPeer, window.details.newPeer);
for (const name of ['app-drain', 'dispose']) {
  const rows = events(records.find(record => record.trial === name));
  assert(rows.find(event => event.name === 'native-return').seq < rows.find(event => event.name === 'watch-stopped').seq);
}
// The old native record would fool an oracle looking only at final readiness.
const red = read('readiness-red-exposed.json');
assert.throws(() => noReadiness(red), /invalid source must never publish readiness/);
const mutation = structuredClone(records.find(record => record.trial === 'invalid-frame'));
mutation.after.events.push({ name: 'binding-ready', seq: mutation.after.lastSequence + 1 });
assert.throws(() => noReadiness(mutation), /invalid source must never publish readiness/);
noReadiness(records.find(record => record.trial === 'invalid-frame'));
assert.equal(readFileSync(`${here}/qualified-before-identity.txt`, 'utf8'),
  readFileSync(`${here}/qualified-after-identity.txt`, 'utf8'), 'guest bytes changed');
const identityRows = readFileSync(`${here}/qualified-before-identity.txt`, 'utf8').trim().split('\n');
const guest = new Map(identityRows.map(row => [row.slice(66), row.slice(0, 64)]));
assert.equal(guest.size, identityRows.length, 'duplicate guest paths');
for (const { destination, sha256 } of Object.values(read('assembly.json').inputs)) {
  const paths = destination === 'Info.plist' ? ['/Applications/Modaliser.app/Contents/Info.plist']
    : destination.startsWith('companion/') ? [
      `/Applications/Modaliser.app/Contents/Resources/ModaliserCompanion/${destination.slice(10)}`,
      `/tmp/k133-extensions/antony.modaliser-companion-dev/${destination.slice(10)}`,
    ] : [`/Applications/Modaliser.app/Contents/Resources/${destination}`];
  for (const path of paths) assert.equal(guest.get(path), sha256, `assembled guest input: ${path}`);
}
const binary = read('qualified-binary-identity.json');
assert.equal(binary.compiled.normalizedSHA256, binary.deployed.normalizedSHA256);
assert.equal(guest.get('/Applications/Modaliser.app/Contents/MacOS/Modaliser'), binary.deployed.sha256);
assert.equal(hash(`${here}/overlay.png`), read('overlay.json').screenshotSHA256);
if (process.argv.includes('--current')) {
  for (const [path, value] of inputs) assert.equal(hash(path), value, `current input: ${path}`);
}
const result = { passed: true, trials: names, overlay: true, localInputs: inputs.size,
  guestInputs: guest.size, nativeRedRejected: true, transientReadinessMutationRejected: true,
  currentInputsChecked: process.argv.includes('--current') };
writeFileSync(`${here}/verification.json`, JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result));
