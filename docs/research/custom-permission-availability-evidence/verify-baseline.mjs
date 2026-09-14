import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { verify, id } from './layout-trial.mjs';
import { imageDocument } from './capture.mjs';
const root = new URL('.', import.meta.url);
const read = name => JSON.parse(readFileSync(new URL(name + '.json', root)));
const denied = read('baseline-denied');
const start = read('baseline-denied-start-state');
const refused = read('baseline-denied-refused-state');
function verifyDenial(first, last) {
  const events = last.host.events.filter(row => row.seq > first.host.lastSequence);
  assert(events.some(row => row.name === 'watch-refused' && row.reason === 'register' && row.error === -25211), 'actual native apiDisabled');
  assert(events.some(row => row.name === 'refused-unavailable' && row.token === 2), 'actual image row refused');
  assert(!events.some(row => ['admitted', 'native-enter', 'native-return'].includes(row.name)), 'refusal grants no focus authority');
  assert.equal(last.host.ready, false); assert.equal(last.host.bindingRunning, false);
  assert.equal(last.host.retained, 0); assert.equal(last.host.originWanted, false);
  assert.equal(last.host.watching, false); assert.equal(last.host.feedback, null);
  assert.equal(last.host.error, null); assert.equal(last.host.dropped, 0);
  assert.equal(last.terminal, first.terminal, 'selection is consumed');
  assert.equal(last.nativeCommands, first.nativeCommands, 'no observed native editor command');
  const input = first.terminal.trim().split('\n').map(JSON.parse);
  assert(input.map(row => row.text).join('').endsWith('BASELINE_DENIED\x1b[B'));
  assert(input.at(-1).time >= Date.parse(denied.started), 'fresh terminal control');
  const oldImages = imageDocument(first), newImages = imageDocument(last);
  assert.equal(oldImages.length, 1); assert.equal(newImages.length, 1);
  assert.equal(id(oldImages[0]), id(newImages[0]));
  assert.deepEqual(oldImages[0].scroll, newImages[0].scroll);
  assert.equal(newImages[0].focused, false, 'refused image does not receive focus');
}
verifyDenial(start, refused);
// This is the still-failing user requirement, retained before any repair.
assert.throws(() => assert.notEqual(refused.host.feedback, null, 'actionable permission feedback required'));
const mutations = [
  ['missing-native-denial', state => { state.host.events = state.host.events.filter(row => row.error !== -25211); }],
  ['unexpected-native-focus', state => { state.host.events.push({name:'native-enter', seq:state.host.lastSequence + 1}); }],
  ['input-leaked-to-terminal', state => { state.terminal += 'unexpected h'; }],
  ['stale-readiness', state => { state.host.ready = true; }],
];
for (const [, mutate] of mutations) { const broken = structuredClone(refused); mutate(broken); assert.throws(() => verifyDenial(start, broken)); }
const restored = read('baseline-restored');
const restoredStart = read('baseline-restored-start-state');
const before = read('baseline-restored-before-state'), after = read('baseline-restored-after-state');
const success = verify(restored, restoredStart, before, after);
const boot = state => state.host.events.find(row => row.name === 'boot').pid;
assert.equal(denied.startedPID, denied.endedPID);
assert.equal(boot(start), boot(after), 'no Modaliser restart for retry');
assert.equal(start.host.focus.pid, after.host.focus.pid, 'same Code process');
const idle = read('restored-idle');
assert.equal(idle.ready, false); assert.equal(idle.bindingRunning, false);
assert(!idle.events.some(row => row.seq > refused.host.lastSequence && ['binding-ready','admitted','native-enter'].includes(row.name)), 'permission restoration does not resurrect the row');
const identity = suffix => readFileSync(new URL('baseline-' + suffix + '-identity.txt', root), 'utf8');
assert.equal(identity('before'), identity('after'));
const rows = identity('before').trim().split('\n');
assert.equal(rows.filter(row => row.includes('/Users/admin/.config/modaliser/sys/')).length, 93);
assert.deepEqual(read('measurement-before').inputs, read('measurement-after').inputs);
for (const [path, sha] of Object.entries(read('predecessor-inputs'))) {
  assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'), sha, path + ' remains immutable');
}
const result = { baselineFailure: 'actual apiDisabled; row refused without actionable notice',
  sameModaliserPID: boot(after), sameCodePID: after.host.focus.pid,
  guestInputs: rows.length, sysInputs: 93, restored: success,
  counterControlsRejected: mutations.map(([name]) => name),
  limitations: ['initialFocus trust is historical until another successful initial read',
    'OS revocation during held work and the repair remain unqualified'] };
writeFileSync(new URL('verification.json', root), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result));
