import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { run } from './drive.mjs';
import { snapshot } from './control.mjs';
const before = snapshot();
assert(before.disposed && !before.bindingRunning && before.retained === 0 && !before.originWanted);
assert.equal(readFileSync(new URL('final-before-identity.txt', import.meta.url), 'utf8'),
  readFileSync(new URL('final-after-identity.txt', import.meta.url), 'utf8'));
run('file', 'download', '/Applications/Modaliser.app/Contents/MacOS/Modaliser', '/tmp/k147-webview-signed');
run('file', 'exec', 'killall Modaliser', '--timeout', '5');
run('file', 'upload', '/tmp/modaliser-k147-final/Modaliser', '/Applications/Modaliser.app/Contents/MacOS/Modaliser');
run('file', 'exec', `set -eu
chmod +x /Applications/Modaliser.app/Contents/MacOS/Modaliser
codesign --force --deep --sign - /Applications/Modaliser.app
open /Applications/Modaliser.app`, '--timeout', '10');
