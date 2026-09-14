import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { run } from './drive.mjs';
import { snapshot, pause } from './control.mjs';

const before = snapshot();
assert(!before.bindingRunning && before.retained === 0, 'old subject must have returned');
assert.equal(readFileSync(new URL('baseline-before-identity.txt', import.meta.url), 'utf8'),
  readFileSync(new URL('baseline-after-identity.txt', import.meta.url), 'utf8'));
writeFileSync(new URL('baseline-drained.json', import.meta.url), JSON.stringify(before, null, 2) + '\n');
run('file', 'download', '/Applications/Modaliser.app/Contents/MacOS/Modaliser', '/tmp/k147-baseline-Modaliser');
run('file', 'exec', 'killall Modaliser', '--timeout', '5');
run('file', 'upload', '/tmp/modaliser-k147-final/Modaliser', '/Applications/Modaliser.app/Contents/MacOS/Modaliser');
run('file', 'exec', `set -eu
chmod +x /Applications/Modaliser.app/Contents/MacOS/Modaliser
codesign --force --deep --sign - /Applications/Modaliser.app
open /Applications/Modaliser.app`, '--timeout', '10');
await pause(1000);
run('screen', 'capture', '-o', new URL('candidate-launch.png', import.meta.url).pathname);
