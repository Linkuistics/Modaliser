import assert from 'node:assert/strict';
import { run } from './drive.mjs';
import { pause } from './control.mjs';
const arm = process.argv[2];
assert(['red', 'final'].includes(arm));
// All Modaliser processes in this new owned clone are this experiment's.
run('file', 'exec', 'if pgrep -x Modaliser >/dev/null; then killall Modaliser; fi', '--detach', '--timeout', '10');
let stopped = false;
for (let attempt = 0; attempt < 20; attempt++) {
  try {
    const result = run('file', 'exec', 'pgrep -x Modaliser', '--timeout', '5');
    assert(/^\d+(\n\d+)*\s*$/.test(result.stdout));
  } catch (error) {
    if (error.response?.exit_code === 1 && !error.response.timed_out) { stopped = true; break; }
    if (!error.response?.timed_out) throw error;
  }
  await pause(100);
}
assert(stopped, 'owned app must be stopped before replacing its executable');
run('file', 'upload', `/tmp/modaliser-k127-${arm}/Modaliser`, '/Applications/Modaliser.app/Contents/MacOS/Modaliser');
run('file', 'exec', `set -eu
rm -f /tmp/k127-command.json /tmp/k127-command-next.json /tmp/k127-events.json
chmod +x /Applications/Modaliser.app/Contents/MacOS/Modaliser
codesign --force --deep --sign - /Applications/Modaliser.app
open /Applications/Modaliser.app`, '--timeout', '15');
console.log(`launched ${arm}; inspect actual app records before using it`);
