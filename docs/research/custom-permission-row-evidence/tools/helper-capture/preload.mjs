// Test-only subprocess boundary. Never load this in a guest measurement.
import cp from 'node:child_process';
import assert from 'node:assert/strict';
import { appendFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { syncBuiltinESMExports } from 'node:module';
import { SettingsHelper } from '../composition/settings-helper.mjs';

const root = process.env.HELPER_CONTROL_ROOT;
assert(root, 'explicit control root required');
const scenario = JSON.parse(readFileSync(join(root, 'scenario.json')));
const record = row => appendFileSync(join(root, 'boundary.jsonl'), JSON.stringify(row) + '\n');
let controllerMode = null;
const run = SettingsHelper.prototype.run;
SettingsHelper.prototype.run = function(mode) {
  controllerMode = mode;
  record({ controller: 'k213', mode });
  return run.call(this, mode);
};
const spawn = cp.spawnSync;
const fixture = join(dirname(fileURLToPath(import.meta.url)), 'inert-process.mjs');
cp.spawnSync = (command, args, options) => {
  assert.equal(options.shell, undefined, 'no shell');
  let kind;
  if (command === '/inert/SettingsAX') {
    assert.deepEqual(args, []);
    kind = 'native';
  } else if (command === '/usr/sbin/screencapture') {
    assert.equal(args.length, 2);
    assert.equal(args[0], '-x');
    assert.equal(dirname(args[1]), join(root, 'output'));
    kind = 'capture';
  } else {
    throw Error(`undeclared subprocess: ${command}`);
  }
  record({ kind, controllerMode, request: kind === 'native' ? JSON.parse(options.input) : args });
  if (kind === 'capture' && scenario.capture === 'throw') throw Error('inert spawn throw');
  const executable = kind === 'capture' && scenario.capture === 'missing'
    ? join(root, 'missing-executable') : process.execPath;
  return spawn(executable, [fixture, kind, root, ...args], {
    ...options, env: {}, shell: false,
  });
};
for (const name of ['spawn', 'exec', 'execSync', 'execFile', 'execFileSync', 'fork']) {
  cp[name] = () => { throw Error(`undeclared subprocess API: ${name}`); };
}
// Node 26.8.2: update named ESM imports before the unchanged launcher loads.
// https://nodejs.org/download/release/v26.8.2/docs/api/module.html#modulesyncbuiltinesmexports
syncBuiltinESMExports();
