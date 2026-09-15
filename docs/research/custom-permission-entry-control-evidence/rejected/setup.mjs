import { run } from './drive.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
const build = JSON.parse(readFileSync(new URL('candidate-build.json', import.meta.url)));
const variant = process.argv[2] ?? 'candidate';
assert.equal(variant, 'candidate');
const sha256 = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const archives = JSON.parse(readFileSync(new URL('setup-archives.json', import.meta.url))).archives;
for (const [path, identity] of Object.entries(archives)) assert.equal(sha256(path), identity.sha256, path);
assert.equal(sha256(build.binary), JSON.parse(readFileSync(new URL('candidate-build.json', import.meta.url))).binarySHA256);
const helper = JSON.parse(readFileSync(new URL('helper-build.json', import.meta.url)));
assert.equal(sha256(helper.binary), helper.binarySHA256);
run('file', 'upload', '/tmp/k15-modaliser-final.zip', '/tmp/k141-modaliser.zip');
run('file', 'upload', '/tmp/k15-vscode.zip', '/tmp/k141-vscode.zip');
run('file', 'upload', '/tmp/modaliser-k141-current.tgz', '/tmp/k141-current.tgz');
run('file', 'upload', '/tmp/modaliser-k159-companion.tgz', '/tmp/k148-companion.tgz');
run('file', 'exec', `set -eu
ditto -x -k /tmp/k141-modaliser.zip /Applications
ditto -x -k /tmp/k141-vscode.zip /Applications
mkdir -p /tmp/k141-current /tmp/k141-one /tmp/k141-two /tmp/k141-profile/User /tmp/k141-extensions/antony.modaliser-companion-dev /Users/admin/.config/modaliser
tar -xzf /tmp/k141-current.tgz -C /tmp/k141-current
rm -rf /Applications/Modaliser.app/Contents/Resources/Modaliser_Modaliser.bundle /Applications/Modaliser.app/Contents/Resources/LispKitLibraries /Applications/Modaliser.app/Contents/Resources/ModaliserCompanion
cp -R /tmp/k141-current/Modaliser_Modaliser.bundle /tmp/k141-current/LispKitLibraries /Applications/Modaliser.app/Contents/Resources/
cp /tmp/k141-current/Info.plist /Applications/Modaliser.app/Contents/Info.plist
mkdir -p /Applications/Modaliser.app/Contents/Resources/ModaliserCompanion
tar -xzf /tmp/k148-companion.tgz -C /Applications/Modaliser.app/Contents/Resources/ModaliserCompanion
tar -xzf /tmp/k148-companion.tgz -C /tmp/k141-extensions/antony.modaliser-companion-dev
touch /tmp/k141-one/alpha.txt /tmp/k141-two/alpha.txt /tmp/k141-two/beta.txt
printf paced > /tmp/k145-acquisition-mode.txt`, '--timeout', '40');
run('file', 'upload', build.binary, '/Applications/Modaliser.app/Contents/MacOS/Modaliser');
run('file', 'upload', new URL('config.scm', import.meta.url).pathname, '/Users/admin/.config/modaliser/config.scm');
await import('./fixtures.mjs');
run('file', 'upload', helper.binary, '/tmp/k160-permission-stimulus');
run('file', 'exec', `set -eu
chmod +x /Applications/Modaliser.app/Contents/MacOS/Modaliser
chmod +x /tmp/k160-permission-stimulus
chmod -R u+w /Applications/Modaliser.app
codesign --force --deep --sign - /Applications/Modaliser.app
xattr -cr /Applications/Modaliser.app
open /Applications/Modaliser.app
open -n "/Applications/Visual Studio Code.app" --args --user-data-dir /tmp/k141-profile --extensions-dir /tmp/k141-extensions --disable-workspace-trust --skip-welcome --remote-debugging-port=9222 /tmp/k141-one`, '--timeout', '25');
