// Offline interpretation added after the frozen runtime cohort. Correct the
// guessed sys-file minimum and independently locate each image by frame geometry.
// Offline runtime-evidence oracle, with corrupt-evidence controls.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { verify as verifyEffect, id } from '../layout-trial.mjs';
import { imageDocument } from '../capture.mjs';
const root = new URL('../', import.meta.url);
const bytes = name => readFileSync(new URL(name, root));
const read = name => JSON.parse(bytes(name + '.json'));
const hash = value => createHash('sha256').update(value).digest('hex');
function focusedFrames(state) {
  const pages = state.runtime.results.flatMap(result => result.entries.map(entry => ({
    target: result.target.id, value: entry.result.result?.value,
  }))).filter(page => page.value?.url?.startsWith('vscode-file:') && page.value.focused);
  assert.equal(pages.length, 1, 'one actually focused workbench document');
  const frames = pages[0].value.frames.filter(frame => frame.visible === 'visible' &&
    frame.rect.width > 0 && frame.rect.height > 0);
  frames.sort((a, b) => a.rect.x - b.rect.x || a.rect.y - b.rect.y);
  // These are the independently visible shapes in this cohort, not a general
  // column algorithm for arbitrary grids. No native path or title orders them.
  assert(frames.length >= 1 && frames.length <= 3);
  if (frames.length >= 2) {
    assert(frames[0].rect.x < frames[1].rect.x);
    assert.equal(frames[0].rect.y, frames[1].rect.y);
  }
  if (frames.length === 3) {
    assert.equal(frames[1].rect.x, frames[2].rect.x);
    assert(frames[1].rect.y < frames[2].rect.y, 'bottom-right nested frame');
  }
  return { target: pages[0].target, frames,
    ids: frames.map(frame => new URL(frame.src).searchParams.get('id')) };
}
function verify(result, start, before, after) {
  const proof = verifyEffect(result, start, before, after);
  const first = focusedFrames(before), final = focusedFrames(after);
  assert(after.tabs.focused, 'origin remains focused after Space');
  assert.equal(first.target, final.target, 'same workbench window before and after Space');
  assert.equal(first.ids.length, before.tabs.groups.length, 'every fixture group exposes its image frame');
  assert.deepEqual(first.ids, final.ids, 'same frames in their observed positions');
  assert.equal(first.ids[result.targetColumn - 1], proof.mapping.container,
    'native-linked image occupies the independently observed expected group frame');
  return { ...proof, frameIDsByColumn: first.ids,
    selectedFrame: first.frames[result.targetColumn - 1].rect, sourcePage: first.target };
}
const positives = ['window-two', 'duplicate-left', 'duplicate-right', 'moved-listed', 'nested-bottom', 'recreated'];
const negatives = ['mismatched-window', 'layout-changed-await', 'replaced-await', 'auxiliary-mismatch'];
const proofs = [];
for (const suffix of positives) {
  const name = 'final-' + suffix;
  const result = read(name);
  proofs.push({ name, ...verify(result, read(name + '-start-state'), read(name + '-before-state'), read(name + '-after-state')) });
}
for (const suffix of negatives) {
  const name = 'final-' + suffix, result = read(name);
  const start = read(name + '-start-state'), after = read(name + '-after-state');
  const events = after.host.events.filter(event => event.seq > start.host.lastSequence);
  assert(result.passed && result.ended);
  assert.equal(after.host.retained, 0);
  assert.equal(after.terminal, start.terminal);
  assert.equal(events.filter(event => event.name === 'native-enter').length, 0);
  assert(events.some(event => event.name === 'admitted'));
  assert.equal(events.filter(event => ['result-returned', 'result-failed', 'result-cancelled'].includes(event.name)).length, 1);
  if (result.mode === 'window') assert(result.held.commandHeld && !after.tabs.focused);
  else assert(events.some(event => event.name === 'image-observed' && event.outcome === 'refused'));
}
assert.deepEqual(read('measurement-before').inputs, read('measurement-after').inputs);
for (const [name, digest] of Object.entries(read('measurement-before').inputs)) assert.equal(hash(bytes(name)), digest);
const inventoryText = bytes('candidate-final-before-identity.txt').toString();
assert.equal(inventoryText, bytes('candidate-final-after-identity.txt').toString());
const inventory = new Map(inventoryText.trim().split('\n').map(row => [row.slice(66), row.slice(0, 64)]));
assert(inventory.size > 1000);
const sys = [...inventory.keys()].filter(path => path.startsWith('/Users/admin/.config/modaliser/sys/'));
assert.deepEqual(sys.sort(), read('runtime-sys-paths').files, 'independent complete sys path inventory');
assert.deepEqual(read('runtime-sys-paths').links, [], 'sys contains no uncounted symlink targets');
assert(sys.includes('/Users/admin/.config/modaliser/sys/scheme/root.scm'));
assert(sys.includes('/Users/admin/.config/modaliser/sys/scheme/lib/modaliser/apps/vscode.sld'));
const build = read('final-causal-companion-build');
assert.equal(hash(bytes('peer.ts')), build.inputs['automaticCarrier.ts']);
assert.equal(hash(bytes('source-binding.ts')), build.inputs['sourceBinding.ts']);
for (const [name, digest] of Object.entries(build.output)) {
  for (const prefix of ['/tmp/k141-extensions/antony.modaliser-companion-dev', '/Applications/Modaliser.app/Contents/Resources/ModaliserCompanion']) {
    assert.equal(inventory.get(prefix + '/out/src/' + name), digest);
  }
}
const original = read('final-duplicate-right');
const stateNames = ['start', 'before', 'after'].map(phase => 'final-duplicate-right-' + phase + '-state');
const controls = [
  ['untrusted-key', (_, s) => { imageDocument(s[2]).find(d => id(d) === original.proof.mapping.container).events.findLast(e => e.key === ' ' && e.type === 'keydown').trusted = false; }],
  ['no-scroll', (_, s) => { imageDocument(s[2]).find(d => id(d) === original.proof.mapping.container).scroll.y = 0; }],
  ['zoom-changed', (_, s) => { imageDocument(s[2])[0].image.zoom = '2'; }],
  ['wrong-column', (r) => { r.targetColumn = 99; }],
  ['other-image-focused', (_, s) => { imageDocument(s[2]).find(d => id(d) !== original.proof.mapping.container).focused = true; }],
  ['extra-native-claim', (_, s) => { s[1].host.events.push({ name: 'native-enter', seq: s[1].host.lastSequence + 1 }); }],
  ['terminal-key', (_, s) => { s[2].terminal += ' '; }],
  ['wrong-frame-column', (_, s) => {
    for (const state of [s[1], s[2]]) {
      const frames = focusedFrames(state).frames;
      [frames[0].rect, frames[1].rect] = [frames[1].rect, frames[0].rect];
    }
  }],
];
for (const [name, corrupt] of controls) {
  const result = structuredClone(original), states = stateNames.map(read);
  corrupt(result, states);
  if (name === 'wrong-frame-column') assert.doesNotThrow(() => verifyEffect(result, ...states),
    'the original effect-only oracle misses this wrong-group placement');
  assert.throws(() => verify(result, ...states), undefined, name + ' must be rejected');
}
const result = { passed: true, offlineVerifierSHA256: hash(readFileSync(new URL('verify.mjs', import.meta.url))), positives: proofs, negatives, corruptionControls: controls.map(([name]) => name),
  hostInputs: Object.keys(read('measurement-before').inputs).length, guestInputs: inventory.size, runtimeSysInputs: sys.length,
  formerlyAcceptedControl: 'wrong-frame-column',
  compiledCompanionOutputsInEachCopy: Object.keys(build.output).length };
writeFileSync(new URL('verification.json', root), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result));
