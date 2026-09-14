// Offline evidence checks. Never drives a guest or rewrites the live instrument.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const here = new URL('./', import.meta.url);
const inputs = {};
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
function bytes(path) {
  const absolute = path instanceof URL ? fileURLToPath(path) : resolve(path);
  const value = readFileSync(absolute);
  const sha = digest(value);
  if (inputs[absolute]) assert.equal(sha, inputs[absolute], 'input changed while reading');
  inputs[absolute] = sha;
  return value;
}
const text = name => bytes(new URL(name, here)).toString();
const read = name => JSON.parse(text(name));
bytes(import.meta.url.startsWith('file:') ? new URL(import.meta.url) : import.meta.url);
bytes(process.execPath);
const actions = text('actions.jsonl').trim().split('\n').map(JSON.parse);
const marker = name => name.toUpperCase().replaceAll('-', '_');
const documents = state => state.runtime.results.flatMap(t => t.entries.map(e => e.result.result?.value)).filter(v => v?.document);
const images = state => documents(state).filter(v => v.image?.width === 400 && v.image.height === 2400);
const clock = state => Math.min(...documents(state).map(v => v.time));
const selector = row => [row.token, row.group, row.label, row.path];
const event = (events, name) => {
  const found = events.filter(e => e.name === name);
  assert.equal(found.length, 1, `one ${name}`);
  return found[0];
};
function ordered(events, names) {
  let previous = -1;
  for (const name of names) {
    const index = events.indexOf(event(events, name));
    assert(index > previous, `ordered ${name}`);
    previous = index;
  }
}
function journal(state) {
  assert.equal(state.host.error, null);
  assert.equal(state.host.dropped, 0, 'no dropped host records');
  assert.equal(state.host.retained, 0, 'no retained work at sample boundary');
  assert.equal(state.host.ready, true);
  assert.equal(state.host.boundPeer, state.parts.result.peer);
  assert.equal(state.peer.image, null, 'peer hook has actually released');
  assert.equal(state.host.events.length, state.host.lastSequence, 'host history starts at boot');
  assert.equal(state.peer.events.length, state.peer.sequence, 'peer history has not wrapped');
  state.host.events.forEach((e, i) => assert.equal(e.seq, i + 1, 'contiguous host journal'));
  state.peer.events.forEach((e, i) => assert.equal(e.sequence, i + 1, 'contiguous peer journal'));
}
function runEvidence(name, start, states) {
  const run = read(`${name}-run.json`);
  assert.equal(run.label, name);
  assert.equal(run.args[0], name, 'same trial and wrapper identity');
  assert.equal(run.status, 0);
  assert.deepEqual(run.before, run.after, 'immutable per-run host inputs');
  for (const [path, sha] of Object.entries(run.before)) {
    // The first control predates the terminal-click fix; its unused layout
    // helper's exact bytes are retained under the preclick name.
    const saved = path.endsWith('/layout-trial.mjs') && name === 'single-before'
      ? new URL('preclick-layout-trial.mjs', here) : path;
    assert.equal(digest(bytes(saved)), sha, `retained instrument: ${path}`);
  }
  const begin = Date.parse(run.started), end = Date.parse(run.ended);
  assert(Number.isFinite(begin) && end > begin);
  const input = actions.filter(a => a.args[0] === 'input' && Date.parse(a.started) >= begin && Date.parse(a.ended) <= end);
  assert(input.length > 0);
  for (const a of input) {
    assert.equal(a.status, 0);
    assert.deepEqual(a.args.slice(-3), ['--vm', 'custom-layout-refusal-k143', '--json']);
    const response = JSON.parse(a.stdout);
    assert.equal(response.ok, true);
    assert(!response.timed_out);
  }
  assert.equal(input.filter(a => a.args[1] === 'type' && a.args[2] === marker(name)).length, 1, 'fresh input action');
  const received = start.terminal.trim().split('\n').map(JSON.parse);
  const fresh = received.filter(e => e.time >= begin && e.time <= clock(start));
  assert.equal(fresh.map(e => e.text).join(''), marker(name) + '\x1b[B', 'fresh terminal bytes within this run');
  assert(fresh.every(e => Buffer.from(e.text).toString('hex') === e.hex), 'terminal byte encoding');
  assert(received.map(e => e.text).join('').endsWith(marker(name) + '\x1b[B'));
  for (const state of states) {
    journal(state);
    assert(documents(state).every(d => d.time > begin && d.time < end), 'sample belongs to this run');
    assert.equal(state.terminal, start.terminal, 'no terminal leakage after starting focus');
    assert.equal(state.parts.result.peer, start.parts.result.peer, 'same saved live peer');
  }
  return { run, begin, end, input };
}
const state = (name, stage) => read(`${name}-${stage}-state.json`);
const refusalCohort = name => ({ name, start: state(name, 'start'), overlay: state(name, 'overlay'), after: state(name, 'after') });
function selected(saved, after, target) {
  const groupRows = saved.parts.result.editors.filter(e => e.group === target.group);
  const slot = groupRows.findIndex(e => e.token === target.token);
  assert(slot >= 0);
  assert.equal(after.tabs.focused, true);
  assert.equal(after.parts.result.focused, true);
  assert.deepEqual(after.parts.result.editors.map(selector), saved.parts.result.editors.map(selector), 'same saved tokens, groups, labels and resources');
  const active = after.tabs.groups.filter(g => g.active);
  assert.equal(active.length, 1);
  assert.equal(active[0].column, target.group, 'saved group selected');
  const tabs = active[0].tabs.filter(t => t.active);
  assert.equal(tabs.length, 1);
  assert.equal(tabs[0].index, slot, 'saved group-local slot selected');
  assert.equal(tabs[0].label, target.label);
  assert.equal(tabs[0].viewType, 'imagePreview.previewEditor');
  assert.deepEqual(active[0].tabs.map(t => [t.index, t.label]), groupRows.map((e, i) => [i, e.label]));
  const final = after.parts.result.editors.filter(e => e.group === target.group && e.active);
  assert.equal(final.length, 1);
  assert.deepEqual(selector(final[0]), selector(target), 'exact saved active resource');
  return slot;
}
function refusal(value) {
  const { name, start, overlay, after } = value;
  const { run, begin, end, input } = runEvidence(name, start, [start, overlay, after]);
  const [trialName, key, column, groups] = run.args;
  assert.equal(trialName, name);
  const target = overlay.parts.result.editors[['h', 'j', 'k', 'l'].indexOf(key)];
  assert.equal(target.label, 'focus.svg');
  assert.equal(target.path, '/tmp/k141-one/focus.svg');
  assert.equal(target.group, Number(column));
  assert.equal(start.tabs.groups.length, Number(groups));
  assert.equal(after.tabs.groups.length, Number(groups));
  assert.deepEqual(overlay.parts.result.editors.map(selector), start.parts.result.editors.map(selector));
  const duplicates = overlay.parts.result.editors.filter(e => e.path === target.path);
  assert(duplicates.length >= 2);
  assert.equal(new Set(duplicates.map(e => e.group)).size, duplicates.length);
  assert.deepEqual(input.filter(a => a.args[1] === 'key-down').map(a => a.args[2]), ['f8', 'down', 'f6', key]);
  assert.equal(input.filter(a => a.args[1] === 'click').length, 1, 'only terminal setup click');
  const slot = selected(overlay, after, target);
  // Include the overlay interval too, so an early native call cannot hide
  // behind the narrower selection snapshot used by the original instrument.
  const host = after.host.events.filter(e => e.seq > start.host.lastSequence);
  const peer = after.peer.events.filter(e => e.sequence > start.peer.sequence);
  assert(host.every(e => e.time * 1000 > begin && e.time * 1000 < end));
  assert.deepEqual(host.map(e => e.name), ['prepare-request', 'admitted', 'connect', 'preparation-enter', 'image-observed',
    'preparation-return', 'preparation-failed', 'peer-retired', 'native-wait', 'result-failed'], 'refusal path without native dispatch or cancellation');
  assert(host.filter(e => e.token !== undefined).every(e => e.token === target.token), 'one saved token throughout');
  assert.equal(event(host, 'admitted').peer, overlay.parts.result.peer);
  const observation = event(host, 'image-observed');
  assert.equal(observation.outcome, 'refused');
  assert.equal(observation.reads, 0, 'no image target attribute traversal');
  assert.equal(observation.nodes, 0);
  assert.deepEqual(observation.attempts.map(a => a.result), ['unsupported public single-group shape'], 'explicit layout refusal');
  ordered(peer, ['activation-enter', 'image-hook-enter', 'image-prepared', 'image-hook-return', 'activation-return']);
  assert.equal(event(peer, 'activation-enter').value, target.token);
  assert.equal(event(peer, 'activation-return').value, target.token);
  assert(peer.filter(e => e.name.startsWith('image-')).every(e => e.value === observation.key));
  assert(!peer.some(e => e.name === 'image-validated'));
  const commands = peer.filter(e => ['command-enter', 'workbench-return'].includes(e.name));
  assert(commands.length > 0 && commands.length % 2 === 0);
  for (let i = 0; i < commands.length; i += 2) {
    assert.equal(commands[i].name, 'command-enter');
    assert.equal(commands[i + 1].name, 'workbench-return');
    assert.equal(commands[i].value, commands[i + 1].value, 'actual matching navigation return');
  }
  const milliseconds = (event(host, 'result-failed').time - event(host, 'admitted').time) * 1000;
  assert(milliseconds > 0);
  const recorded = read(`${name}.json`);
  assert.deepEqual(recorded.target, target);
  assert.deepEqual(recorded.hostEvents, host.filter(e => e.seq > overlay.host.lastSequence));
  assert.deepEqual(recorded.peerEvents, peer);
  assert.deepEqual(recorded.observation, observation);
  assert.equal(recorded.admissionToReturnMs, milliseconds);
  return { name, token: target.token, column: target.group, slot, groupCount: Number(groups), admissionToReturnMs: milliseconds, reads: observation.reads };
}
const keyboardCohort = name => ({ name, start: state(name, 'start'), before: state(name, 'before'), after: state(name, 'after') });
function keyboard(value, native = false) {
  const { name, start, before, after } = value;
  const { input } = runEvidence(name, start, [start, before, after]);
  assert.equal(before.tabs.groups.length, 1);
  const target = start.parts.result.editors.find(e => e.label === 'focus.svg');
  selected(start, before, target);
  selected(start, after, target);
  assert.equal(images(before).length, 1);
  assert.equal(images(after).length, 1);
  const b = images(before)[0], a = images(after)[0];
  assert.equal(b.url, a.url);
  assert.equal(b.scroll.y, 0);
  assert(a.scroll.y > 0 && a.scroll.y < a.scroll.fullHeight - a.scroll.height, 'image scroll effect');
  assert.equal(b.image.zoom, '1');
  assert.equal(a.image.zoom, b.image.zoom, 'unchanged zoom');
  const space = a.events.filter(e => e.code === 'Space' && e.time > b.time);
  assert.deepEqual(space.map(e => e.type), ['keydown', 'keyup']);
  assert(space.every(e => e.trusted && e.focused && e.key === ' ' && !e.ctrl && !e.meta && !e.alt && !e.shift), 'trusted unmodified image Space');
  assert(space.every(e => e.time < a.time && e.target.tag === 'BODY' && e.target.classes.split(' ').includes('image') && !e.defaultPreventedAfterDispatch));
  assert.deepEqual(input.filter(a => a.args[1] === 'key-down').map(a => a.args[2]), native ? ['f8', 'down', 'f9', 'space'] : ['f8', 'down', 'f6', 'h', 'space']);
  const host = before.host.events.filter(e => e.seq > start.host.lastSequence);
  const peer = before.peer.events.filter(e => e.sequence > start.peer.sequence);
  assert.equal(after.host.lastSequence, before.host.lastSequence);
  assert.equal(after.peer.sequence, before.peer.sequence);
  const result = { name, scroll: a.scroll.y, zoom: a.image.zoom, trustedImageSpaces: space.length };
  const recorded = read(`${name}.json`);
  assert(recorded.terminalUnchanged && recorded.scrollBefore === b.scroll.y && recorded.scrollAfter === a.scroll.y);
  assert.equal(recorded.zoomBefore, b.image.zoom);
  assert.equal(recorded.zoomAfter, a.image.zoom);
  assert.deepEqual(recorded.hostEvents, host);
  assert.deepEqual(recorded.peerEvents, peer);
  if (native) {
    assert.deepEqual(host, []);
    assert.deepEqual(peer, []);
    const commands = before.nativeCommands.slice(start.nativeCommands.length).trim().split('\n').map(JSON.parse);
    assert.deepEqual(commands.map(e => [e.phase, e.id]), [['before', 'workbench.action.focusActiveEditorGroup'], ['settled', 'workbench.action.focusActiveEditorGroup']]);
  } else {
    ordered(host, ['admitted', 'connect', 'preparation-enter', 'preparation-return', 'native-enter', 'native-return', 'native-returned', 'peer-retired', 'result-returned']);
    ordered(peer, ['activation-enter', 'command-enter', 'workbench-return', 'image-hook-enter', 'image-prepared', 'image-validated', 'image-hook-return', 'activation-return']);
    assert(host.filter(e => e.token !== undefined).every(e => e.token === target.token));
    assert.equal(event(host, 'admitted').peer, start.parts.result.peer);
    const observed = host.filter(e => e.name === 'image-observed');
    assert.equal(observed.length, 2);
    assert(observed.every(e => e.outcome === 'prepared' && e.key === observed[0].key));
    assert(peer.filter(e => e.name.startsWith('image-')).every(e => e.value === observed[0].key));
    assert.equal(event(peer, 'activation-enter').value, target.token);
    assert.equal(event(peer, 'activation-return').value, target.token);
    result.admissionToReturnMs = (event(host, 'result-returned').time - event(host, 'admitted').time) * 1000;
    result.preparationReads = observed.find(e => e.reads).reads;
  }
  return result;
}
const names = ['duplicate-left-final', 'duplicate-right-final', 'reordered-final', 'nested-bottom-final'];
const refusals = names.map(n => refusal(refusalCohort(n)));
const keyboardControls = ['single-before', 'single-after'].map(n => keyboard(keyboardCohort(n)));
const nativeControl = keyboard(keyboardCohort('native-after'), true);
const mutations = [
  ['stale terminal timestamps', v => { for (const s of [v.start, v.overlay, v.after]) s.terminal = s.terminal.trim().split('\n').map(JSON.parse).map(e => JSON.stringify({ ...e, time: 1 })).join('\n') + '\n'; }, /fresh terminal bytes/],
  ['same-basename wrong slot', v => { const g = v.after.tabs.groups.find(g => g.active); g.tabs[0].active = false; g.tabs[1].active = true; g.tabs[1].label = 'focus.svg'; }, /group-local slot/],
  ['same-basename wrong resource', v => { v.after.parts.result.editors[0].path = '/tmp/other/focus.svg'; }, /same saved tokens/],
  ['wrong saved token', v => { v.overlay.parts.result.editors[0].token = 999; }, /./],
  ['missing actual retirement', v => { v.after.host.events.findLast(e => e.name === 'peer-retired').name = 'peer-lost'; }, /refusal path/],
  ['native dispatch during refusal', v => { v.after.host.events.findLast(e => e.name === 'native-wait').name = 'native-enter'; }, /refusal path/],
  ['cancellation substituted for refusal', v => { v.after.host.events.findLast(e => e.name === 'preparation-failed').name = 'cancel-signal'; }, /refusal path/],
  ['wrong refusal reason', v => { v.after.host.events.findLast(e => e.name === 'image-observed').attempts[0].result = 'timeout'; }, /explicit layout refusal/],
  ['missing hook return', v => { v.after.peer.events.findLast(e => e.name === 'image-hook-return').name = 'socket-eof'; }, /one image-hook-return/],
  ['unretired work', v => { v.after.host.retained = 1; }, /retained work/],
];
for (const [name, mutate, reason] of mutations) {
  const v = structuredClone(refusalCohort(names[0])); mutate(v);
  assert.throws(() => refusal(v), reason, name);
}
const keyMutations = [
  ['untrusted Space', v => { images(v.after)[0].events.filter(e => e.code === 'Space').forEach(e => { e.trusted = false; }); }, /trusted unmodified/],
  ['no scroll', v => { images(v.after)[0].scroll.y = 0; }, /image scroll effect/],
  ['changed zoom', v => { images(v.after)[0].image.zoom = '2'; }, /unchanged zoom/],
  ['terminal leakage', v => { v.after.terminal += 'LEAK'; }, /terminal leakage/],
];
for (const [name, mutate, reason] of keyMutations) {
  const v = structuredClone(keyboardCohort('single-after')); mutate(v);
  assert.throws(() => keyboard(v), reason, name);
}
const reorder = read('reorder-setup.json');
const markedColumn = tabs => tabs.groups.find(g => g.tabs.some(t => t.label === 'alpha.txt')).column;
assert.equal(markedColumn(reorder.before), 1);
assert.equal(markedColumn(reorder.after), 2);
const nested = read('nested-setup.json');
assert.equal(nested.before.groups.length, 2);
assert.equal(nested.after.groups.length, 3);
assert.equal(markedColumn(nested.after), 3);
const restore = read('restore-setup.json');
assert.equal(restore.before.groups.length, 3);
assert.equal(restore.after.groups.length, 1);
const identity = text('final-before-identity.txt');
assert.equal(identity, text('final-after-identity.txt'), 'complete guest inventories match');
const inventory = identity.trim().split('\n');
assert.equal(new Set(inventory.map(r => r.slice(66))).size, inventory.length, 'one hash per named input');
const subjects = read('subjects.json');
for (const [path, sha] of Object.entries(subjects.inherited)) assert.equal(digest(bytes(path)), sha, 'immutable predecessor: ' + path);
const binary = read('final-binary-identity.json');
assert.equal(binary.compiled.sha256, subjects.build.binarySHA256);
assert.equal(binary.compiled.normalizedSHA256, binary.deployed.normalizedSHA256);
assert.equal(binary.compiled.signature.offset, binary.deployed.signature.offset);
assert(identity.includes(`${binary.deployed.sha256}  /Applications/Modaliser.app/Contents/MacOS/Modaliser\n`));
const cache = inventory.filter(r => r.slice(66).startsWith('/Users/admin/.config/modaliser/sys/scheme/'));
assert.equal(cache.length, 91);
for (const row of cache) {
  const destination = row.slice(66).replace('/Users/admin/.config/modaliser/sys/scheme/', 'Modaliser_Modaliser.bundle/Scheme/');
  assert.equal(Object.values(subjects.assembly.inputs).find(e => e.destination === destination)?.sha256, row.slice(0, 64));
}
for (const entry of Object.values(subjects.assembly.inputs)) {
  const paths = entry.destination.startsWith('companion/')
    ? ['/Applications/Modaliser.app/Contents/Resources/ModaliserCompanion/' + entry.destination.slice(10), '/tmp/k141-extensions/antony.modaliser-companion-dev/' + entry.destination.slice(10)]
    : ['/Applications/Modaliser.app/Contents/' + (entry.destination === 'Info.plist' ? '' : 'Resources/') + entry.destination];
  for (const path of paths) assert(identity.includes(`${entry.sha256}  ${path}\n`), path);
}
const excluded = read('duplicate-left-run.json');
assert.notEqual(excluded.status, 0);
assert(text('duplicate-left-run.log').includes('fresh terminal marker and arrow required'));
const stop = read('vm-stop.json');
assert(stop.ok && stop.stopped && stop.id === 'custom-layout-refusal-k143');
// Every byte read by this offline instrument is frozen for its entire run.
for (const [path, sha] of Object.entries(inputs)) assert.equal(digest(readFileSync(path)), sha, 'offline input changed: ' + path);
const output = { refusals, keyboardControls, nativeControl,
  rejectedMutations: [...mutations, ...keyMutations].map(([name]) => name),
  guestInputs: inventory.length, schemeCacheInputs: cache.length,
  predecessorInputs: Object.keys(subjects.inherited).length,
  stoppedVM: stop.id, inputs };
writeFileSync(new URL('verification.json', here), JSON.stringify(output, null, 2) + '\n');
console.log(JSON.stringify({ ...output, inputs: `${Object.keys(inputs).length} named inputs hashed before/after` }));
