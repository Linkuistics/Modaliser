// Observe automatic acquisition from one real overlay listing, without AX probes.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { run } from './drive.mjs';
import { snapshot, pause } from './control.mjs';

const [name, expected = 'ready'] = process.argv.slice(2);
assert(/^[a-z0-9-]+$/.test(name ?? ''));
assert(['ready', 'refused'].includes(expected));
const inventory = () => Object.fromEntries(readdirSync(new URL('.', import.meta.url))
  .filter(name => /\.(mjs|swift|scm)$/.test(name)).sort().map(name => [name,
    createHash('sha256').update(readFileSync(new URL(name, import.meta.url))).digest('hex')]));
const inputs = inventory();
const started = new Date().toISOString();
const start = snapshot();
assert(!start.ready && !start.bindingRunning && !start.disposed && start.retained === 0,
  'a first acquisition requires an idle, unready source');
run('input', 'key-down', 'f6');
await pause(150);
run('input', 'key-up', 'f6');
let final;
for (let attempt = 0; attempt < 80; attempt++) {
  const value = snapshot();
  assert.equal(value.error, null);
  const events = value.events.filter(event => event.seq > start.lastSequence);
  const ready = events.some(event => event.name === 'binding-ready');
  const refused = events.some(event => event.name === 'bind-refused' || event.name === 'watch-refused');
  if (ready || refused && !value.bindingRunning) { final = value; break; }
  await pause(100);
}
run('screen', 'capture', '-o', new URL(name + '-overlay.png', import.meta.url).pathname);
const ended = new Date().toISOString();
assert.deepEqual(inventory(), inputs, 'instrument changed during observation');
const events = final?.events.filter(event => event.seq > start.lastSequence) ?? [];
const result = { name, expected, started, ended, inputs, start, final, events };
writeFileSync(new URL(name + '.json', import.meta.url), JSON.stringify(result, null, 2) + '\n');
assert(final, 'no completion observation; a launcher deadline does not settle native work');
assert(events.some(event => event.name === 'prepare-request'), 'actual listing must request preparation');
assert(events.some(event => event.name === 'automatic-bind'), 'listing must start automatic source binding');
assert.equal(events.filter(event => event.name === 'automatic-bind').length, 1);
assert.equal(final.ready, expected === 'ready', 'first listing readiness outcome');
if (expected === 'refused') assert(events.some(event => event.name === 'binding-worker-return'));
console.log(JSON.stringify({ name, ready: final.ready, events }, null, 2));
