import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { run } from './drive.mjs';
import { control, snapshot, pause } from './control.mjs';
import { until } from './ui.mjs';

const [arm, stage] = process.argv.slice(2);
assert(['inherited', 'candidate'].includes(arm));
assert(['source-reply', 'source-read'].includes(stage));
const result = { arm, stage, samples: {} };
const sample = label => result.samples[label] = snapshot();
const count = (value, name) => value.lifetime.counters[name] ?? 0;
try {
  assert(snapshot().ready, 'explicit source acquisition is required');
  await control('revoke');
  await until(() => !snapshot().bindingRunning, 'previous source worker return');
  await control('hold', { stage, skip: stage === 'source-read' ? 1 : 0 });
  await control('hold', { stage: 'source-return' });
  const start = sample('start');
  run('input', 'key', 'escape');
  await pause(150);
  run('input', 'key', 'f6');
  await until(() => snapshot().lifetime.held.includes(stage), 'held source boundary');
  const held = sample('held');
  await control('revoke');
  const cancelled = sample('cancelled');
  assert(cancelled.bindingRunning && cancelled.watching && !cancelled.ready);
  // A real listing may request a replacement, but cannot install it yet.
  run('input', 'key', 'escape');
  run('input', 'key', 'f6');
  await pause(300);
  assert.equal(snapshot().generation, held.generation);
  await control('release', { stage });
  await until(() => snapshot().lifetime.held.includes('source-return'), 'independently held worker return');
  const returning = sample('return-held');
  assert(returning.bindingRunning && returning.watching && !returning.ready);
  assert.equal(returning.generation, held.generation);
  assert(!returning.lifetime.events.some(e => e.sequence > held.lifetime.sequence && e.name === 'object-released' && e.stage === 'source-observation'));
  const metric = stage === 'source-reply' ? 'source-enable' : 'source-read';
  result.afterCancellation = count(returning, metric) - count(cancelled, metric);
  if (arm === 'inherited') assert(result.afterCancellation > 0, 'the inherited subject must demonstrate the ordering failure');
  else assert.equal(result.afterCancellation, 0, 'no new native work after cancellation is observed');
  await control('release', { stage: 'source-return' });
  await until(() => snapshot().ready && snapshot().generation > held.generation, 'fresh requested source');
  const replaced = sample('replaced');
  assert(replaced.lifetime.events.some(e => e.sequence > held.lifetime.sequence && e.name === 'object-released' && e.stage === 'source-observation'));
  await control('stale-event');
  const stale = sample('stale-callback');
  assert(stale.ready && stale.watching);
  assert.equal(stale.generation, replaced.generation);
  assert(stale.events.some(e => e.seq > replaced.lastSequence && e.name === 'stale-window-event'));
  assert.equal(stale.events.filter(e => e.seq > start.lastSequence && e.name === 'admitted').length, 0);
  run('input', 'key', 'escape');
  console.log(JSON.stringify({ arm, stage, afterCancellation: result.afterCancellation }));
} finally {
  writeFileSync(new URL(`${arm}-${stage}.json`, import.meta.url), JSON.stringify(result, null, 2) + '\n');
}
