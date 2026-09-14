import { run } from './drive.mjs';

run('file', 'upload', '/tmp/modaliser-k135-current.tgz', '/tmp/k135-current.tgz');
run('file', 'exec', `set -eu
ditto -x -k /tmp/k135-modaliser.zip /Applications
ditto -x -k /tmp/k135-vscode.zip /Applications
mkdir -p /tmp/k135-current /tmp/k135-one /tmp/k135-two /tmp/k135-profile/User /tmp/k135-extensions /Users/admin/.config/modaliser
tar -xzf /tmp/k135-current.tgz -C /tmp/k135-current
rm -rf /Applications/Modaliser.app/Contents/Resources/Modaliser_Modaliser.bundle /Applications/Modaliser.app/Contents/Resources/LispKitLibraries /Applications/Modaliser.app/Contents/Resources/ModaliserCompanion
cp -R /tmp/k135-current/Modaliser_Modaliser.bundle /tmp/k135-current/LispKitLibraries /Applications/Modaliser.app/Contents/Resources/
cp /tmp/k135-current/Info.plist /Applications/Modaliser.app/Contents/Info.plist
cp -R /tmp/k135-current/companion /Applications/Modaliser.app/Contents/Resources/ModaliserCompanion
cp -R /tmp/k135-current/companion /tmp/k135-extensions/antony.modaliser-companion-dev
touch /tmp/k135-one/alpha.txt /tmp/k135-two/beta.txt`, '--timeout', '40');
run('file', 'upload', '/tmp/modaliser-k135-final/Modaliser', '/Applications/Modaliser.app/Contents/MacOS/Modaliser');
run('file', 'upload', new URL('config.scm', import.meta.url).pathname, '/Users/admin/.config/modaliser/config.scm');
run('file', 'upload', '/tmp/k135-probe', '/tmp/k135-probe');
run('file', 'exec', `set -eu
chmod +x /Applications/Modaliser.app/Contents/MacOS/Modaliser /tmp/k135-probe
chmod -R u+w /Applications/Modaliser.app
codesign --force --deep --sign - /Applications/Modaliser.app
xattr -cr /Applications/Modaliser.app
open /Applications/Modaliser.app
open -n "/Applications/Visual Studio Code.app" --args --user-data-dir /tmp/k135-profile --extensions-dir /tmp/k135-extensions --disable-workspace-trust --skip-welcome /tmp/k135-one`, '--timeout', '25');
