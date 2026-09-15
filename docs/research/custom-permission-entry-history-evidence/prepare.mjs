// Copy only the exercised runtime helpers; predecessor build helpers are not run.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = dirname(fileURLToPath(import.meta.url));
const previous = resolve(root, '../custom-permission-entry-control-evidence');
const source = resolve(previous, 'rejected');
const plan = JSON.parse(readFileSync(resolve(root, 'comparison.json')));
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const save = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
const runtime = ['drive.mjs', 'control.mjs', 'guest.mjs', 'capture.mjs', 'cohort.mjs',
  'layout-trial.mjs', 'layout.mjs', 'evidence-check.mjs', 'ui.mjs', 'fixtures.mjs',
  'setup.mjs', 'identity.mjs', 'processes.mjs', 'binary-identity.mjs', 'config.scm'];
for (const arm of plan.arms) {
  const out = resolve(root, arm);
  assert(!existsSync(out), 'never overwrite an existing arm');
  mkdirSync(out);
  const copied = {};
  const copy = (from, to) => { cpSync(from, to); copied[from] = hash(from); };
  for (const name of runtime) copy(resolve(source, name), resolve(out, name));
  cpSync(resolve(source, 'fixture'), resolve(out, 'fixture'), { recursive: true });
  for (const name of readdirSync(source).filter(name => name.endsWith('.swift'))) copy(resolve(source, name), resolve(out, name));
  for (const name of ['candidate-build.json', 'setup-archives.json', 'helper-build.json', 'build-environment.json', 'toolchain.json']) copy(resolve(source, name), resolve(out, name));
  const initial = resolve(root, '..', plan.initialCandidates[arm]);
  copy(resolve(initial, 'candidate-build.json'), resolve(out, 'initial-build.json'));
  mkdirSync(resolve(out, 'initial-source'));
  for (const name of readdirSync(initial).filter(name => name.endsWith('.swift'))) copy(resolve(initial, name), resolve(out, 'initial-source', name));
  for (const name of ['candidate-build.json', 'initial-build.json']) {
    const receipt = JSON.parse(readFileSync(resolve(out, name)));
    assert.equal(hash(receipt.binary), receipt.binarySHA256, name);
    for (const [path, expected] of Object.entries(receipt.before)) assert.equal(hash(resolve(path)), expected, path);
  }
  const subject = JSON.parse(readFileSync(resolve(source, 'subject.json')));
  subject.task = plan.task; subject.vm = 'custom-permission-k185-' + arm; subject.arm = arm;
  subject.initialBuild = 'initial-build.json'; subject.initialSource = plan.initialCandidates[arm];
  subject.candidateParent = 'custom-native-permission-observations-k171';
  subject.parent = 'custom-native-permission-entry-control-k183';
  delete subject.instrumentParent;
  save(resolve(out, 'subject.json'), subject);
  writeFileSync(resolve(out, 'drive.mjs'), readFileSync(resolve(out, 'drive.mjs'), 'utf8').replaceAll('custom-permission-k183-rejected', subject.vm));
  writeFileSync(resolve(out, 'setup.mjs'), readFileSync(resolve(out, 'setup.mjs'), 'utf8').replaceAll('candidate-build.json', 'initial-build.json'));
  save(resolve(out, 'predecessor-inputs.json'), copied);
  save(resolve(out, 'setup-exclusions.json'), { setup: [] });
}
for (const name of ['entry.mjs', 'cleanup.mjs', 'sampling.mjs', 'driver-check.mjs', 'runtime-inputs.mjs']) {
  let text = readFileSync(resolve(previous, name), 'utf8');
  text = text.replaceAll("['rejected', 'repaired']", "['procedure', 'history']").replaceAll('k183', 'k185');
  assert(!existsSync(resolve(root, name)));
  writeFileSync(resolve(root, name), text);
}
console.log('Copied two pinned arms; inherited/final binary and all original build-input hashes match.');
