import { fileURLToPath } from 'node:url';
import { run } from './drive.mjs';
import { pause } from './guest.mjs';

export async function click(x, y) {
  run('input', 'mouse-down', String(x), String(y));
  await pause(150);
  run('input', 'mouse-up', String(x), String(y));
  await pause(700);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await click(...process.argv.slice(2));
