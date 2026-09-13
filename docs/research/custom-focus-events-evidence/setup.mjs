// Reproduce only inside the owned clone, using retained k22/k41 fixtures.
import { run } from './drive.mjs';
run('file', 'exec', `set -eu
tar -xzf /tmp/k127-apps.tgz -C /Applications
mkdir -p /tmp/k127-stage /tmp/k127-one /tmp/k127-two /tmp/k127-profile/User /tmp/k127-extensions /Users/admin/.config/modaliser
tar -xzf /tmp/k127-payload.tgz -C /tmp/k127-stage
cp -R /tmp/k127-stage/companion /tmp/k127-extensions/antony.modaliser-companion-dev
cp /tmp/k127-stage/focus.svg /tmp/k127-one/focus.svg
touch /tmp/k127-one/alpha.txt /tmp/k127-two/beta.txt`, '--timeout', '40');
run('file', 'upload', '/tmp/modaliser-k127-red/Modaliser', '/Applications/Modaliser.app/Contents/MacOS/Modaliser');
run('file', 'upload', new URL('config.scm', import.meta.url).pathname, '/Users/admin/.config/modaliser/config.scm');
run('file', 'upload', '/tmp/k127-probe', '/tmp/k127-probe');
run('file', 'exec', `set -eu
chmod +x /Applications/Modaliser.app/Contents/MacOS/Modaliser /tmp/k127-probe
chmod -R u+w /Applications/Modaliser.app
codesign --force --deep --sign - /Applications/Modaliser.app
xattr -cr /Applications/Modaliser.app
open /Applications/Modaliser.app
open -n "/Applications/Visual Studio Code.app" --args --user-data-dir /tmp/k127-profile --extensions-dir /tmp/k127-extensions --disable-workspace-trust --skip-welcome /tmp/k127-one`, '--timeout', '25');
