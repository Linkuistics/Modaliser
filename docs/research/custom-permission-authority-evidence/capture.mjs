// Passive guest evidence. Publication proves the sample, not launcher exit.
import { writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { run } from './drive.mjs';
import { read, pause, parts, carrierControl } from './guest.mjs';
import { snapshot } from './control.mjs';
export async function capture(sample, arm = 'candidate', workspace = 'k141-one', savedPeer) {
  if (!/^[a-z0-9-]+$/.test(sample)) throw new Error('safe unique sample name required');
  const captureStarted = new Date().toISOString();
  const publication = sample + '-' + randomUUID();
  run('file', 'exec', `ELECTRON_RUN_AS_NODE=1 "/Applications/Visual Studio Code.app/Contents/MacOS/Code" /tmp/k141-runtime.mjs ${publication} listen`, '--detach', '--timeout', '2');
  let runtime;
  for (let n = 0; n < 30; n++) {
    await pause(300);
    try { runtime = JSON.parse(read(`/tmp/k141-runtime-${publication}.json`)); break; }
    catch (error) { if (!String(error).includes('no such file')) throw error; }
  }
  if (!runtime) throw new Error('runtime sample not published');
  if (runtime.sample !== publication) throw new Error('runtime publication identity mismatch');
  const value = { sample, publication, captureStarted, arm, runtime, terminal: read('/tmp/k141-terminal-events.jsonl').toString(),
    tabs: JSON.parse(read('/tmp/k149-tabs-' + workspace + '.json')), nativeCommands: read('/tmp/k41-native.jsonl').toString(),
    parts: parts(savedPeer), host: snapshot(), peer: arm === 'candidate' ? carrierControl('snapshot', savedPeer) : null };
  value.capturedAt = new Date().toISOString();
  writeFileSync(new URL(`${sample}-state.json`, import.meta.url), JSON.stringify(value, null, 2) + '\n');
  run('screen', 'capture', '-o', new URL(`${sample}.png`, import.meta.url).pathname);
  return value;
}
export const imageDocument = state => state.runtime.results.flatMap(x => x.entries.map(e => e.result.result?.value))
  .filter(x => x?.image?.width === 400 && x.image.height === 2400);
