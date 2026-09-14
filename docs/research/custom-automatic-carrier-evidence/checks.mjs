// Offline acceptance checks over complete retained observations and identities.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { verifySelection } from './verify.mjs';
import { verifyRetirement } from './retirement.mjs';
const here = new URL('.', import.meta.url);
const read = name => JSON.parse(readFileSync(new URL(name, here)));
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const checks = [];
for (const [path, expected] of Object.entries(read('evidence-inputs.json'))) assert.equal(hash(path), expected, 'retained evidence source: ' + path);
for (const name of ['ordinary-other', 'ordinary-selected', 'ordinary-reacquired']) {
  verifySelection(read(name + '.json'));
  checks.push(name);
}
const first = read('ordinary-other.json');
assert.equal(first.coldRefusals.length, 1);
assert.equal(first.coldRefusals[0].acquired.retained, 0);
assert.equal(first.coldRefusals[0].acquired.ready, false);
assert.deepEqual(first.coldRefusals[0].selected.editors.map(row => [row.token, row.active]), first.listing.editors.map(row => [row.token, row.active]));
assert(first.coldRefusals[0].acquired.events.some(event => event.name === 'binding-worker-return' && event.reads === 12000));
const automaticOff = read('automatic-off.json');
assert.deepEqual(automaticOff.selectedBefore, automaticOff.selectedAfter);
assert(automaticOff.after.events.some(event => event.name === 'refused-unavailable'));
assert(!automaticOff.after.events.some(event => ['automatic-bind', 'admitted', 'connect'].includes(event.name)));
checks.push('automatic-off and cold-tree refusal');
assert.throws(() => verifyRetirement(read('before-retry.json')), /refused selection must retry/);
verifyRetirement(read('final-retry.json'));
checks.push('actual retirement RED/GREEN');

const lifecycle = read('lifecycle.json');
assert.equal(lifecycle.error, undefined);
assert(lifecycle.waiters.every(value => value.retained === 2));
assert.equal(lifecycle.parkedWithWaiter.retained, 2);
const operations = lifecycle.companionAfter.events.filter(event => event.sequence > lifecycle.companionBefore.sequence && ['activation-enter', 'activation-return'].includes(event.name));
assert.deepEqual(operations.map(event => event.name), ['activation-enter', 'activation-return', 'activation-enter', 'activation-return']);
assert.equal(lifecycle.supersession.retained, 0);
assert.equal(lifecycle.departure.ready, false);
assert.equal(lifecycle.departure.retained, 1);
assert(lifecycle.stale.events.some(event => event.seq > lifecycle.departure.lastSequence && event.name === 'stale-window-event'));
assert.equal(lifecycle.retired.retained, 0);
assert(lifecycle.retired.events.findLast(event => event.name === 'watch-stopped').seq > lifecycle.retired.events.findLast(event => event.name === 'result-cancelled').seq);
assert.equal(lifecycle.focusReturned.ready, false);
const reacquired = read('ordinary-reacquired.json');
assert.equal(reacquired.before.ready, false);
assert.notEqual(reacquired.ready.events.findLast(event => event.name === 'binding-observed').marker, lifecycle.before.events.findLast(event => event.name === 'binding-observed').marker);
const disposal = read('idle-disposal.json');
assert(disposal.refused.disposed && !disposal.refused.ready && disposal.refused.retained === 0);
checks.push('latest waiting, native departure, stale cookie, fresh acquisition, idle disposal');

const mutations = [];
for (const [name, mutate] of [
  ['terminal receives input', value => { value.terminalAfter += 'WRONG'; }],
  ['selected row differs', value => { value.selection.editors.forEach(row => { row.active = false; }); }],
  ['missing peer retirement', value => { value.after.events = value.after.events.filter(event => event.name !== 'peer-retired'); }],
  ['missing actual command', value => { value.companionAfter.events = value.companionAfter.events.filter(event => event.name !== 'command-enter'); }],
]) {
  const value = structuredClone(first); mutate(value);
  assert.throws(() => verifySelection(value)); mutations.push(name);
}
const missingReturn = read('final-retry.json');
missingReturn.released.events = missingReturn.released.events.filter(event => event.name !== 'activation-return');
assert.throws(() => verifyRetirement(missingReturn));
mutations.push('missing actual activation return');

const before = readFileSync(new URL('final-before-identity.txt', here), 'utf8');
assert.equal(before, readFileSync(new URL('final-after-identity.txt', here), 'utf8'));
const guest = new Map(before.trim().split('\n').map(line => [line.slice(66), line.slice(0, 64)]));
const assembly = read('assembly.json');
for (const [source, entry] of Object.entries(assembly.inputs)) {
  assert.equal(hash(source), entry.sha256, 'assembly input unchanged: ' + source);
  const paths = entry.destination.startsWith('companion/')
    ? ['/Applications/Modaliser.app/Contents/Resources/ModaliserCompanion/' + entry.destination.slice(10), '/tmp/k135-extensions/antony.modaliser-companion-dev/' + entry.destination.slice(10)]
    : [entry.destination === 'Info.plist' ? '/Applications/Modaliser.app/Contents/Info.plist' : '/Applications/Modaliser.app/Contents/Resources/' + entry.destination];
  for (const path of paths) assert.equal(guest.get(path), entry.sha256, 'current resource deployed: ' + path);
}
const build = read('final-build.json');
for (const [path, expected] of Object.entries(build.before)) assert.equal(hash(path), expected, 'build input restored and unchanged: ' + path);
for (const name of ['FocusExperiment', 'SourceWire', 'SwiftCarrier']) assert.equal(hash(new URL(name + '.swift', here)), build.during['Sources/Modaliser/K135' + name + '.swift']);
const binary = read('final-binary-identity.json');
assert.equal(binary.compiled.sha256, build.binarySHA256);
assert.equal(binary.compiled.normalizedSHA256, binary.deployed.normalizedSHA256);
assert.equal(guest.get('/Applications/Modaliser.app/Contents/MacOS/Modaliser'), binary.deployed.sha256);
checks.push(`${guest.size} unchanged guest identities; ${Object.keys(assembly.inputs).length} current payload inputs; restored compiler inputs and signed executable identity`);

for (const name of readdirSync(here).filter(name => name.endsWith('.mjs'))) {
  const result = spawnSync(process.execPath, ['--check', new URL(name, here).pathname], { encoding: 'utf8' });
  assert.equal(result.status, 0, name + ': ' + result.stderr);
}
writeFileSync(new URL('checks.json', here), JSON.stringify({ checks, rejectedMutations: mutations }, null, 2) + '\n');
console.log(JSON.stringify({ checks, rejectedMutations: mutations }, null, 2));
