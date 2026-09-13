import { run } from './drive.mjs';

run('file', 'upload', '/tmp/modaliser-k133-current.tgz', '/tmp/k133-current.tgz');
run('file', 'exec', `set -eu
ditto -x -k /tmp/k133-modaliser.zip /Applications
ditto -x -k /tmp/k133-vscode.zip /Applications
mkdir -p /tmp/k133-current /tmp/k133-one /tmp/k133-two /tmp/k133-profile/User /tmp/k133-extensions /Users/admin/.config/modaliser
tar -xzf /tmp/k133-current.tgz -C /tmp/k133-current
rm -rf /Applications/Modaliser.app/Contents/Resources/Modaliser_Modaliser.bundle /Applications/Modaliser.app/Contents/Resources/LispKitLibraries /Applications/Modaliser.app/Contents/Resources/ModaliserCompanion
cp -R /tmp/k133-current/Modaliser_Modaliser.bundle /tmp/k133-current/LispKitLibraries /Applications/Modaliser.app/Contents/Resources/
cp /tmp/k133-current/Info.plist /Applications/Modaliser.app/Contents/Info.plist
cp -R /tmp/k133-current/companion /Applications/Modaliser.app/Contents/Resources/ModaliserCompanion
cp -R /tmp/k133-current/companion /tmp/k133-extensions/antony.modaliser-companion-dev
touch /tmp/k133-one/alpha.txt /tmp/k133-two/beta.txt`, '--timeout', '40');
run('file', 'upload', '/tmp/modaliser-k133-final/Modaliser', '/Applications/Modaliser.app/Contents/MacOS/Modaliser');
run('file', 'upload', new URL('config.scm', import.meta.url).pathname, '/Users/admin/.config/modaliser/config.scm');
run('file', 'upload', '/tmp/k133-probe', '/tmp/k133-probe');
run('file', 'exec', `set -eu
chmod +x /Applications/Modaliser.app/Contents/MacOS/Modaliser /tmp/k133-probe
chmod -R u+w /Applications/Modaliser.app
codesign --force --deep --sign - /Applications/Modaliser.app
xattr -cr /Applications/Modaliser.app
open /Applications/Modaliser.app
open -n "/Applications/Visual Studio Code.app" --args --user-data-dir /tmp/k133-profile --extensions-dir /tmp/k133-extensions --disable-workspace-trust --skip-welcome /tmp/k133-one`, '--timeout', '25');
