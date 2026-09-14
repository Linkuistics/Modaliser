// Explicit native-window/layout stimuli against a retained actual-overlay row.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { run } from './drive.mjs';
import { peer, carrierControl, pause } from './guest.mjs';
import { control, snapshot } from './control.mjs';
import { capture } from './capture.mjs';
import { layout } from './layout.mjs';
import { press } from './layout-trial.mjs';
const [name, key, mode, action, workspace = 'k141-one'] = process.argv.slice(2);
const result = { name, key, mode, action, workspace, started: new Date().toISOString() };
const savedPeer = peer();
await press('f8');
result.marker = name.toUpperCase().replaceAll('-', '_');
run('input', 'type', result.marker); await press('down');
const start = await capture(name + '-start', 'candidate', workspace, savedPeer);
const bytes = start.terminal.trim().split('\n').map(JSON.parse);
assert(bytes.map(row => row.text).join('').endsWith(result.marker + '\x1b[B'));
assert(bytes.at(-1).time >= Date.parse(result.started));
if (mode !== 'refusal') carrierControl(mode === 'window' ? 'hold-command' : 'hold-layout-second', savedPeer);
await press('f6');
run('screen', 'capture', '-o', new URL(name + '-overlay.png', import.meta.url).pathname);
run('input', 'key', key);
if (mode !== 'refusal') {
  let held;
  for (let n = 0; n < 100; n++) {
    held = carrierControl('snapshot', savedPeer);
    if (mode === 'window' ? held.commandHeld : held.layoutHeld) break;
    await pause(10);
  }
  assert(mode === 'window' ? held.commandHeld : held.layoutHeld, 'selected invocation reaches the intended await');
  result.held = held;
  result.stimulus = mode === 'window' ? await control('depart-window', { title: action }) : await layout(action);
  result.released = carrierControl(mode === 'window' ? 'release-command' : 'release-layout', savedPeer);
}
for (let n = 0; n < 100 && snapshot().retained; n++) await pause(50);
const after = await capture(name + '-after', 'candidate', workspace, savedPeer);
result.hostEvents = after.host.events.filter(event => event.seq > start.host.lastSequence);
result.peerEvents = after.peer.events.filter(event => event.sequence > start.peer.sequence);
assert.equal(after.host.retained, 0, 'all selected work returns');
assert.equal(result.hostEvents.filter(event => event.name === 'native-enter').length, 0, 'no native image focus claim');
assert.equal(result.hostEvents.filter(event => event.name === 'native-return').length, 0);
assert.equal(after.terminal, start.terminal, 'selection stays out of the terminal');
assert(result.hostEvents.some(event => event.name === 'admitted'), 'actual overlay selection was admitted');
assert.equal(result.hostEvents.filter(event => ['result-returned', 'result-failed', 'result-cancelled'].includes(event.name)).length, 1, 'actual transaction returned with its reported outcome');
if (mode === 'window') assert(!after.tabs.focused, 'the original native window really lost focus');
else assert(result.hostEvents.some(event => event.name === 'image-observed' && event.outcome === 'refused'), 'image preparation explicitly refused');
result.ended = new Date().toISOString();
result.passed = true;
writeFileSync(new URL(name + '.json', import.meta.url), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ name, passed: true, hostEvents: result.hostEvents, peerEvents: result.peerEvents }));
