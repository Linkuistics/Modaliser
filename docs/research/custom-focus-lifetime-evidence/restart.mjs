// Restart the already installed experiment without changing signed input bytes.
import assert from 'node:assert/strict';
import { run } from './drive.mjs';
import { snapshot, pause } from './control.mjs';
const previousPID = snapshot().events.find(e => e.name === 'boot').pid;
run('file', 'exec', 'killall Modaliser', '--detach', '--timeout', '2');
let stopped = false;
for (let n = 0; n < 20; n++) {
  try { run('file', 'exec', 'pgrep -x Modaliser', '--timeout', '2'); }
  catch (error) {
    if (error.response?.exit_code === 1 && !error.response.timed_out) { stopped = true; break; }
    if (!error.response?.timed_out) throw error;
  }
  await pause(100);
}
assert(stopped, 'previous app must actually exit');
run('file', 'exec', 'rm -f /tmp/k129-command.json /tmp/k129-events.json && open /Applications/Modaliser.app', '--detach', '--timeout', '2');
let boot;
for (let n = 0; n < 50; n++) {
  await pause(100);
  try { boot = snapshot(); }
  catch (error) { if (String(error).includes('no such file')) continue; throw error; }
  const event = boot.events.find(e => e.name === 'boot');
  if (event?.pid !== previousPID && event?.trusted) break;
}
assert(boot?.events.some(e => e.name === 'boot' && e.pid !== previousPID && e.trusted));
assert(!boot.ready && boot.retained === 0 && boot.command === '');
console.log(`fresh trusted app PID ${boot.events[0].pid}`);
