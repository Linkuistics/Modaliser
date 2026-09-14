// Explicit GUI pacing is experiment setup, never a candidate readiness policy.
import assert from 'node:assert/strict';
import { existsSync, writeFileSync } from 'node:fs';
import { run } from './drive.mjs';
import { pause } from './guest.mjs';
import { capture } from './capture.mjs';

const [name, key, expectedColumnText, countText] = process.argv.slice(2);
assert(/^[a-z0-9-]+$/.test(name ?? ''));
assert(['h', 'j', 'k', 'l'].includes(key));
const expectedColumn = Number(expectedColumnText);
const count = Number(countText);
assert([2, 3].includes(count));
assert(!existsSync(new URL(`${name}.json`, import.meta.url)));
const press = async key => {
  run('input', 'key-down', key); await pause(150);
  run('input', 'key-up', key); await pause(1000);
};
// The newly split image can leave native keys ineffective. Starting focus is
// fixture setup: click the visible terminal, then prove input with new bytes.
run('input', 'click', '816', '921'); await pause(1000);
await press('f8');
const marker = name.toUpperCase().replaceAll('-', '_');
run('input', 'type', marker); await pause(800); await press('down');
const start = await capture(`${name}-start`);
const bytes = start.terminal.trim().split('\n').map(JSON.parse).map(row => row.text).join('');
assert(bytes.endsWith(marker + '\x1b[B'), 'fresh terminal marker and arrow required');
assert.equal(start.tabs.groups.length, count, 'intended group count');
assert.equal(start.host.ready, true, 'source must be ready before layout trial');
assert.equal(start.host.retained, 0, 'no earlier work may own this trial');
assert.equal(start.host.dropped, 0, 'complete host journal');
await press('f6');
const overlay = await capture(`${name}-overlay`);
const editors = overlay.parts.result.editors;
assert(editors.length <= 4, 'this fixture uses only the visible single-letter assignments');
const target = editors[['h', 'j', 'k', 'l'].indexOf(key)];
assert.equal(target.label, 'focus.svg', 'visible key must name the intended image row');
assert.equal(target.group, expectedColumn, 'saved group must match the intended row');
assert.equal(target.path, '/tmp/k141-one/focus.svg');
const duplicates = editors.filter(row => row.path === target.path);
assert(duplicates.length >= 2, 'duplicate resource in separate groups required');
assert.equal(new Set(duplicates.map(row => row.group)).size, duplicates.length);
assert.equal(overlay.terminal, start.terminal, 'overlay key must not reach terminal');
await press(key);
const after = await capture(`${name}-after`);
const host = after.host.events.filter(row => row.seq > overlay.host.lastSequence);
const peer = after.peer.events.filter(row => row.sequence > overlay.peer.sequence);
assert.equal(after.terminal, start.terminal, 'selection keys must not reach terminal');
assert.equal(after.parts.result.peer, overlay.parts.result.peer, 'same live peer');
assert.equal(after.host.retained, 0, 'actual carrier return required');
assert.equal(after.host.dropped, 0, 'complete final journal');
const active = after.tabs.groups.find(group => group.active);
assert.equal(active?.column, target.group, 'saved group must activate');
assert.equal(active.tabs.find(tab => tab.active)?.label, target.label, 'saved image must select');
for (const event of ['admitted', 'connect', 'preparation-enter', 'preparation-return', 'preparation-failed', 'peer-retired', 'result-failed']) {
  assert.equal(host.filter(row => row.name === event && row.token === target.token).length, 1, event);
}
assert(!host.some(row => row.name === 'native-enter' || row.name === 'native-return'), 'no native focus dispatch');
assert(!host.some(row => row.name === 'cancel-signal' || row.name === 'parked'), 'refusal must not be inferred from cancellation or timeout');
const observation = host.find(row => row.name === 'image-observed' && row.outcome === 'refused');
assert(observation, 'native resolver must report its refusal');
assert.equal(observation.token, target.token);
assert.equal(observation.reads, 0, 'unsupported public layout refuses before native traversal');
assert.deepEqual(observation.attempts.map(row => row.result), ['unsupported public single-group shape']);
assert.equal(peer.filter(row => row.name === 'activation-enter' && row.value === target.token).length, 1);
assert.equal(peer.filter(row => row.name === 'activation-return' && row.value === target.token).length, 1);
for (const event of ['image-hook-enter', 'image-hook-return', 'image-prepared']) {
  assert.equal(peer.filter(row => row.name === event && row.value === observation.key).length, 1, event);
}
assert(!peer.some(row => row.name === 'image-validated'), 'refused preparation cannot reach later validation');
const admitted = host.find(row => row.name === 'admitted');
const returned = host.find(row => row.name === 'result-failed');
const result = { name, key, target, groupCount: count, start: start.sample, overlay: overlay.sample,
  after: after.sample, hostEvents: host, peerEvents: peer, observation,
  admissionToReturnMs: (returned.time - admitted.time) * 1000 };
writeFileSync(new URL(`${name}.json`, import.meta.url), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ name, target, groupCount: count, admissionToReturnMs: result.admissionToReturnMs, nativeReads: observation.reads }));
