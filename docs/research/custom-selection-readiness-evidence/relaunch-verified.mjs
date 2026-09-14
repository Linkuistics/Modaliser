// A fresh Code process is the cold-source control; no native Code probe runs.
import assert from 'node:assert/strict';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { run } from './drive.mjs';
import { snapshot, pause } from './control.mjs';

const name = process.argv[2];
assert(/^[a-z0-9-]+$/.test(name ?? ''));
const started = new Date().toISOString();
const before = snapshot();
const processState = async () => {
  const path = '/tmp/k145-process-' + randomUUID();
  const command = `pgrep -f '^/Applications/Visual Studio Code.app/Contents/MacOS/' > ${path}.next; k145_status=$?; if [ "$k145_status" -le 1 ]; then mv ${path}.next ${path}; fi`;
  try { run('file', 'exec', command, '--detach', '--timeout', '2'); }
  catch (error) { if (!error.response?.timed_out) throw error; }
  for (let attempt = 0; attempt < 30; attempt++) {
    await pause(100);
    try {
      run('file', 'download', path, path);
      const result = readFileSync(path, 'utf8').trim();
      rmSync(path);
      assert(result === '' || /^\d+(\n\d+)*$/.test(result));
      return result;
    } catch (error) { if (!String(error).includes('no such file')) throw error; }
  }
  assert.fail('process observation was not published');
};
const previousProcesses = await processState();
let quitTimedOut = false;
if (previousProcesses) {
  try { run("file", "exec", "osascript -e 'tell application \"Visual Studio Code\" to quit'", "--timeout", "5"); }
  catch (error) { if (!error.response?.timed_out) throw error; quitTimedOut = true; }
}
let absent = false;
for (let attempt = 0; attempt < 50; attempt++) {
  if (!await processState()) { absent = true; break; }
  await pause(100);
}
assert(absent, "the previous Code process must actually leave before a cold restart");
let openTimedOut = false;
try {
  run('file', 'exec', 'open -n "/Applications/Visual Studio Code.app" --args --user-data-dir /tmp/k141-profile --extensions-dir /tmp/k141-extensions --disable-workspace-trust --skip-welcome --remote-debugging-port=9222 /tmp/k141-one', '--timeout', '5');
} catch (error) {
  if (!error.response?.timed_out) throw error;
  openTimedOut = true;
}
let newProcesses;
for (let attempt = 0; attempt < 50; attempt++) {
  newProcesses = await processState();
  if (newProcesses) break;
  await pause(100);
}
assert(newProcesses, 'a new Code process must be observed after launch');
await pause(3000);
run('input', 'click', '470', '108');
await pause(300);
for (const path of ['/tmp/k141-one/focus.svg', '/tmp/k141-one/alpha.txt']) {
  run('input', 'key', 'p', '--modifiers', 'cmd'); await pause(500);
  run('input', 'type', path); await pause(500);
  run('input', 'key', 'return'); await pause(1000);
}
const after = snapshot();
assert(!after.ready && !after.bindingRunning && after.retained === 0);
run('screen', 'capture', '-o', new URL(name + '-start.png', import.meta.url).pathname);
writeFileSync(new URL(name + '-restart.json', import.meta.url), JSON.stringify({started, previousProcesses, quitTimedOut, absent, openTimedOut, newProcesses,
  ended: new Date().toISOString(), before, after}, null, 2) + '\n');
