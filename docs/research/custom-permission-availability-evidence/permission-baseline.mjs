// Qualifies the inherited failure, never repairs it or changes permission.
// Preconditions: Code frontmost; observed Settings toggle ON at (1271,244);
// terminal fixture active; real image/text tabs; no palette. The fresh input
// control precedes actual revocation: denied permission disrupted injected
// terminal input in the excluded trial. Coordinates belong only to this guest.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { run } from './drive.mjs';
import { capture } from './capture.mjs';
import { press, trial } from './layout-trial.mjs';
import { pause } from './control.mjs';

const name = process.argv[2];
assert(['baseline-denied', 'baseline-restored'].includes(name));
if (name === 'baseline-restored') {
  await trial(name, 'h', 1, 1);
} else {
  const started = new Date().toISOString();
  await press('f8'); run('input', 'type', 'BASELINE_DENIED'); await press('down');
  const start = await capture(name + '-start');
  const bytes = start.terminal.trim().split('\n').map(JSON.parse);
  assert(bytes.map(row => row.text).join('').endsWith('BASELINE_DENIED\x1b[B'));
  assert(bytes.at(-1).time >= Date.parse(started), 'fresh input before OS stimulus');
  run('file', 'exec', 'open "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility"', '--detach', '--timeout', '2');
  await pause(1000);
  run('screen', 'capture', '-o', new URL(name + '-toggle-before.png', import.meta.url).pathname);
  run('input', 'click', '1271', '244'); await pause(900);
  run('screen', 'capture', '-o', new URL(name + '-toggle-off.png', import.meta.url).pathname);
  run('input', 'click', '1514', '106'); await pause(700);
  run('input', 'key', 'f6'); await pause(800);
  run('screen', 'capture', '-o', new URL(name + '-overlay.png', import.meta.url).pathname);
  run('input', 'key', 'h'); await pause(700);
  const refused = await capture(name + '-refused');
  writeFileSync(new URL(name + '.json', import.meta.url), JSON.stringify({started,
    startSequence: start.host.lastSequence, endSequence: refused.host.lastSequence,
    startedPID: start.host.events.find(row => row.name === 'boot').pid,
    endedPID: refused.host.events.find(row => row.name === 'boot').pid}, null, 2) + '\n');
}
