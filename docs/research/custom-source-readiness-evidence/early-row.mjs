// Separate row admission during acquisition from eventual listing readiness.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { run } from './drive.mjs';
import { snapshot, pause } from './control.mjs';

const name = process.argv[2];
assert(/^[a-z0-9-]+$/.test(name ?? ''));
const inventory = () => Object.fromEntries(readdirSync(new URL('.', import.meta.url))
  .filter(name => /\.(mjs|swift|scm)$/.test(name)).sort().map(name => [name,
    createHash('sha256').update(readFileSync(new URL(name, import.meta.url))).digest('hex')]));
const inputs = inventory();
const started = new Date().toISOString();
const start = snapshot();
assert(!start.ready && !start.bindingRunning && !start.disposed && start.retained === 0);
run('input', 'key-down', 'f6');
await pause(150);
run('input', 'key-up', 'f6');
let admission;
for (let attempt = 0; attempt < 15; attempt++) {
  admission = snapshot();
  if (admission.bindingRunning) break;
  await pause(50);
}
assert(admission.bindingRunning && !admission.ready, 'select only while actual acquisition is pending');
run('input', 'key-down', 'h');
await pause(150);
run('input', 'key-up', 'h');
let final;
for (let attempt = 0; attempt < 80; attempt++) {
  const value = snapshot();
  assert.equal(value.error, null);
  const events = value.events.filter(event => event.seq > start.lastSequence);
  if (events.some(event => event.name === 'binding-worker-return') && !value.bindingRunning) {
    final = value;
    break;
  }
  await pause(100);
}
run('screen', 'capture', '-o', new URL(name + '-after.png', import.meta.url).pathname);
const events = final?.events.filter(event => event.seq > start.lastSequence) ?? [];
writeFileSync(new URL(name + '.json', import.meta.url), JSON.stringify({name, started,
  ended: new Date().toISOString(), inputs, start, admission, final, events}, null, 2) + '\n');
assert.deepEqual(inventory(), inputs);
assert(final, 'actual native worker return required');
assert(events.some(event => event.name === 'refused-unavailable'));
assert(!events.some(event => ['admitted', 'binding-ready'].includes(event.name)));
assert.equal(final.retained, 0);
assert.equal(final.ready, false);
console.log(name + ': early row refused, acquisition actually returned');
