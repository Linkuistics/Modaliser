import { run } from './drive.mjs';

run('file', 'exec', 'killall Modaliser; killall "Code"; true', '--timeout', '10');
run('file', 'upload', '/tmp/modaliser-k133-current.tgz', '/tmp/k133-current.tgz');
run('file', 'upload', '/tmp/modaliser-k133-final/Modaliser', '/Applications/Modaliser.app/Contents/MacOS/Modaliser');
run('file', 'exec', `set -eu
tar -xzf /tmp/k133-current.tgz -C /tmp/k133-current
rm -rf /Applications/Modaliser.app/Contents/Resources/ModaliserCompanion /tmp/k133-extensions/antony.modaliser-companion-dev
cp -R /tmp/k133-current/companion /Applications/Modaliser.app/Contents/Resources/ModaliserCompanion
cp -R /tmp/k133-current/companion /tmp/k133-extensions/antony.modaliser-companion-dev
rm -f /tmp/k133-command.json /tmp/k133-events.json
chmod +x /Applications/Modaliser.app/Contents/MacOS/Modaliser
codesign --force --deep --sign - /Applications/Modaliser.app
xattr -cr /Applications/Modaliser.app
open /Applications/Modaliser.app
open -n "/Applications/Visual Studio Code.app" --args --user-data-dir /tmp/k133-profile --extensions-dir /tmp/k133-extensions --disable-workspace-trust --skip-welcome /tmp/k133-one /tmp/k133-one/alpha.txt
touch /tmp/k133-redeployed`, '--detach', '--timeout', '2');
