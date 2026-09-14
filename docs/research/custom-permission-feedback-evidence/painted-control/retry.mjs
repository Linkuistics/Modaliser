// Supplemental cohort: observe the actual painted rows before selecting.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { run } from '../drive.mjs';
import { pause, snapshot } from '../control.mjs';
import { capture } from '../capture.mjs';
import { denial, verifyDenial } from '../denial.mjs';
import { restore } from '../cohort.mjs';
import { press, verify } from '../layout-trial.mjs';
const root = new URL('../', import.meta.url);
const json = name => JSON.parse(readFileSync(new URL(name + '.json', root)));
const save = (name, value) => writeFileSync(new URL(name + '.json', root), JSON.stringify(value, null, 2) + '\n');
const hash = path => createHash('sha256').update(readFileSync(new URL(path, root))).digest('hex');
function inputs() {
  const expected = json('measurement-before').inputs;
  for (const [path, value] of Object.entries(expected)) assert.equal(hash(path), value, path);
  return { ...expected, 'painted-control/retry.mjs': hash('painted-control/retry.mjs') };
}
function painted(ocr) {
  const rows = ocr.detections.filter(text => text.x > 790 && text.x < 1110 && text.y > 300 && text.y < 390);
  return rows.some(text => text.text.includes('focus.svg')) && rows.some(text => text.text.includes('alpha.txt'));
}
if (process.argv[2] === 'run') {
  const beforeInputs = inputs();
  save('painted-measurement-before', { time: new Date().toISOString(), inputs: beforeInputs });
  const pid = snapshot().events.find(event => event.name === 'boot').pid;
  await denial('painted-denial');
  await restore('painted-restored-idle');
  const result = { name: 'painted-explicit-retry', key: 'h', targetColumn: 1, targetRef: 1,
    workspace: 'k141-one', started: new Date().toISOString(), marker: 'PAINTED_EXPLICIT_RETRY' };
  await press('f8'); run('input', 'type', result.marker); await press('down');
  const start = await capture(result.name + '-start');
  assert.equal(start.host.events.find(event => event.name === 'boot').pid, pid);
  await press('f6');
  let ocr;
  for (let n = 0; n < 20; n++) {
    ocr = run('screen', 'find-text', '--all');
    if (painted(ocr)) break;
    await pause(500);
  }
  save(result.name + '-overlay-ocr', ocr);
  assert(painted(ocr), 'both saved editor rows must actually be visible in the overlay');
  run('screen', 'capture', '-o', new URL(result.name + '-overlay.png', root).pathname);
  await press('h');
  const before = await capture(result.name + '-before');
  await press('space');
  const after = await capture(result.name + '-after');
  result.ended = new Date().toISOString();
  result.proof = verify(result, start, before, after);
  save(result.name, result);
  const afterInputs = inputs();
  assert.deepEqual(afterInputs, beforeInputs);
  save('painted-measurement-after', { time: new Date().toISOString(), inputs: afterInputs });
}
const result = json('painted-explicit-retry');
const denialResult = json('painted-denial-check');
verifyDenial(json('painted-denial-start-state'), json('painted-denial-refused-state'), denialResult.started, denialResult.marker);
assert(painted(json('painted-explicit-retry-overlay-ocr')));
const proof = verify(result, json(result.name + '-start-state'), json(result.name + '-before-state'), json(result.name + '-after-state'));
const pid = json('final-denial-start-state').host.events.find(event => event.name === 'boot').pid;
for (const name of ['painted-denial-start-state', 'painted-restored-idle-state', result.name + '-after-state']) {
  assert.equal(json(name).host.events.find(event => event.name === 'boot').pid, pid, 'same candidate process as the original cohort');
}
const restored = json('painted-restored-idle-state').host;
const refused = restored.events.findLast(event => event.name === 'refused-unavailable');
assert(!restored.events.some(event => event.seq > refused.seq && ['admitted', 'binding-ready', 'native-enter'].includes(event.name)));
assert.deepEqual(json('painted-measurement-before').inputs, json('painted-measurement-after').inputs);
assert.deepEqual(inputs(), json('painted-measurement-before').inputs);
console.log(JSON.stringify({ passed: true, paintedRows: true, samePID: pid, proof, inputs: Object.keys(inputs()).length }));
