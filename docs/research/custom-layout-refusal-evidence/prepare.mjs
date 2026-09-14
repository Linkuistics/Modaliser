// Reuse the immutable composed application; only the driver and inventories change.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const source = resolve('docs/research/custom-image-composition-evidence');
const here = resolve('docs/research/custom-layout-refusal-evidence');
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const build = json(source + '/final-build.json');
const assembly = json(source + '/assembly.json');
const archives = json(source + '/archive-inputs.json');
assert.equal(hash(build.binary), build.binarySHA256);
assert.equal(hash(assembly.archive), assembly.archiveSHA256);
for (const [path, value] of Object.entries(archives)) assert.equal(hash(path), value.sha256);
const inherited = {};
function inventory(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) inventory(path);
    else if (entry.isFile()) inherited[path] = hash(path);
  }
}
inventory(source);
for (const name of ['drive.mjs', 'setup.mjs', 'fixtures.mjs', 'control.mjs', 'capture.mjs', 'guest.mjs', 'ui.mjs', 'trial.mjs', 'identity.mjs', 'binary-identity.mjs', 'config.scm']) {
  const destination = here + '/' + name;
  assert(!existsSync(destination), 'refuse existing derived input: ' + name);
  let text = readFileSync(source + '/' + name, 'utf8');
  if (name === 'drive.mjs') text = text.replace('custom-image-integration-k140', 'custom-layout-refusal-k143');
  if (name === 'identity.mjs') {
    assert(text.includes('/tmp/k141-extensions -type f'));
    text = text.replace('/tmp/k141-extensions -type f', '/tmp/k141-extensions /Users/admin/.config/modaliser/sys -type f');
    text = text.replace('/tmp/k141-one/alpha.txt /tmp/k141-profile', '/tmp/k141-one/alpha.txt /tmp/k141-two/beta.txt /tmp/k141-profile');
  }
  writeFileSync(destination, text);
}
assert(!existsSync(here + '/fixture'));
cpSync(source + '/fixture', here + '/fixture', { recursive: true });
writeFileSync(here + '/subjects.json', JSON.stringify({ build, assembly, archives, inherited }, null, 2) + '\n');
console.log('Verified inherited application, resources and archive inputs; created pinned driver.');
