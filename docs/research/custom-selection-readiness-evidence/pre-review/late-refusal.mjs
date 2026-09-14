// Keep the real overlay open across actual source-worker return.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { run } from './drive.mjs';
import { snapshot, control, pause } from './control.mjs';
import { read } from './guest.mjs';
const name = process.argv[2];
assert(/^[a-z0-9-]+$/.test(name ?? ''));
const started = new Date().toISOString();
run('input', 'key', 'f8');
run('input', 'type', name.toUpperCase().replaceAll('-', '_'));
run('input', 'key', 'down');
await pause(200);
const terminal = read('/tmp/k141-terminal-events.jsonl').toString();
const start = snapshot();
assert(!start.ready && !start.bindingRunning && !start.disposed && start.retained === 0);
run('input', 'key', 'f6');
let acquiring;
for (let n = 0; n < 20; n++) {
  acquiring = snapshot();
  if (acquiring.bindingRunning) break;
  await pause(30);
}
assert(acquiring.bindingRunning && !acquiring.ready);
const cancelled = await control('revoke');
let drained;
for (let n = 0; n < 50; n++) {
  drained = snapshot();
  if (!drained.bindingRunning && drained.events.some(e => e.seq > start.lastSequence && e.name === 'binding-worker-return')) break;
  await pause(50);
}
assert(!drained.bindingRunning && !drained.ready && drained.retained === 0);
run('input', 'key', 'h');
await pause(750);
const refused = snapshot();
const terminalAfterRefusal = read('/tmp/k141-terminal-events.jsonl').toString();
run('screen', 'capture', '-o', new URL(name + '-refused.png', import.meta.url).pathname);
run('input', 'key', 'tab', '--modifiers', 'cmd');
await pause(800);
const final = snapshot();
run('screen', 'capture', '-o', new URL(name + '-departed.png', import.meta.url).pathname);
const events = final.events.filter(e => e.seq > start.lastSequence);
writeFileSync(new URL(name + '.json', import.meta.url), JSON.stringify({name, started,
  ended: new Date().toISOString(), terminal, terminalAfterRefusal, start, acquiring, cancelled,
  drained, refused, final, events}, null, 2) + '\n');
assert.equal(terminalAfterRefusal, terminal);
assert(events.some(e => e.name === 'binding-worker-return'));
assert(!events.some(e => e.name === 'admitted'));
assert.equal(refused.feedback, 'unavailable');
assert.equal(final.feedback, null, 'refusal must retire on actual app departure after source return');
assert(events.some(e => e.name === 'app-departure'));
assert(events.some(e => e.name === 'watch-stopped'));
console.log(name + ': late refusal retired after actual source return and departure');
