import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { run } from './drive.mjs';
import { control, pause, probe, snapshot } from './control.mjs';

const here = 'docs/research/custom-source-binding-evidence';
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
function inputs() {
  const paths = Object.keys(JSON.parse(readFileSync(`${here}/final-build.json`)).before);
  paths.push(...readdirSync(here).filter(p => /\.(mjs|swift|ts|scm)$/.test(p)).map(p => `${here}/${p}`));
  paths.push(`${here}/final-build.json`, `${here}/assembly.json`, `${here}/companion-build.json`);
  return Object.fromEntries([...new Set(paths)].sort().map(path => [path, hash(path)]));
}
const localInputs = inputs();
const before = snapshot();
let passed = false;
let failure = null;
let native, entered, after;
try {
  assert(before.ready && before.retained === 0);
  native = probe();
  assert.equal(native.bundle, 'com.microsoft.VSCode');
  await control('native');
  run('input', 'key', 'F6');
  await pause(500);
  run('screenshot', '-o', `${here}/overlay.png`);
  run('input', 'key', 'h');
  for (let n = 0; n < 60; n++) {
    entered = snapshot();
    if (entered.events.some(e => e.seq > before.lastSequence && e.name === 'native-enter')) break;
    await pause(100);
  }
  assert(entered.ready && entered.retained === 1);
  const row = entered.events.find(e => e.seq > before.lastSequence && e.name === 'admitted');
  assert(row && row.peer === before.boundPeer);
  assert(entered.events.some(e => e.seq > row.seq && e.name === 'native-enter' && e.token === row.token));
  await control('release');
  for (let n = 0; n < 60; n++) {
    after = snapshot();
    if (after.retained === 0) break;
    await pause(100);
  }
  assert.equal(after.retained, 0);
  assert(after.ready);
  assert.equal(after.error, null);
  assert.equal(after.dropped, 0);
  passed = true;
} catch (error) { failure = String(error.stack ?? error); }
after = snapshot();
assert.deepEqual(inputs(), localInputs, 'overlay inputs changed');
writeFileSync(`${here}/overlay.json`, JSON.stringify({ passed, failure, native, before, entered, after,
  localInputs, inputsUnchanged: true, screenshotSHA256: hash(`${here}/overlay.png`) }, null, 2) + '\n');
console.log(JSON.stringify({ passed, failure, events: after.events.filter(e => e.seq > before.lastSequence) }));
if (!passed) process.exitCode = 1;
