// A fresh Code process is the cold-source control; no native Code probe runs.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { run } from './drive.mjs';
import { snapshot, pause } from './control.mjs';

const name = process.argv[2];
assert(/^[a-z0-9-]+$/.test(name ?? ''));
const started = new Date().toISOString();
const before = snapshot();
run('file', 'exec', 'osascript -e \'tell application "Visual Studio Code" to quit\'', '--timeout', '5');
await pause(1500);
run('file', 'exec', 'open -n "/Applications/Visual Studio Code.app" --args --user-data-dir /tmp/k141-profile --extensions-dir /tmp/k141-extensions --disable-workspace-trust --skip-welcome --remote-debugging-port=9222 /tmp/k141-one', '--timeout', '5');
await pause(3000);
for (const path of ['/tmp/k141-one/focus.svg', '/tmp/k141-one/alpha.txt']) {
  run('input', 'key', 'p', '--modifiers', 'cmd'); await pause(500);
  run('input', 'type', path); await pause(500);
  run('input', 'key', 'return'); await pause(1000);
}
const after = snapshot();
assert(!after.ready && !after.bindingRunning && after.retained === 0);
run('screen', 'capture', '-o', new URL(name + '-start.png', import.meta.url).pathname);
writeFileSync(new URL(name + '-restart.json', import.meta.url), JSON.stringify({started,
  ended: new Date().toISOString(), before, after}, null, 2) + '\n');
