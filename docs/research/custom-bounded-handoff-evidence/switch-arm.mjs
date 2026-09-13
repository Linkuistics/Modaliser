// Isolated guest setup only. Never a production selection or readiness path.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { run } from './drive.mjs';

const [arm, install] = process.argv.slice(2);
assert(['original', 'validate', 'matched', 'observe', 'focus'].includes(arm));
const base = new URL('./', import.meta.url);
const root = '/tmp/k41-extensions/antony.modaliser-companion-dev/out/src/';
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
if (install === 'install') {
  for (const name of ['extension.js', 'editorActivation.js', 'server.js', 'bridge.cjs']) {
    run('file', 'upload', fileURLToPath(new URL(`fixture/${name}`, base)), root + name);
  }
} else if (install === 'restore') {
  for (const name of ['extension.js', 'editorActivation.js', 'server.js']) {
    run('file', 'upload', fileURLToPath(new URL(`../custom-overlay-evidence/original/${name}`, base)), root + name);
  }
  const id = `restore-${Date.now()}`;
  const remote = `/tmp/k118-${id}.json`;
  const code = `const fs=require('node:fs');fs.rmSync('${root}bridge.cjs',{force:true});` +
    `fs.writeFileSync('${remote}',JSON.stringify({id:'${id}',removed:true}));`;
  const quote = value => "'" + value.replaceAll("'", "'\\''") + "'";
  try { run('file', 'exec', `/tmp/k57-node -e ${quote(code)}`, '--timeout', '12'); }
  catch { /* Require the synchronous removal's completion record below. */ }
  const local = fileURLToPath(new URL(`${id}.json`, base));
  run('file', 'download', remote, local);
  assert.deepEqual(JSON.parse(readFileSync(local)), {id,removed:true});
}
const config = arm === 'original' ? '../custom-overlay-evidence/original/config.scm' : `fixture/config-${arm}.scm`;
run('file', 'upload', fileURLToPath(new URL(config, base)), '/Users/admin/.config/modaliser/config.scm');

let stepNumber = 0;
function step(kind, pid = '') {
  const id = `${arm}-${Date.now()}-${++stepNumber}`;
  try {
    run('file', 'exec', `/tmp/k57-node /tmp/k118-setup-runner.mjs ${id} ${kind}${pid ? ` ${pid}` : ''}`, '--timeout', '12');
  } catch {
    // A launcher failure is not a child result. Require the supervisor's record.
  }
  const output = fileURLToPath(new URL(`setup-${id}.json`, base));
  run('file', 'download', `/tmp/k117-setup-${id}.json`, output);
  const result = JSON.parse(readFileSync(output));
  assert.equal(result.id, id);
  assert.equal(result.step, kind);
  assert.equal(result.signal, null);
  assert.equal(result.error, null);
  assert([0, ...(kind === 'pid' ? [1] : [])].includes(result.status));
  return result;
}
const old = step('pid');
if (old.status === 0) {
  const pid = old.stdout.trim();
  assert(/^\d+$/.test(pid), 'one Modaliser instance in owned guest');
  step('terminate', pid);
}
let absent = false;
for (let i = 0; i < 10; i++) {
  if (step('pid').status === 1) { absent = true; break; }
  await sleep(200);
}
assert(absent, 'old Modaliser actually exited before relaunch');
step('launch');
await sleep(1000);
const current = step('pid');
assert.equal(current.status, 0);
assert(/^\d+\s*$/.test(current.stdout), 'one live new Modaliser process');
console.log(JSON.stringify({ arm, parentPid: Number(current.stdout) }));
if (install) {
  run('file', 'exec', 'open -a "/Applications/Visual Studio Code.app"', '--timeout', '5');
  run('input', 'key', 'p', '--modifiers', 'cmd,shift');
  await sleep(500);
  run('input', 'type', 'Developer: Reload Window');
  await sleep(500);
  run('input', 'key', 'return');
  await sleep(2500);
  run('screen', 'capture', '-o', fileURLToPath(new URL(`setup-${arm}-reloaded.png`, base)));
}
