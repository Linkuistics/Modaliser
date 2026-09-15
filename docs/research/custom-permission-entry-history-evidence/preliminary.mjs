// Exactly one identified initial-candidate input cohort per owned arm.
import assert from 'node:assert/strict';
import { existsSync, writeFileSync } from 'node:fs';
const arm = process.argv[2];
assert(['procedure', 'history'].includes(arm));
const root = new URL(arm + '/', import.meta.url);
const { control, pause, snapshot } = await import(new URL('control.mjs', root));
const { peer } = await import(new URL('guest.mjs', root));
const { cohort } = await import(new URL('cohort.mjs', root));
const output = new URL('preliminary-receipt.json', root);
assert(!existsSync(output), 'the one preliminary cohort cannot be repeated');
const result = { arm, started: new Date().toISOString() };
const save = () => writeFileSync(output, JSON.stringify(result, null, 2) + '\n');
save();
try {
  await control('prepare', { peer: peer() });
  const start = Date.now();
  while (!snapshot().ready && Date.now() - start < 15000) await pause(200);
  assert(snapshot().ready, 'ready source before preliminary input');
  await cohort('preliminary');
  result.ended = new Date().toISOString();
} catch (error) {
  result.failure = { message: String(error), stack: error.stack };
  throw error;
} finally { save(); }
