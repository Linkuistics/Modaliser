// Explicit fixture setup through a guest command and a real key, outside selection.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { writeFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { run } from './drive.mjs';
import { pause, read } from './guest.mjs';
export function startLayout(action, column, delay = 0) {
  const request = { id: randomUUID(), action, delay, ...(column ? { column: Number(column) } : {}) };
  const path = '/tmp/k149-layout-' + request.id + '.json';
  writeFileSync(path, JSON.stringify(request));
  try { run('file', 'upload', path, '/tmp/k149-layout-request.json'); }
  finally { rmSync(path); }
  run('input', 'key', 'f7');
  return request;
}
export async function waitLayout(request) {
  for (let n = 0; n < 30; n++) {
    await pause(250);
    try {
      const value = JSON.parse(read('/tmp/k149-layout-result.json'));
      if (value.request.id === request.id) return value;
    } catch (error) { if (!String(error).includes('no such file')) throw error; }
  }
  assert.fail('fixture action did not publish its matching completion: ' + request.action);
}
export async function layout(action, column, delay = 0) {
  return waitLayout(startLayout(action, column, delay));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const value = await layout(...process.argv.slice(2));
  console.log(JSON.stringify(value));
}
