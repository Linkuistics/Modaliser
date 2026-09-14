import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { run } from './drive.mjs';
import { snapshot, control, pause } from './control.mjs';
import { until } from './ui.mjs';
const variant = process.argv[2];
assert(/^[a-z-]+$/.test(variant));
const old = snapshot();
assert.equal(old.retained, 0, 'no pending work may be killed');
if (!old.disposed) await control('dispose');
await until(() => !snapshot().bindingRunning, 'source worker returned');
const archive = '/tmp/modaliser-k154-' + variant + '.tgz';
const packed = spawnSync('tar', ['-czf', archive, '-C', '/tmp/modaliser-k154-companion-' + variant, 'package.json', 'README.md', 'out/src']);
assert.equal(packed.status, 0);
run('file', 'upload', archive, '/tmp/k154-companion.tgz');
run('file', 'upload', new URL('fixture/matrix-trigger.mjs', import.meta.url).pathname, '/tmp/k154-matrix-trigger.mjs');
run('file', 'exec', `set -eu
pkill -x Code || true
tar -xzf /tmp/k154-companion.tgz -C /tmp/k141-extensions/antony.modaliser-companion-dev
tar -xzf /tmp/k154-companion.tgz -C /Applications/Modaliser.app/Contents/Resources/ModaliserCompanion
codesign --force --deep --sign - /Applications/Modaliser.app
open -n "/Applications/Visual Studio Code.app" --args --user-data-dir /tmp/k141-profile --extensions-dir /tmp/k141-extensions --disable-workspace-trust --skip-welcome --remote-debugging-port=9222 /tmp/k141-one`, '--detach', '--timeout', '5');
await pause(1500);
console.log('Deployed companion ' + variant + '; acquire a fresh source before trials.');
