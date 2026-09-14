import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync, rmSync } from 'node:fs';
import { run } from './drive.mjs';
export const quote = value => "'" + value.replaceAll("'", "'\\''") + "'";
export const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
export function read(path) {
  const local = `/tmp/k141-read-${randomUUID()}`;
  try {
    run('file', 'download', path, local);
    return readFileSync(local);
  } finally { rmSync(local, { force: true }); }
}
export function peer() {
  const value = read('/Users/admin/.config/modaliser/vscode/focused').toString().trim();
  assert(value.startsWith('/Users/admin/.config/modaliser/vscode/vs-') && value.endsWith('.sock'));
  return value;
}
export function parts(savedPeer = peer()) {
  return request({ id: 1, method: 'parts', params: {} }, savedPeer);
}
export function request(value, savedPeer = peer()) {
  const message = JSON.stringify(value);
  const destination = '/tmp/k154-response-' + randomUUID() + '.json';
  run('file', 'exec', `ELECTRON_RUN_AS_NODE=1 "/Applications/Visual Studio Code.app/Contents/MacOS/Code" /tmp/k148-request.mjs ${quote(savedPeer)} ${quote(Buffer.from(message).toString('base64'))} ${quote(destination)}`, '--detach', '--timeout', '2');
  for (let attempt = 0; attempt < 40; attempt++) {
    try { return { ...JSON.parse(read(destination)), publication: destination }; }
    catch (error) { if (!String(error).includes('no such file')) throw error; }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100);
  }
  assert.fail('complete peer response was not atomically published');
}
export function carrierControl(action, savedPeer = peer()) {
  return request({ op: 'k141-control', action }, savedPeer);
}
if (process.argv[2] === 'parts') console.log(JSON.stringify(parts()));
