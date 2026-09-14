// Offline evidence checks; no guest activity and no interpretation of EOF as return.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';

const here = 'docs/research/custom-source-readiness-evidence/';
const json = name => JSON.parse(readFileSync(here + name + '.json'));
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const event = (value, name) => {
  const matches = value.events.filter(item => item.name === name);
  assert.equal(matches.length, 1, 'one ' + name);
  return matches[0];
};
const localInputs = inputs => {
  for (const [path, expected] of Object.entries(inputs)) assert.equal(hash(here + path), expected, path);
};
function listing(value, ready, interval) {
  assert(!value.start.ready && !value.start.bindingRunning && value.start.retained === 0);
  assert(value.final && value.final.error === null);
  const boot = event(value.start, 'boot');
  assert(boot.trusted);
  assert.equal(boot.pid, value.name.startsWith('baseline-') ? 915 : 1086, 'matching launched subject');
  assert(value.events.every(item => item.seq > value.start.lastSequence));
  const prepare = event(value, 'prepare-request');
  const bind = event(value, 'automatic-bind');
  const watch = event(value, 'watch-installed');
  assert(prepare.seq < bind.seq && bind.seq < watch.seq);
  assert.equal(prepare.peer, bind.peer);
  assert.equal(value.final.ready, ready);
  assert.equal(value.final.retained, 0);
  localInputs(value.inputs);
  const observed = event(value, ready ? 'binding-observed' : 'binding-worker-return');
  if (interval !== undefined) assert.equal(observed.pollInterval, interval);
  assert(observed.reads <= 12000 && observed.seconds > 0);
  if (ready) {
    const publication = event(value, 'binding-ready');
    assert(watch.seq < observed.seq && observed.seq < publication.seq);
    assert.equal(observed.peer, bind.peer, 'observed saved peer');
    assert.equal(publication.peer, bind.peer, 'published saved peer');
    assert.equal(observed.pid, watch.pid);
    assert.equal(publication.pid, watch.pid);
    assert.equal(publication.generation, watch.generation);
    assert(observed.marker.startsWith('antony.modaliser-companion.source-'));
    assert(observed.seconds < 3, 'this observed success completed within its guard');
    if (interval !== undefined) {
      assert.equal(observed.passes.length, observed.attempts);
      assert.equal(observed.passes.at(-1).matches, 1, 'observed unique marker');
      assert(observed.passes.slice(0, -1).every(pass => pass.matches === 0));
      assert.equal(observed.largestTree, Math.max(...observed.passes.map(pass => pass.nodes)));
      if (value.name !== 'paced-later') {
        assert(observed.passes[0].nodes <= 13 && observed.passes.at(-1).nodes > 13);
        for (let i = 1; i < observed.passes.length; i++) {
          assert(observed.passes[i].started >= observed.passes[i - 1].ended + interval - 0.001);
        }
      }
    }
  } else {
    assert.equal(value.final.bindingRunning, false, 'native worker actually returned');
    assert(event(value, 'bind-refused').reason.includes('native-observation-bound'));
    assert.equal(observed.reads, 12000);
    assert.equal(observed.largestTree, 13);
    assert(!value.events.some(item => item.name === 'binding-ready'));
  }
  return { name: value.name, pid: watch.pid, ready, attempts: observed.attempts,
    completedPasses: observed.passes?.length ?? null, reads: observed.reads,
    largestCompletedTree: observed.largestTree, seconds: observed.seconds };
}
function early(value) {
  assert(value.admission.bindingRunning && !value.admission.ready);
  assert(!value.final.ready && !value.final.bindingRunning && value.final.retained === 0);
  const refusal = event(value, 'refused-unavailable');
  const returned = event(value, 'binding-worker-return');
  assert(refusal.seq < returned.seq, 'refusal precedes actual return');
  assert(event(value, 'bind-refused').reason.includes('source-cancelled'));
  assert(!value.events.some(item => ['admitted', 'binding-ready'].includes(item.name)));
  assert.equal(returned.pollInterval, 0.02);
  localInputs(value.inputs);
  return { seconds: returned.seconds, reads: returned.reads, attempts: returned.attempts };
}
const image = state => {
  const images = state.runtime.results.flatMap(result => result.entries.map(entry => entry.result.result?.value))
    .filter(value => value?.image?.width === 400 && value.image.height === 2400);
  assert.equal(images.length, 1);
  return images[0];
};
function keyboard(start, before, after) {
  const bytes = start.terminal.trim().split('\n').map(JSON.parse).map(row => row.text).join('');
  assert(bytes.endsWith('WARM_HIDDEN\x1b[B'), 'fresh terminal positive control');
  assert.equal(before.terminal, start.terminal);
  assert.equal(after.terminal, before.terminal, 'Space must not reach terminal');
  assert.equal(before.nativeCommands, start.nativeCommands, 'no native-group control during overlay trial');
  assert.equal(after.nativeCommands, before.nativeCommands);
  assert.equal(before.tabs.groups.length, 1);
  assert.deepEqual(before.tabs.groups[0].tabs.map(tab => [tab.label, tab.active]), [['focus.svg', true], ['alpha.txt', false]]);
  const first = image(before), last = image(after);
  assert(first.focused && last.focused);
  assert.equal(first.scroll.y, 0);
  assert.equal(last.scroll.y, 441);
  assert.equal(first.image.zoom, '1');
  assert.equal(last.image.zoom, '1');
  const fresh = last.events.filter(item => !first.events.some(old => old.time === item.time && old.type === item.type));
  for (const type of ['keydown', 'keyup']) {
    const keys = fresh.filter(item => item.type === type && item.code === 'Space');
    assert.equal(keys.length, 1);
    assert(keys[0].trusted && keys[0].focused, 'trusted image Space');
    assert(!keys[0].ctrl && !keys[0].meta && !keys[0].alt && !keys[0].shift);
  }
  const host = {events: before.host.events.filter(item => item.seq > start.host.lastSequence)};
  const names = ['admitted', 'preparation-enter', 'preparation-return', 'native-enter', 'native-return', 'result-returned'];
  const phases = names.map(name => event(host, name));
  for (let i = 1; i < phases.length; i++) assert(phases[i - 1].seq < phases[i].seq);
  assert(phases.every(item => item.token === phases[0].token));
  assert(phases.at(-1).time * 1000 < fresh.find(item => item.type === 'keydown').time);
  assert.equal(before.host.retained, 0);
  assert(before.peer.events.some(item => item.name === 'image-hook-return'));
  assert(before.peer.events.some(item => item.name === 'activation-return'));
  return { scrollBefore: first.scroll.y, scrollAfter: last.scroll.y, zoom: first.image.zoom, terminalUnchanged: true };
}
function inventory(label) {
  const before = readFileSync(here + label + '-before-identity.txt', 'utf8');
  assert.equal(readFileSync(here + label + '-after-identity.txt', 'utf8'), before);
  const entries = before.trim().split('\n').map(line => [line.slice(66), line.slice(0, 64)]);
  assert.equal(new Set(entries.map(([path]) => path)).size, entries.length);
  const result = Object.fromEntries(entries);
  assert(Object.keys(result).some(path => path.startsWith('/Users/admin/.config/modaliser/sys/')), 'runtime Scheme inventory');
  for (const prefix of ['/Applications/Visual Studio Code.app/', '/Applications/Modaliser.app/', '/tmp/k141-extensions/']) {
    assert(Object.keys(result).some(path => path.startsWith(prefix)), prefix);
  }
  return result;
}
const cases = [['baseline-cold', false], ['baseline-later', true], ['immediate-a', false, 0],
  ['immediate-b', false, 0], ['paced-a', true, 0.02], ['paced-e', true, 0.02], ['paced-later', true, 0.02]];
const observations = cases.map(([name, ready, interval]) => listing(json(name), ready, interval));
assert.equal(new Set(['immediate-b', 'paced-a', 'paced-e'].map(name => event(json(name), 'watch-installed').pid)).size, 3);
const restart = json('paced-e-restart');
assert(restart.absent && restart.newProcesses.split('\n').includes(String(event(json('paced-e'), 'watch-installed').pid)));
assert(Date.parse(restart.ended) < Date.parse(json('paced-e').started));
const earlyRow = early(json('early-a'));
const start = json('warm-hidden-start-state'), before = json('warm-hidden-before-state'), after = json('warm-hidden-after-state');
const imageControl = keyboard(start, before, after);
localInputs(json('keyboard-inputs-before'));
assert.deepEqual(json('keyboard-inputs-before'), json('keyboard-inputs-after'));
const baseline = inventory('final'), immediate = inventory('immediate'), paced = inventory('paced');
assert.equal(Object.keys(baseline).length, 3217);
assert.equal(Object.keys(immediate).length, 3218);
assert.equal(Object.keys(paced).length, 3218);
const modePath = '/tmp/k145-acquisition-mode.txt';
assert.equal(immediate[modePath], hash(here + 'mode-immediate.txt'));
assert.equal(paced[modePath], hash(here + 'mode-paced.txt'));
assert.deepEqual(Object.keys(immediate).sort(), Object.keys(paced).sort());
assert.deepEqual(Object.keys(immediate).filter(path => immediate[path] !== paced[path]), [modePath]);
const binary = json('final-binary-identity'), build = json('final-build'), subjects = json('subjects');
assert.equal(build.status, 0);
assert.equal(build.binarySHA256, binary.compiled.sha256);
assert.equal(binary.compiled.normalizedSHA256, binary.deployed.normalizedSHA256);
assert.equal(paced['/Applications/Modaliser.app/Contents/MacOS/Modaliser'], binary.deployed.sha256);
for (const [path, expected] of Object.entries(subjects.inherited)) assert.equal(hash(path), expected, path);
const files = directory => readdirSync(directory, {withFileTypes: true}).flatMap(entry => {
  if (['.git', '.build'].includes(entry.name)) return [];
  const path = resolve(directory, entry.name);
  return entry.isDirectory() ? files(path) : entry.isFile() ? [[relative(process.cwd(), path), hash(path)]] : [];
});
const current = Object.fromEntries([...files('Sources'), ...files('.build/checkouts'),
  ...['Package.swift', 'Package.resolved', '.build/workspace-state.json'].map(path => [path, hash(path)])]);
assert.deepEqual(current, build.before, 'complete build input set restored');
for (const name of ['BindingObservation', 'FocusExperiment', 'SourceWire', 'SwiftCarrier', 'ImageObservation', 'ImageWire', 'ImagePreparation']) {
  assert.equal(hash(here + name + '.swift'), build.during['Sources/Modaliser/K145' + name + '.swift']);
}
assert(!json('final-source-stop').after.bindingRunning && json('final-source-stop').after.retained === 0);
assert(json('vm-stop').stopped && json('vm-stop').id === 'custom-source-readiness-k145');
const mutants = [];
const reject = (name, operation, expected) => { assert.throws(operation, expected); mutants.push(name); };
let changed = structuredClone(json('paced-a'));
event(changed, 'binding-observed').passes.at(-1).matches = 0;
reject('missing source marker', () => listing(changed, true, 0.02), /observed unique marker/);
changed = structuredClone(json('paced-a'));
event(changed, 'binding-ready').peer = '/wrong';
reject('wrong published peer', () => listing(changed, true, 0.02), /published saved peer/);
changed = structuredClone(json('early-a'));
changed.events = changed.events.filter(item => item.name !== 'binding-worker-return');
reject('missing actual worker return', () => early(changed), /one binding-worker-return/);
changed = structuredClone(after);
image(changed).events.find(item => item.type === 'keydown').trusted = false;
reject('synthetic Space', () => keyboard(start, before, changed), /trusted image Space/);
changed = structuredClone(after);
changed.terminal += 'unexpected input';
reject('terminal input leak', () => keyboard(start, before, changed), /Space must not reach terminal/);
const result = {observations, earlyRow, imageControl, guestInventories: [3217, 3218, 3218],
  inheritedFiles: Object.keys(subjects.inherited).length, restoredBuildInputs: Object.keys(current).length,
  rejectedMutants: mutants, excluded: ['immediate-a is preliminary: before inventory overlapped trial',
    'paced-b is invalid: Code had quit and listing did not request acquisition',
    'paced-c and paced-d aborted in restart setup before a listing']};
writeFileSync(here + 'verification.json', JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result, null, 2));
