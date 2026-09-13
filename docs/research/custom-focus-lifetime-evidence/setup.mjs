import { run } from './drive.mjs';

run('file', 'upload', '/tmp/modaliser-k129-current.tgz', '/tmp/k129-current.tgz');
run('file', 'exec', `set -eu
tar -xzf /tmp/k129-apps.tgz -C /Applications
mkdir -p /tmp/k129-current /tmp/k129-one /tmp/k129-two /tmp/k129-profile/User /tmp/k129-extensions /Users/admin/.config/modaliser
tar -xzf /tmp/k129-current.tgz -C /tmp/k129-current
rm -rf /Applications/Modaliser.app/Contents/Resources/Modaliser_Modaliser.bundle /Applications/Modaliser.app/Contents/Resources/LispKitLibraries /Applications/Modaliser.app/Contents/Resources/ModaliserCompanion
cp -R /tmp/k129-current/Modaliser_Modaliser.bundle /tmp/k129-current/LispKitLibraries /Applications/Modaliser.app/Contents/Resources/
cp /tmp/k129-current/Info.plist /Applications/Modaliser.app/Contents/Info.plist
cp -R /tmp/k129-current/companion /Applications/Modaliser.app/Contents/Resources/ModaliserCompanion
cp -R /tmp/k129-current/companion /tmp/k129-extensions/antony.modaliser-companion-dev
touch /tmp/k129-one/alpha.txt /tmp/k129-two/beta.txt`, '--timeout', '40');
run('file', 'upload', '/tmp/modaliser-k129-final/Modaliser', '/Applications/Modaliser.app/Contents/MacOS/Modaliser');
run('file', 'upload', new URL('config.scm', import.meta.url).pathname, '/Users/admin/.config/modaliser/config.scm');
run('file', 'upload', '/tmp/k129-probe', '/tmp/k129-probe');
run('file', 'exec', `set -eu
chmod +x /Applications/Modaliser.app/Contents/MacOS/Modaliser /tmp/k129-probe
chmod -R u+w /Applications/Modaliser.app
codesign --force --deep --sign - /Applications/Modaliser.app
xattr -cr /Applications/Modaliser.app
open /Applications/Modaliser.app
open -n "/Applications/Visual Studio Code.app" --args --user-data-dir /tmp/k129-profile --extensions-dir /tmp/k129-extensions --disable-workspace-trust --skip-welcome /tmp/k129-one`, '--timeout', '25');
