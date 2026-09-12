// Evidence verification, not a production target resolver or focus implementation.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { gunzipSync } from 'node:zlib';

const root = new URL('./', import.meta.url);
const json = name => JSON.parse(readFileSync(new URL(name, root), 'utf8'));
const native = name => JSON.parse(gunzipSync(readFileSync(new URL(`${name}-relations.json.gz`, root))));
const value = (node, attribute) => node.attributes[attribute]?.error === 0 ? node.attributes[attribute].value : undefined;
const first = json('single-ready-before.json').peers[0].marker.peer;
const second = json('two-visible-before.json').peers.find(row => row.marker.peer !== first).marker.peer;
const cases = [
  ['single-ready', ['current']],
  ['two-windows', ['background', 'absent']], // welcome dialog masks the second marker
  ['two-visible', ['background', 'current']],
  ['item-hidden', ['background', 'absent']],
  ['item-shown', ['background', 'current']],
  ['item-renewed', ['background', 'current']],
];

function locate(tree, id) {
  if (tree.gaps.length) return { outcome: 'incomplete' };
  const matches = tree.nodes.filter(node => value(node, 'AXDOMIdentifier') === id);
  if (matches.length !== 1) return { outcome: matches.length ? 'ambiguous' : 'absent' };
  const marker = matches[0];
  const reference = value(marker, 'AXWindow');
  const window = tree.nodes.find(node => node.node === reference?.node);
  if (reference?.pidResult !== 0 || reference.pid !== tree.pid || !window ||
      value(window, 'AXRole') !== 'AXWindow' || window.path.length !== 1 ||
      marker.path[0] !== window.path[0]) return { outcome: 'wrong-window' };
  return { outcome: 'identified', marker: marker.node, window: window.node, title: value(window, 'AXTitle') };
}

function assess(sample, peer) {
  const { before, after, tree } = sample;
  const a = before.peers.find(row => row.marker.peer === peer);
  const b = after.peers.find(row => row.marker.peer === peer);
  if (!a || !b || a.error || b.error) return { outcome: 'peer-unavailable' };
  for (const [phase, row] of [[before, a], [after, b]]) {
    assert.equal(row.reply.id, `${phase.label}-k49-marker-${basename(peer)}.json`, 'reply request identity');
    assert.equal(row.reply.result.protocol, 1, 'protocol');
    assert.equal(row.reply.result.peer, peer, 'reply peer');
    assert.equal(row.marker.nativeId,
      `antony.modaliser-companion.rendezvous-${basename(peer)}-${row.marker.serial}`, 'marker peer identity');
    assert.equal(row.marker.itemId, `rendezvous-${basename(peer)}-${row.marker.serial}`, 'public item identity');
  }
  assert.deepEqual(a.marker, b.marker, 'marker changed during sample');
  assert.deepEqual(a.reply.result, b.reply.result, 'peer changed during sample');
  const found = locate(tree, a.marker.nativeId);
  if (found.outcome !== 'identified') return found;
  if (!a.marker.shown) return { outcome: 'stale' };
  if (!a.reply.result.focused || tree.frontmostPid !== tree.pid ||
      tree.focusedWindow?.pid !== tree.pid || tree.focusedWindow?.pidResult !== 0 ||
      tree.focusedWindow?.node !== found.window) return { ...found, outcome: 'background' };
  return { ...found, outcome: 'current' };
}

const samples = new Map();
const report = [];
for (const [name, expected] of cases) {
  const sample = { before: json(`${name}-before.json`), after: json(`${name}-after.json`), tree: native(name) };
  const command = json(`${name}-command.json`);
  assert.equal(command.exit_code, 0, 'native launcher exit');
  assert.equal(command.timed_out, false, 'native launcher timeout');
  assert.equal(sample.before.label, `${name}-before`);
  assert.equal(sample.after.label, `${name}-after`);
  assert.ok(sample.before.time <= sample.tree.time * 1000 && sample.tree.time * 1000 <= sample.after.time, 'native timestamp bracket');
  assert.equal(sample.tree.nodeCount, sample.tree.nodes.length);
  assert.equal(new Set(sample.tree.nodes.map(node => node.node)).size, sample.tree.nodeCount);
  assert.deepEqual(sample.tree.gaps, [], 'native traversal gaps');
  const peers = name === 'single-ready' ? [first] : [first, second];
  assert.deepEqual(sample.before.peers.map(row => row.marker.peer).sort(), peers.toSorted(), 'sample peer set');
  const outcomes = peers.map(peer => assess(sample, peer));
  assert.deepEqual(outcomes.map(result => result.outcome), expected, `${name} outcomes`);
  if (peers.length === 2) {
    const windows = sample.tree.nodes.filter(node => value(node, 'AXRole') === 'AXWindow' && node.path.length === 1);
    assert.equal(windows.length, 2, 'two native windows');
    assert.equal(new Set(windows.map(node => value(node, 'AXTitle'))).size, 1, 'identical native titles');
    assert.ok(sample.before.peers.every(row => row.reply.result.editors.some(tab => tab.label === 'focus.svg')), 'matching editor labels');
  }
  samples.set(name, sample);
  report.push({ name, milliseconds: sample.after.time - sample.before.time, outcomes });
}

const shown = samples.get('item-shown');
const renewed = samples.get('item-renewed');
const markerFor = (sample, peer) => sample.before.peers.find(row => row.marker.peer === peer).marker;
assert.equal(markerFor(shown, second).serial, 1);
assert.equal(markerFor(renewed, second).serial, 2);
assert.equal(locate(renewed.tree, markerFor(shown, second).nativeId).outcome, 'absent', 'obsolete marker removed');
assert.equal(markerFor(shown, first).nativeId, markerFor(renewed, first).nativeId, 'other peer marker unchanged');
assert.equal(markerFor(samples.get('item-hidden'), second).shown, false, 'hide command reached companion');
assert.equal(markerFor(samples.get('item-shown'), second).shown, true, 'show command reached companion');

const controls = [];
function mutation(name, change, outcome) {
  const sample = structuredClone(samples.get('two-visible'));
  change(sample);
  if (outcome instanceof RegExp) assert.throws(() => assess(sample, second), outcome, name);
  else assert.equal(assess(sample, second).outcome, outcome, name);
  assert.equal(assess(samples.get('two-visible'), second).outcome, 'current', `${name} restored control`);
  controls.push(name);
}
const match = sample => sample.tree.nodes.find(node => value(node, 'AXDOMIdentifier') === markerFor(sample, second).nativeId);
mutation('missing marker', sample => { match(sample).attributes.AXDOMIdentifier.value = 'missing'; }, 'absent');
mutation('duplicate marker', sample => {
  const other = sample.tree.nodes.find(node => value(node, 'AXDOMIdentifier') === markerFor(sample, first).nativeId);
  other.attributes.AXDOMIdentifier.value = markerFor(sample, second).nativeId;
}, 'ambiguous');
mutation('foreign marker PID', sample => { match(sample).attributes.AXWindow.value.pid++; }, 'wrong-window');
mutation('cross-window reference', sample => {
  const other = sample.tree.nodes.find(node => value(node, 'AXDOMIdentifier') === markerFor(sample, first).nativeId);
  match(sample).attributes.AXWindow.value = structuredClone(value(other, 'AXWindow'));
}, 'wrong-window');
mutation('native traversal gap', sample => { sample.tree.gaps.push({ reason: 'omitted branch' }); }, 'incomplete');
mutation('foreign frontmost application', sample => { sample.tree.frontmostPid++; }, 'background');
mutation('native focused window changed', sample => {
  const other = locate(sample.tree, markerFor(sample, first).nativeId);
  sample.tree.focusedWindow.node = other.window;
}, 'background');
mutation('peer lost focus', sample => {
  for (const phase of [sample.before, sample.after]) phase.peers.find(row => row.marker.peer === second).reply.result.focused = false;
}, 'background');
mutation('mismatched reply peer', sample => { sample.before.peers.find(row => row.marker.peer === second).reply.result.peer = first; }, /reply peer/);
mutation('mismatched marker peer', sample => { markerFor(sample, second).nativeId = markerFor(sample, first).nativeId; }, /marker peer identity/);
mutation('marker changed across sample', sample => { sample.after.peers.find(row => row.marker.peer === second).marker.shown = false; }, /marker changed during sample/);

const beforeHost = json('before-host.json');
const afterHost = json('after-host.json');
const beforeGuest = json('before-guest.json');
const afterGuest = json('after-guest.json');
assert.deepEqual(beforeHost, afterHost, 'host named input hashes');
assert.deepEqual(beforeGuest, afterGuest, 'guest named input hashes');
const hostHash = path => beforeHost.find(row => row.path === path)?.sha256;
const guestHash = path => beforeGuest.find(row => row.path === path)?.sha256;
for (const row of beforeGuest.filter(row => row.path.includes('/out/src/'))) {
  const name = basename(row.path);
  assert.equal(row.sha256, hostHash(name === 'extension.js' ? '/tmp/k49-extension.js' : `vscode-extension/out/src/${name}`), `guest companion ${name}`);
}
assert.equal(guestHash('/tmp/k49-marker.cjs'), hostHash('docs/research/custom-rendezvous-evidence/marker.cjs'));
assert.equal(guestHash('/tmp/k49-ax-relations'), hostHash('/tmp/k49-ax-relations'));
const stop = json('clone-stop.json');
assert.equal(stop.ok, true, 'owned clone stopped');
assert.equal(stop.id, 'custom-rendezvous-k49');
console.log(JSON.stringify({ cases: report, mutationControls: controls, hostInputs: beforeHost.length, guestInputs: beforeGuest.length }, null, 2));
