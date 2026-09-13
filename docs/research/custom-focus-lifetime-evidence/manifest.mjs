import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createReadStream, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const here = resolve('docs/research/custom-focus-lifetime-evidence');
async function digest(path) {
  const hash = createHash('sha256');
  for await (const bytes of createReadStream(path)) hash.update(bytes);
  return hash.digest('hex');
}
const files = {};
for (const name of readdirSync(here).filter(name => name !== 'manifest.json').sort()) {
  files[name] = await digest(resolve(here, name));
}
const prerequisites = {};
for (const path of ['/tmp/modaliser-k22/apps.tgz',
  'docs/research/custom-native-host-evidence/HostAdmission.swift',
  'docs/research/custom-focus-events-evidence/FocusExperiment.swift']) {
  prerequisites[path] = await digest(path);
}
assert.equal(prerequisites['/tmp/modaliser-k22/apps.tgz'], '2b8ec1f14104035a88c8089596fbeb1adc29ce4b1900975fb6ec53ff58507463');
writeFileSync(resolve(here, 'manifest.json'), JSON.stringify({ algorithm: 'sha256', files, prerequisites }, null, 2) + '\n');
console.log(`${Object.keys(files).length} evidence files and ${Object.keys(prerequisites).length} external/source prerequisites identified`);
