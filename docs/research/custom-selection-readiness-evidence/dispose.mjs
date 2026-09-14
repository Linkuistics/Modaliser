import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { control, snapshot, pause } from './control.mjs';
const name = process.argv[2];
assert(/^[a-z0-9-]+$/.test(name ?? ''));
const before = snapshot();
await control('dispose');
let after;
for (let n = 0; n < 100; n++) {
  after = snapshot();
  if (!after.bindingRunning && after.retained === 0 && !after.originWanted && after.feedback === null) break;
  await pause(50);
}
assert(after.disposed && !after.ready && !after.bindingRunning && after.retained === 0 && !after.originWanted && after.feedback === null);
if (before.originWanted) assert(after.events.some(e => e.seq > before.lastSequence && e.name === 'watch-stopped'));
writeFileSync(new URL(name + '.json', import.meta.url), JSON.stringify({before, after}, null, 2) + '\n');
await control('snapshot'); // Leave no disposal command for a subsequent test process.
console.log(name + ': disposed, no retained work or origin lease');
