// Offline checks of recorded effects and identity, including rejecting mutations.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { imageDocument } from './capture.mjs';
const here = new URL('./', import.meta.url);
const read = name => JSON.parse(readFileSync(new URL(name, here)));
const text = name => readFileSync(new URL(name, here), 'utf8');
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const names = ['final-hidden', 'final-selected'];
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
const count = (sample, name) => sample.host.events.filter(e => e.name === name).length;
function cleanup(value) {
  const s = value.samples;
  assert.deepEqual(value.failures, []);
  for (const name of ['disposed', 'parked-after-dispose', 'list-while-held', 'refused-row', 'returned-without-request']) {
    assert.equal(s[name].host.retained, 1, name);
    assert.equal(s[name].host.disposed, true, name);
    assert.equal(s[name].host.watching, true, name);
    assert.equal(s[name].host.feedback, 'finishing', name);
  }
  assert(s['parked-after-dispose'].peer.commandHeld);
  assert(s['list-while-held'].peer.commandHeld);
  assert(s['refused-row'].peer.commandHeld);
  assert(!s['returned-without-request'].peer.commandHeld);
  const parked = s['parked-after-dispose'];
  assert.equal(count(s['list-while-held'], 'retirement-scheduled'), count(parked, 'retirement-scheduled') + 1);
  assert.equal(count(s['refused-row'], 'retirement-scheduled'), count(parked, 'retirement-scheduled') + 2);
  assert.equal(count(s['returned-without-request'], 'retirement-scheduled'), count(s['refused-row'], 'retirement-scheduled'));
  assert.equal(count(s['list-after-return'], 'retirement-scheduled'), count(parked, 'retirement-scheduled') + 3);
  for (const name of ['list-after-return', 'finished']) {
    assert.equal(s[name].host.retained, 0);
    assert.equal(s[name].host.watching, false);
    assert.equal(s[name].host.feedback, null);
  }
  const events = s.finished.host.events.filter(e => e.seq > s.start.host.lastSequence);
  ordered(events, ['admitted', 'connect', 'cancel-signal', 'transport-stopped', 'peer-retired', 'result-disposed', 'watch-stopped']);
  assert.equal(events.filter(e => e.name === 'native-enter').length, 0);
  const peer = s.finished.peer.events.filter(e => e.sequence > s.start.peer.sequence);
  ordered(peer, ['activation-enter', 'command-enter', 'workbench-return', 'command-held', 'command-return', 'activation-return']);
  assert.equal(peer.filter(e => e.name === 'image-hook-enter').length, 0);
  for (const sample of Object.values(s)) {
    assert.equal(sample.host.error, null);
    assert.equal(sample.host.dropped, 0);
  }
  return { samples: Object.keys(s).length, explicitDrains: 3, replayedEffects: 0 };
}
function nativeLifetime(value) {
  const s = value.samples;
  for (const name of ['held', 'peer-returned', 'list-while-held', 'departed']) {
    assert.equal(s[name].host.retained, 1);
    assert.equal(s[name].host.watching, true);
    assert(s[name].host.lifetime.held.includes('focus-return'));
    assert.equal(count(s[name], 'native-return'), count(s.start, 'native-return'));
    assert.equal(count(s[name], 'result-disposed'), count(s.start, 'result-disposed'));
  }
  assert.equal(count(s['peer-returned'], 'peer-retired'), count(s.start, 'peer-retired') + 1);
  assert.equal(count(s['list-while-held'], 'drain'), count(s['peer-returned'], 'drain'));
  assert.equal(s['list-while-held'].host.feedback, 'finishing');
  assert.equal(s.departed.host.feedback, null);
  assert.equal(s.departed.host.originWanted, false);
  assert.equal(s.finished.host.retained, 0);
  assert.equal(s.finished.host.watching, false);
  assert.equal(s.finished.host.feedback, null);
  const events = s.finished.host.events.filter(e => e.seq > s.start.host.lastSequence);
  ordered(events, ['admitted', 'connect', 'preparation-enter', 'preparation-return', 'native-enter', 'cancel-signal', 'transport-stopped', 'peer-retired', 'native-wait', 'app-departure', 'native-return', 'result-disposed', 'watch-stopped']);
  const probe = s.finished.host.lifetime.events.filter(e => e.stage === 'focus-return');
  assert.deepEqual(probe.map(e => e.name), ['armed', 'held', 'released', 'returned']);
  return { retainedAfterPeerReturn: true, extraDrainWhileRunning: false, noticeClearedOnDeparture: true };
}
function idle(value) {
  assert.equal(value.before.retained, 0);
  assert(value.before.ready && value.before.watching);
  assert(value.after.disposed && !value.after.ready && !value.after.watching && !value.after.bindingRunning);
  assert.equal(value.after.retained, 0);
  assert.equal(value.after.feedback, null);
  const events = value.after.events.filter(e => e.seq > value.before.lastSequence);
  assert(!events.some(e => ['connect', 'drain', 'retirement-scheduled', 'native-enter'].includes(e.name)));
  assert(events.some(e => e.name === 'binding-worker-return'));
  assert(events.some(e => e.name === 'watch-stopped'));
}
const cleanupValue = read('candidate-cleanup.json');
const nativeValue = read('candidate-native-return.json');
const results = { cleanup: cleanup(cleanupValue), nativeLifetime: nativeLifetime(nativeValue), keyboard: names.map(name => candidate(cohort(name))) };
idle(read('candidate-idle.json'));
const inherited = read('inherited-cleanup.json');
assert.deepEqual(inherited.failures, ['listing did not schedule one drain', 'cleanup feedback absent', 'listing did not retire returned operation', 'watchers did not retire after all returns']);
assert.equal(inherited.samples.finished.host.retained, 0, 'the inherited refused-row positive control did retire');
assert.throws(() => cleanup({ ...inherited, failures: [] }), 'actual inherited controller violates the new cleanup contract');
const mutations = [
  ['release while navigation held', cleanupValue, cleanup, v => { v.samples['list-while-held'].host.retained = 0; }],
  ['missing finishing feedback', cleanupValue, cleanup, v => { v.samples['refused-row'].host.feedback = null; }],
  ['listing queues two drains', cleanupValue, cleanup, v => { v.samples['list-while-held'].host.events.push({ name: 'retirement-scheduled' }); }],
  ['replayed navigation', cleanupValue, cleanup, v => { v.samples.finished.peer.events.push({ sequence: 999, name: 'command-enter' }); }],
  ['peer return releases native call', nativeValue, nativeLifetime, v => { v.samples['peer-returned'].host.retained = 0; }],
  ['teardown while native call held', nativeValue, nativeLifetime, v => { v.samples['list-while-held'].host.watching = false; }],
  ['departure leaves feedback', nativeValue, nativeLifetime, v => { v.samples.departed.host.feedback = 'finishing'; }],
  ['missing actual native return', nativeValue, nativeLifetime, v => { v.samples.finished.host.events = v.samples.finished.host.events.filter(e => e.name !== 'native-return'); }],
  ['untrusted image Space', cohort(names[0]), candidate, v => { imageDocument(v.after)[0].events.forEach(e => { if (e.code === 'Space') e.trusted = false; }); }],
  ['image does not scroll', cohort(names[0]), candidate, v => { imageDocument(v.after)[0].scroll.y = 0; }],
  ['terminal receives selection input', cohort(names[0]), candidate, v => { v.after.terminal += '\nLEAK'; }],
  ['changed image zoom', cohort(names[0]), candidate, v => { imageDocument(v.after)[0].image.zoom = '2'; }],
  ['missing image hook return', cohort(names[0]), candidate, v => { v.before.peer.events = v.before.peer.events.filter(e => e.name !== 'image-hook-return'); }],
];
for (const [name, original, check, mutate] of mutations) {
  const value = structuredClone(original); mutate(value);
  assert.throws(() => check(value), name);
}
const identity = text('candidate-final-before-identity.txt');
assert.equal(identity, text('candidate-final-after-identity.txt'));
assert.equal(text('inherited-before-identity.txt'), text('inherited-after-identity.txt'));
const inventory = new Map(identity.trim().split('\n').map(row => [row.slice(66), row.slice(0, 64)]));
const cache = [...inventory].filter(([path]) => path.startsWith('/Users/admin/.config/modaliser/sys/scheme/'));
assert(cache.length > 80);
for (const [path, sha] of cache) assert.equal(inventory.get(path.replace('/Users/admin/.config/modaliser/sys/scheme/', '/Applications/Modaliser.app/Contents/Resources/Modaliser_Modaliser.bundle/Scheme/')), sha, path);
const build = read('final-build.json');
const binary = read('final-binary-identity.json');
const inheritedBinary = read('inherited-binary-identity.json');
assert.equal(inheritedBinary.compiled.sha256, read('inherited-build.json').binarySHA256);
assert.equal(inheritedBinary.compiled.normalizedSHA256, inheritedBinary.deployed.normalizedSHA256);
assert(text('inherited-before-identity.txt').includes(`${inheritedBinary.deployed.sha256}  /Applications/Modaliser.app/Contents/MacOS/Modaliser\n`));
assert.equal(build.binarySHA256, binary.compiled.sha256);
assert.equal(binary.compiled.normalizedSHA256, binary.deployed.normalizedSHA256);
assert.equal(inventory.get('/Applications/Modaliser.app/Contents/MacOS/Modaliser'), binary.deployed.sha256);
for (const name of ['FocusExperiment', 'BindingObservation', 'SourceWire', 'SwiftCarrier', 'ImageObservation', 'ImagePreparation', 'ImageWire', 'LifetimeProbe']) {
  assert.equal(hash(new URL(name + '.swift', here)), build.during[`Sources/Modaliser/K148${name}.swift`]);
  assert.equal(hash(new URL('inherited/' + name + '.swift', here)), read('inherited-build.json').during[`Sources/Modaliser/K148${name}.swift`]);
}
for (const [path, expected] of Object.entries(build.before)) assert.equal(hash(path), expected, path);
for (const [name, sha] of Object.entries(read('companion-build.json').output)) {
  for (const root of ['/tmp/k141-extensions/antony.modaliser-companion-dev', '/Applications/Modaliser.app/Contents/Resources/ModaliserCompanion']) {
    assert.equal(inventory.get(root + '/out/src/' + name), sha);
  }
}
const output = { ...results, idleDisposal: true, inheritedCounterexample: inherited.failures,
  rejectedEvidenceMutations: mutations.map(([name]) => name), guestInputs: inventory.size,
  unchangedSchemeCacheFiles: cache.length, implementationStatus: 'unshipped design experiment' };
writeFileSync(new URL('verification.json', here), JSON.stringify(output, null, 2) + '\n');
console.log(JSON.stringify(output));
