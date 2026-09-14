// Offline checks of recorded effects and identity, including rejecting mutations.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { imageDocument } from './capture.mjs';
const here = new URL('./', import.meta.url);
const read = name => JSON.parse(readFileSync(new URL(name, here)));
const text = name => readFileSync(new URL(name, here), 'utf8');
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const names = ['final-hidden-a', 'final-hidden-b', 'final-selected-a', 'final-selected-b', 'final-recreated-a', 'final-recreated-c'];
const cohort = name => ({ name, start: read(`${name}-start-state.json`), before: read(`${name}-before-state.json`), after: read(`${name}-after-state.json`) });
const freshSpaces = (before, after) => (after.events ?? []).filter(e => e.code === 'Space' && e.time > before.time);
function ordered(events, names) {
  let previous = -1;
  for (const name of names) {
    const indices = events.flatMap((event, index) => event.name === name ? [index] : []);
    assert.equal(indices.length, 1, `one ${name}`);
    assert(indices[0] > previous, `${name} follows its predecessor`);
    previous = indices[0];
  }
}
function keyboard(value, requireScroll = true) {
  const { name, start, before, after } = value;
  const terminal = start.terminal.trim().split('\n').map(JSON.parse).map(e => e.text).join('');
  assert(terminal.endsWith(name.toUpperCase().replaceAll('-', '_') + '\x1b[B'));
  assert.equal(before.terminal, start.terminal);
  assert.equal(after.terminal, before.terminal);
  assert(before.tabs.focused && before.tabs.groups.length === 1 && before.tabs.groups[0].active);
  assert.deepEqual(before.tabs.groups[0].tabs.map(e => [e.label, e.active]), [['focus.svg', true], ['alpha.txt', false]]);
  assert.deepEqual(before.parts.result.editors.map(e => [e.token, e.label, e.group]), start.parts.result.editors.map(e => [e.token, e.label, e.group]));
  assert.equal(imageDocument(before).length, 1);
  assert.equal(imageDocument(after).length, 1);
  const b = imageDocument(before)[0], a = imageDocument(after)[0];
  assert.equal(b.url, a.url);
  assert.equal(b.scroll.y, 0);
  assert.equal(b.image.zoom, '1');
  assert.equal(a.image.zoom, b.image.zoom);
  if (requireScroll) {
    assert(a.scroll.y > b.scroll.y && a.scroll.y < a.scroll.fullHeight - a.scroll.height);
    assert(a.focused);
    const keys = freshSpaces(b, a);
    assert.deepEqual(keys.map(e => e.type), ['keydown', 'keyup']);
    assert(keys.every(e => e.trusted && e.focused && e.key === ' ' && !e.ctrl && !e.meta && !e.alt && !e.shift));
    assert(keys.every(e => e.target.tag === 'BODY' && e.target.classes.split(' ').includes('image') && !e.defaultPreventedAfterDispatch));
  }
  return { name, scroll: a.scroll.y, zoom: a.image.zoom, trustedImageSpaces: freshSpaces(b, a).filter(e => e.trusted).length };
}
function candidate(value) {
  const result = keyboard(value);
  const { start, before } = value;
  assert.equal(before.host.error, null);
  assert.equal(before.host.retained, 0);
  assert.equal(before.peer.image, null);
  const events = before.host.events.filter(e => e.seq > start.host.lastSequence);
  const peer = before.peer.events.filter(e => e.sequence > start.peer.sequence);
  ordered(events, ['admitted', 'connect', 'preparation-enter', 'preparation-return', 'native-enter', 'native-return', 'native-returned', 'peer-retired', 'result-returned']);
  ordered(peer, ['activation-enter', 'command-enter', 'workbench-return', 'image-hook-enter', 'image-prepared', 'image-validated', 'image-hook-return', 'activation-return']);
  const event = name => events.find(e => e.name === name);
  const token = start.parts.result.editors.find(e => e.label === 'focus.svg').token;
  const observed = events.filter(e => e.name === 'image-observed');
  assert.equal(observed.length, 2);
  const key = observed[0].key;
  assert(key && observed.every(e => e.key === key && e.token === token && e.outcome === 'prepared'));
  assert(events.filter(e => e.token !== undefined).every(e => e.token === token));
  assert.equal(event('admitted').peer, start.parts.result.peer);
  assert(observed.every(e => e.seq > event('preparation-enter').seq && e.seq < event('preparation-return').seq));
  assert(peer.filter(e => e.name.startsWith('image-')).every(e => e.value === key));
  assert.equal(peer.find(e => e.name === 'activation-enter').value, token);
  assert.equal(peer.find(e => e.name === 'activation-return').value, token);
  return { ...result, preparationMs: (event('preparation-return').time - event('preparation-enter').time) * 1000,
    admissionToReturnMs: (event('result-returned').time - event('admitted').time) * 1000,
    nativeMs: (event('native-return').time - event('native-enter').time) * 1000,
    reads: observed.find(e => e.reads).reads, beforeFocus: observed[0].beforeFocus };
}
const results = names.map(name => candidate(cohort(name)));
const mutations = {
  'untrusted Space': v => { imageDocument(v.after)[0].events.forEach(e => { if (e.code === 'Space') e.trusted = false; }); },
  'no image scroll': v => { imageDocument(v.after)[0].scroll.y = 0; },
  'changed zoom': v => { imageDocument(v.after)[0].image.zoom = '2'; },
  'terminal leakage': v => { v.after.terminal += '\nLEAK'; },
  'wrong selected row': v => { v.before.tabs.groups[0].tabs[0].label = 'other.svg'; },
  'missing native call': v => { v.before.host.events = v.before.host.events.filter(e => e.name !== 'native-enter'); },
  'missing hook return': v => { v.before.peer.events = v.before.peer.events.filter(e => e.name !== 'image-hook-return'); },
  'wrong invocation key': v => { v.before.peer.events.findLast(e => e.name === 'image-validated').value = 'wrong'; },
  'wrong saved token': v => { v.start.parts.result.editors[0].token += 1; },
  'unretired native work': v => { v.before.host.retained = 1; },
};
for (const [name, mutate] of Object.entries(mutations)) {
  const value = structuredClone(cohort(names[0])); mutate(value);
  assert.throws(() => candidate(value), name);
}
const closed = ['recreated-a', 'recreated-c'].map(n => read(`${n}-closed-state.json`));
assert(closed.every(s => imageDocument(s).length === 0 && s.tabs.groups[0].tabs.length === 1 && s.tabs.groups[0].tabs[0].label === 'alpha.txt'));
const imageURLs = ['final-selected-b', 'final-recreated-a', 'final-recreated-c'].map(n => imageDocument(read(`${n}-before-state.json`))[0].url);
assert.equal(new Set(imageURLs).size, 3, 'recreated content has new document identities');
const native = cohort('native-group');
keyboard(native);
assert(!native.before.host.events.some(e => e.seq > native.start.host.lastSequence && e.name === 'native-enter'));
const commands = native.before.nativeCommands.slice(native.start.nativeCommands.length).trim().split('\n').map(JSON.parse);
assert.deepEqual(commands.map(e => [e.phase, e.id]), [['before', 'workbench.action.focusActiveEditorGroup'], ['settled', 'workbench.action.focusActiveEditorGroup']]);
const controls = ['original-hidden-c', 'original-selected'].map(name => keyboard(cohort(name), false));
const hiddenOriginal = cohort('original-hidden-c');
assert.equal(imageDocument(hiddenOriginal.after)[0].scroll.y, 0);
assert.equal(freshSpaces(imageDocument(hiddenOriginal.before)[0], imageDocument(hiddenOriginal.after)[0]).length, 0);
const workbench = state => state.runtime.results.flatMap(t => t.entries.map(e => e.result.result?.value)).find(v => v?.url?.startsWith('vscode-file:'));
const originalKeys = freshSpaces(workbench(hiddenOriginal.before), workbench(hiddenOriginal.after));
assert.deepEqual(originalKeys.map(e => e.type), ['keydown', 'keyup']);
assert(originalKeys.every(e => e.trusted && e.focused && e.target.tag === 'BODY'));
keyboard(cohort('original-selected'));
for (const [path, expected] of Object.entries(read('cohort-host-inputs.json'))) assert.equal(hash(path), expected, path);
for (const prefix of ['final', 'original']) {
  assert.equal(text(`${prefix}-before-identity.txt`), text(`${prefix}-after-identity.txt`));
  const binary = read(`${prefix}-binary-identity.json`);
  assert.equal(binary.compiled.normalizedSHA256, binary.deployed.normalizedSHA256);
  assert(text(`${prefix}-before-identity.txt`).includes(`${binary.deployed.sha256}  /Applications/Modaliser.app/Contents/MacOS/Modaliser\n`));
}
const build = read('final-build.json');
for (const name of ['FocusExperiment', 'SourceWire', 'SwiftCarrier', 'ImageObservation', 'ImageWire', 'ImagePreparation']) {
  assert.equal(hash(new URL(name + '.swift', here)), build.during[`Sources/Modaliser/K141${name}.swift`]);
}
for (const [path, expected] of Object.entries(read('original-build.json').before)) {
  assert(!path.includes('K141'));
  assert.equal(hash(path), expected, path);
  assert.equal(build.before[path], expected, path);
}
const assembly = read('assembly.json');
const identity = text('final-before-identity.txt');
const cacheRows = text('system-cache-after.txt').trim().split('\n').filter(row => row.slice(66).startsWith('/Users/admin/.config/modaliser/sys/scheme/'));
assert.equal(cacheRows.length, 91);
for (const row of cacheRows) {
  const destination = row.slice(66).replace('/Users/admin/.config/modaliser/sys/scheme/', 'Modaliser_Modaliser.bundle/Scheme/');
  assert.equal(Object.values(assembly.inputs).find(e => e.destination === destination)?.sha256, row.slice(0, 64));
}
for (const entry of Object.values(assembly.inputs)) {
  const paths = entry.destination.startsWith('companion/')
    ? ['/Applications/Modaliser.app/Contents/Resources/ModaliserCompanion/' + entry.destination.slice(10), '/tmp/k141-extensions/antony.modaliser-companion-dev/' + entry.destination.slice(10)]
    : ['/Applications/Modaliser.app/Contents/' + (entry.destination === 'Info.plist' ? '' : 'Resources/') + entry.destination];
  for (const path of paths) assert(identity.includes(`${entry.sha256}  ${path}\n`), path);
}
const output = { candidateTrials: results, nativeControl: keyboard(native), originalControls: controls,
  mutationRejections: Object.keys(mutations), candidateGuestIdentities: identity.trim().split('\n').length,
  originalGuestIdentities: text('original-before-identity.txt').trim().split('\n').length,
  qualifications: read('qualified-failures.json') };
writeFileSync(new URL('verification.json', here), JSON.stringify(output, null, 2) + '\n');
console.log(JSON.stringify(output));
