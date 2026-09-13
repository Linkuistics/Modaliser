// Install only the guest experiment. No host applications or permissions change.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { run } from './drive.mjs';
const [mode, companion] = process.argv.slice(2);
assert(['original','expose','observe','focus'].includes(mode), 'known arm');
const root = '/tmp/k41-extensions/antony.modaliser-companion-dev/out/src/';
const local = path => new URL(path, import.meta.url).pathname;
run('file','upload',local('setup-runner.mjs'),'/tmp/k117-setup-runner.mjs');
let stepNumber = 0;
const setup = (step,pid) => {
  const id = `${mode}-${Date.now()}-${++stepNumber}`;
  try { run('file','exec',`/tmp/k57-node /tmp/k117-setup-runner.mjs ${id} ${step}${pid ? ` ${pid}` : ''}`,'--timeout','12'); }
  catch { console.error(`${id}: requiring actual setup subprocess return record`); }
  run('file','download',`/tmp/k117-setup-${id}.json`,local(`setup-${id}.json`));
  const result = JSON.parse(readFileSync(local(`setup-${id}.json`)));
  assert.equal(result.id,id); assert.equal(result.step,step);
  assert.equal(result.signal,null); assert.equal(result.error,null);
  return result;
};
if (companion === 'with-companion') {
  assert.notEqual(mode, 'original');
  for (const name of ['editorActivation.js','extension.js','server.js','bridge.cjs']) {
    run('file','upload',local(`fixture/${name}`),root + name);
  }
}
if (mode === 'original') {
  for (const name of ['editorActivation.js','extension.js','server.js']) {
    run('file','upload',local(`../custom-overlay-evidence/original/${name}`),root + name);
  }
  // This path was added by this experiment, and the restored inventory excludes it.
  run('file','exec',`rm ${root}bridge.cjs`,'--timeout','10');
}
run('file','upload',local(mode === 'original' ? '../custom-overlay-evidence/original/config.scm' :
  `fixture/config-${mode}.scm`),'/Users/admin/.config/modaliser/config.scm');
const previous = setup('pid');
assert([0,1].includes(previous.status));
if (previous.status === 0) {
  assert(/^\d+$/.test(previous.stdout.trim()), 'exactly one owned guest Modaliser');
  assert.equal(setup('terminate',previous.stdout.trim()).status,0);
  let stopped = false;
  for (let attempt=0; attempt<10; attempt++) {
    const query = setup('pid');
    if (query.status === 1) { stopped=true; break; }
    assert.equal(query.status,0);
    await new Promise(resolve => setTimeout(resolve,200));
  }
  assert(stopped,'old guest Modaliser actually stopped before launch');
}
assert.equal(setup('launch').status,0);
const current = setup('pid');
assert.equal(current.status,0); assert(/^\d+$/.test(current.stdout.trim()));
assert.notEqual(current.stdout.trim(),previous.stdout.trim(),'new guest Modaliser process');
console.log(`installed ${mode}` + (companion === 'with-companion' || mode === 'original' ?
  '; companion changes require a Code window reload' : ''));
