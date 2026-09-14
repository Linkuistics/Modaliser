import { randomUUID } from 'node:crypto';
import { run } from './drive.mjs';
import { read, peer, quote } from './guest.mjs';
import { until } from './ui.mjs';
import { snapshot } from './control.mjs';
export async function trigger(stage) {
  const id = randomUUID();
  const path = `/tmp/k148-trigger-${id}`;
  run('file', 'exec', `ELECTRON_RUN_AS_NODE=1 "/Applications/Visual Studio Code.app/Contents/MacOS/Code" /tmp/k148-dispose-trigger.mjs ${quote(stage)} ${quote(peer())} ${quote(id)}`, '--detach', '--timeout', '2');
  await until(() => { try { return read(path + '-ready').toString() === 'ready'; } catch { return false; } }, 'guest trigger ready');
  return async () => {
    await until(() => snapshot().events.some(e => e.name === 'command-return' && e.id === id), 'triggered disposal returned');
    return JSON.parse(read(path + '.json'));
  };
}
