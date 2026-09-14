// Match the compiled subject to its guest ad hoc signature without excluding
// executable bytes. Only two signature-length fields and the signature differ.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
const here = 'docs/research/custom-selection-readiness-evidence';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
function subject(path) {
  const bytes = readFileSync(path);
  assert.equal(bytes.readUInt32LE(0), 0xfeedfacf, 'little-endian 64-bit Mach-O');
  let offset = 32;
  let signature;
  let linkedit;
  for (let index = 0; index < bytes.readUInt32LE(16); index++) {
    const command = bytes.readUInt32LE(offset);
    const size = bytes.readUInt32LE(offset + 4);
    assert(size >= 8 && offset + size <= bytes.length);
    if (command === 29) {
      assert(!signature);
      signature = { commandOffset: offset, offset: bytes.readUInt32LE(offset + 8), size: bytes.readUInt32LE(offset + 12) };
    }
    if (command === 25 && bytes.subarray(offset + 8, offset + 24).toString().replace(/\0/g, '') === '__LINKEDIT') {
      assert(!linkedit);
      linkedit = { commandOffset: offset, offset: Number(bytes.readBigUInt64LE(offset + 40)), size: Number(bytes.readBigUInt64LE(offset + 48)) };
    }
    offset += size;
  }
  assert(signature && linkedit);
  assert.equal(signature.offset + signature.size, bytes.length);
  assert.equal(linkedit.offset + linkedit.size, bytes.length);
  assert(linkedit.offset < signature.offset && offset < signature.offset);
  const prefix = Buffer.from(bytes.subarray(0, signature.offset));
  prefix.fill(0, signature.commandOffset + 12, signature.commandOffset + 16);
  prefix.fill(0, linkedit.commandOffset + 48, linkedit.commandOffset + 56);
  return { path, sha256: hash(bytes), bytes: bytes.length, signature, linkedit, normalizedSHA256: hash(prefix) };
}

const cohorts = [
  ['baseline', '/tmp/modaliser-k145-final/Modaliser', '/tmp/k147-baseline-Modaliser', 'docs/research/custom-source-readiness-evidence/final-build.json'],
  ['candidate', '/tmp/modaliser-k147-pre-review/Modaliser', '/tmp/k147-pre-review-signed', here + '/pre-review/final-build.json'],
  ['final', '/tmp/modaliser-k147-webview/Modaliser', '/tmp/k147-webview-signed', here + '/webview-feedback/final-build.json'],
];
const results = cohorts.map(([name, compiledPath, deployedPath, buildPath]) => {
  const compiled=subject(compiledPath), deployed=subject(deployedPath);
  assert.equal(compiled.normalizedSHA256, deployed.normalizedSHA256);
  assert.equal(compiled.signature.offset, deployed.signature.offset);
  assert.equal(compiled.sha256, JSON.parse(readFileSync(buildPath)).binarySHA256);
  assert(readFileSync(here + '/' + name + '-before-identity.txt', 'utf8').includes(deployed.sha256 + '  /Applications/Modaliser.app/Contents/MacOS/Modaliser\n'));
  return {name, compiled, deployed, buildPath};
});
writeFileSync(here + '/previous-binary-identities.json', JSON.stringify(results,null,2) + '\n');
console.log('three earlier deployed subjects match their compilation inputs');
