// Separate restoration evidence; never relabel it as part of the entry dwell.
import assert from 'node:assert/strict';
import { existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { writeSnapshot } from '../custom-permission-entry-recorder/snapshot.mjs';
const arm = process.argv[2];
assert(['rejected', 'repaired'].includes(arm));
const root = new URL(arm + '/', import.meta.url);
const { control, pause, snapshot } = await import(new URL('control.mjs', root));
const { stimulus } = await import(new URL('cohort.mjs', root));
const path = new URL('cleanup.json', root);
assert(!existsSync(path));
const result = { arm, started: new Date().toISOString(), transitions: [], snapshots: [] };
const save = () => writeFileSync(path, JSON.stringify(result, null, 2) + '\n');
const take = async name => {
  await control('permission-sample');
  const host = await control('keyboard-sample');
  result.snapshots.push({ name, ...writeSnapshot(fileURLToPath(root), 'cleanup-' + name,
    { name, host, capturedAt: new Date().toISOString() }) });
  save(); return host;
};
save();
try {
  await take('before');
  const initial = stimulus('inspect', 'accessibility', value => { result.transitions.push(value); save(); });
  result.initial = initial; save();
  if (initial.after === 0) {
    result.restored = stimulus('on', 'accessibility', value => { result.transitions.push(value); save(); });
    save();
  } else assert.equal(initial.after, 1);
  await pause(500);
  await take('restored');
  await control('release', { stage: 'source-publication' });
  await control('release', { stage: 'source-read' });
  await control('depart-app');
  await control('release', { stage: 'source-return' });
  const start = Date.now();
  let host;
  do {
    host = snapshot();
    if (!host.bindingRunning && !host.watching && !host.axWatching) break;
    await pause(200);
  } while (Date.now() - start < 15000);
  result.drained = !host.bindingRunning && !host.watching && !host.axWatching;
  await take('drained');
  assert(result.drained, 'owned source must drain before guest stop');
  result.final = stimulus('inspect', 'accessibility', value => { result.transitions.push(value); save(); });
  assert.equal(result.final.after, 1);
  result.ended = new Date().toISOString(); save();
  console.log(arm + ': grant restored and source drained');
} catch (error) { result.failure = String(error); save(); throw error; }
