import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { run } from './drive.mjs';

export const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
export function snapshot() {
  const path = `/tmp/k141-read-${randomUUID()}.json`;
  run('file', 'download', '/tmp/k141-events.json', path);
  const value = JSON.parse(readFileSync(path));
  rmSync(path);
  return value;
}
export function probe() {
  let response;
  try { response = run('file', 'exec', '/tmp/k141-probe', '--timeout', '10'); }
  catch (error) {
    if (!error.response?.timed_out) throw error;
    response = error.response;
  }
  // The complete JSON is emitted after every synchronous native read returns.
  // It proves those reads, not the launcher's process-exit observation.
  const result = JSON.parse(response.stdout);
  result.launcherTimedOut = response.timed_out;
  assert(result.trusted && result.windowRead === 0 && result.titleRead === 0, 'independent native read must succeed');
  return result;
}
export async function control(op, extra = {}) {
  const id = randomUUID();
  const path = `/tmp/k141-command-${id}.json`;
  writeFileSync(path, JSON.stringify({ id, op, ...extra }));
  run('file', 'upload', path, '/tmp/k141-command-next.json');
  try { run('file', 'exec', 'mv /tmp/k141-command-next.json /tmp/k141-command.json', '--detach', '--timeout', '10'); }
  catch (error) { if (!error.response?.timed_out) throw error; }
  // Publication is established by the matching in-app command-return record.
  // A launcher timeout on the atomic rename supplies no completion evidence.
  for (let attempt = 0; attempt < 30; attempt++) {
    const value = snapshot();
    assert.equal(value.error, null, 'instrument must remain usable');
    if (value.events.some(event => event.name === 'command-return' && event.id === id)) return value;
    await pause(100);
  }
  assert.fail(`command did not return: ${op}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [op, token] = process.argv.slice(2);
  const value = op === 'probe' ? probe() : op === 'read' ? snapshot() : await control(op, token ? { token: Number(token) } : {});
  if (process.env.K141_SAVE) writeFileSync(process.env.K141_SAVE, JSON.stringify(value, null, 2) + '\n');
  console.log(JSON.stringify(value));
}
