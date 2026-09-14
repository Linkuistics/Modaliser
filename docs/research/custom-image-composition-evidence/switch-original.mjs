// Restore unmodified current host/companion selection bytes in the owned guest.
import { run } from './drive.mjs';
import { palette } from './ui.mjs';
import { pause } from './guest.mjs';
run('file', 'upload', '/tmp/k141-original-companion.tgz', '/tmp/k141-original-companion.tgz');
run('file', 'upload', new URL('config-original.scm', import.meta.url).pathname, '/Users/admin/.config/modaliser/config.scm');
run('file', 'exec', `set -eu
killall Modaliser
rm -rf /tmp/k141-extensions/antony.modaliser-companion-dev /Applications/Modaliser.app/Contents/Resources/ModaliserCompanion
mkdir -p /tmp/k141-extensions/antony.modaliser-companion-dev /Applications/Modaliser.app/Contents/Resources/ModaliserCompanion
tar -xzf /tmp/k141-original-companion.tgz -C /tmp/k141-extensions/antony.modaliser-companion-dev
tar -xzf /tmp/k141-original-companion.tgz -C /Applications/Modaliser.app/Contents/Resources/ModaliserCompanion`, '--timeout', '10');
run('file', 'upload', '/tmp/modaliser-k141-original/Modaliser', '/Applications/Modaliser.app/Contents/MacOS/Modaliser');
run('file', 'exec', `set -eu
chmod +x /Applications/Modaliser.app/Contents/MacOS/Modaliser
codesign --force --deep --sign - /Applications/Modaliser.app
open /Applications/Modaliser.app`, '--detach', '--timeout', '5');
await pause(1500);
run('input', 'click', '1200', '800'); await pause(1000);
await palette('Developer: Reload Window');
