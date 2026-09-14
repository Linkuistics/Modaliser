// One writer, one frozen final measurement. A failed step stops the cohort.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { run } from './drive.mjs';
import { snapshot, control, pause } from './control.mjs';
import { carrierControl } from './guest.mjs';
import { until } from './ui.mjs';
const root = new URL('.', import.meta.url);
function inputs() {
  const names = readdirSync(root).filter(name => /\.(swift|ts|mjs|scm)$/.test(name));
  for (const name of readdirSync(new URL('fixture/', root))) names.push('fixture/' + name);
  return Object.fromEntries(names.sort().map(name => [name, createHash('sha256').update(readFileSync(new URL(name, root))).digest('hex')]));
}
const result = { started: new Date().toISOString(), before: inputs(), steps: [] };
function step(file, ...args) {
  const started = new Date().toISOString();
  const child = spawnSync(process.execPath, [new URL(file, root).pathname, ...args], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  result.steps.push({ file, args, started, ended: new Date().toISOString(), status: child.status, stdout: child.stdout, stderr: child.stderr });
  console.log(file + ' ' + args.join(' ') + ': ' + child.status);
  assert.equal(child.status, 0, child.stdout + child.stderr);
}
try {
  step('identity.mjs', 'candidate-final-before');
  // The second window supplies a real same-application departure stimulus.
  run('file', 'exec', 'open -n "/Applications/Visual Studio Code.app" --args --user-data-dir /tmp/k141-profile --extensions-dir /tmp/k141-extensions --new-window --disable-workspace-trust /tmp/k141-two', '--detach', '--timeout', '2');
  await until(() => run('agent', 'windows').windows.filter(w => w.appName === 'Code').length === 2, 'two native Code windows');
  run('input', 'click', '250', '550'); await pause(250);
  step('fresh.mjs'); step('late-layout-trial.mjs', 'sealed');
  for (const group of ['calls', 'ownership', 'replies']) step('matrix-suite.mjs', group);
  step('fresh.mjs'); step('stale-callback-trial.mjs');
  step('fresh.mjs'); step('matrix-trial.mjs', 'native-window-departure', 'command-held', 'window', 'k141-two');
  result.windows = run('agent', 'windows');
  const second = result.windows.windows.find(w => w.appName === 'Code' && w.title === 'k141-two');
  assert(second && second.positionX + second.sizeWidth > 1680);
  run('input', 'click', String(second.positionX + second.sizeWidth - 15), '600');
  await pause(200); run('input', 'key', 'w', '--modifiers', 'cmd,shift');
  await until(() => run('agent', 'windows').windows.filter(w => w.appName === 'Code').length === 1, 'close only the second fixture window');
  for (const initial of ['hidden', 'selected']) {
    step('fresh.mjs'); step('trial.mjs', 'final-' + initial, initial);
  }
  await control('dispose');
  await until(() => { const s = snapshot(); return !s.retained && !s.watching && !s.bindingRunning; }, 'final actual retirement');
  result.disposed = { host: snapshot(), peer: carrierControl('snapshot', snapshot().boundPeer) };
  step('identity.mjs', 'candidate-final-after');
  result.after = inputs();
  assert.deepEqual(result.after, result.before, 'all measurement sources and fixtures unchanged');
  result.passed = true;
} finally {
  result.ended = new Date().toISOString();
  writeFileSync(new URL('cohort.json', root), JSON.stringify(result, null, 2) + '\n');
}
