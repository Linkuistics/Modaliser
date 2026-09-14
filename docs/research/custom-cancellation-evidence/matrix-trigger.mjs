import { randomUUID } from 'node:crypto';
import { run } from './drive.mjs';
import { peer, quote, read } from './guest.mjs';
import { until } from './ui.mjs';

export async function trigger(stage, actions, savedPeer = peer(), extra = {}) {
  const spec = { id: randomUUID(), stage, actions, peer: savedPeer, ...extra };
  const path = `/tmp/k154-trigger-${spec.id}`;
  const encoded = Buffer.from(JSON.stringify(spec)).toString('base64');
  run('file', 'exec', `ELECTRON_RUN_AS_NODE=1 "/Applications/Visual Studio Code.app/Contents/MacOS/Code" /tmp/k154-matrix-trigger.mjs ${quote(encoded)}`, '--detach', '--timeout', '2');
  await until(() => { try { return read(path + '-ready').toString() === 'ready'; } catch { return false; } }, 'guest trigger ready');
  return async () => {
    let result;
    await until(() => { try { result = JSON.parse(read(path + '.json')); return true; } catch { return false; } }, 'trigger completed actual actions');
    return result;
  };
}
