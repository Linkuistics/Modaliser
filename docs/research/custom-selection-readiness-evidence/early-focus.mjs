// Real early-row control; the assertion is intentionally run on predecessor bytes first.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { run } from './drive.mjs';
import { snapshot, pause } from './control.mjs';
import { read, parts } from './guest.mjs';

const [name, mode = 'ready'] = process.argv.slice(2);
assert(/^[a-z0-9-]+$/.test(name ?? ''));
assert(['ready', 'depart', 'window'].includes(mode));
const inventory = () => Object.fromEntries(readdirSync(new URL('.', import.meta.url))
  .filter(name => /\.(mjs|swift|scm)$/.test(name)).sort().map(name => [name,
    createHash('sha256').update(readFileSync(new URL(name, import.meta.url))).digest('hex')]));
const inputs = inventory();
const started = new Date().toISOString();
const marker = name.toUpperCase().replaceAll('-', '_');
run('input', 'key', 'f8');
await pause(300);
run('input', 'type', marker);
run('input', 'key', 'down');
await pause(300);
const terminal = read('/tmp/k141-terminal-events.jsonl').toString();
const records = terminal.trim().split('\n').map(JSON.parse);
assert(records.map(row => row.text).join('').endsWith(marker + '\x1b[B'), 'fresh terminal marker and arrow');
assert(records.at(-1).time >= Date.parse(started), 'terminal control belongs to this run');
const saved = parts();
const tabsBefore = JSON.parse(read('/tmp/k41-tabs.json'));
const start = snapshot();
assert(!start.ready && !start.bindingRunning && !start.disposed && start.retained === 0);
run('input', 'key', 'f6');
let admission;
for (let attempt = 0; attempt < 20; attempt++) {
  admission = snapshot();
  if (admission.bindingRunning) break;
  await pause(30);
}
assert(admission.bindingRunning && !admission.ready, 'row must be pressed during real acquisition');
run('input', 'key', 'h');
await pause(750);
const refused = snapshot();
run('screen', 'capture', '-o', new URL(name + '-refused.png', import.meta.url).pathname);
const afterRefusal = JSON.parse(read('/tmp/k41-tabs.json'));
const afterRefusalMarker = marker + '_REFUSED';
run('input', 'type', afterRefusalMarker);
run('input', 'key', 'down');
await pause(100);
const terminalAfterRefusal = read('/tmp/k141-terminal-events.jsonl').toString();
const text = value => value.trim().split('\n').map(JSON.parse).map(row => row.text).join('');
assert.equal(text(terminalAfterRefusal), text(terminal) + afterRefusalMarker + '\x1b[B', 'refusal notice preserves terminal focus');
if (mode === 'depart') run('input', 'key', 'tab', '--modifiers', 'cmd');
if (mode === 'window') run('input', 'key', 'n', '--modifiers', 'cmd,shift');
let final;
for (let attempt = 0; attempt < 80; attempt++) {
  const value = snapshot();
  assert.equal(value.error, null);
  const events = value.events.filter(event => event.seq > start.lastSequence);
  if (value.ready || (events.some(event => event.name === 'binding-worker-return') && !value.bindingRunning)) {
    final = value;
    break;
  }
  await pause(50);
}
await pause(250);
final = snapshot();
const terminalBeforeFinalMarker = read('/tmp/k141-terminal-events.jsonl').toString();
assert.equal(terminalBeforeFinalMarker, terminalAfterRefusal, 'no delayed keys after early refusal');
if (mode === 'ready') {
  run('input', 'type', marker + '_READY');
  run('input', 'key', 'down');
  await pause(100);
}
const terminalAfter = read('/tmp/k141-terminal-events.jsonl').toString();
const tabsAfter = JSON.parse(read('/tmp/k41-tabs.json'));
const savedAfter = parts(admission.boundPeer);
run('screen', 'capture', '-o', new URL(name + '-final.png', import.meta.url).pathname);
const events = final.events.filter(event => event.seq > start.lastSequence);
writeFileSync(new URL(name + '.json', import.meta.url), JSON.stringify({name, mode, started,
  ended: new Date().toISOString(), inputs, marker, terminal, terminalAfterRefusal, terminalBeforeFinalMarker, terminalAfter, saved,
  tabsBefore, afterRefusal, tabsAfter, savedAfter, start, admission, refused, final, events}, null, 2) + '\n');
assert.deepEqual(inventory(), inputs);
assert(events.some(event => event.name === 'refused-unavailable'));
assert(!events.some(event => event.name === 'admitted'), 'the refused row never becomes a selection');
assert.equal(final.retained, 0);
assert.equal(text(terminalAfter), text(terminalAfterRefusal) + (mode === 'ready' ? marker + '_READY\x1b[B' : ''), 'readiness notice preserves terminal focus');
assert.deepEqual(afterRefusal.groups, tabsBefore.groups, 'refusal must not select an editor');
assert.deepEqual(savedAfter.result.editors, saved.result.editors, 'readiness must not select an editor in the saved peer');
if (mode === 'ready') {
  assert.equal(final.ready, true, 'same-peer early refusal must preserve bounded acquisition');
  assert(events.some(event => event.name === 'feedback-shown' && event.state === 'preparing'));
  assert(events.some(event => event.name === 'feedback-shown' && event.state === 'ready'));
} else {
  assert.equal(final.ready, false);
  assert.equal(final.bindingRunning, false);
  assert(events.some(event => event.name === (mode === 'window' ? 'window-event' : 'app-departure')));
  assert(events.some(event => event.name === 'binding-worker-return'));
  assert(!events.some(event => event.name === 'binding-ready'));
  assert.equal(final.feedback, null, 'feedback must retire with the source');
}
console.log(name + ': early row remains refused; ' + mode + ' outcome verified');
