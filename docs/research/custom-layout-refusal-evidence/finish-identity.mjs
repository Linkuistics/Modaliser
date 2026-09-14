// Match the compiled subject to its guest ad hoc signature without excluding
// executable bytes. Only two signature-length fields and the signature differ.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
const here = 'docs/research/custom-layout-refusal-evidence';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const inputPaths = [new URL(import.meta.url), '/tmp/modaliser-k141-final/Modaliser',
  '/tmp/k143-final-Modaliser', `${here}/subjects.json`, `${here}/final-before-identity.txt`];
const inputs = inputPaths.map(path => ({ path: String(path), sha256: hash(readFileSync(path)) }));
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
const compiled = subject('/tmp/modaliser-k141-final/Modaliser');
const deployed = subject('/tmp/k143-final-Modaliser');
assert.equal(compiled.normalizedSHA256, deployed.normalizedSHA256);
assert.equal(compiled.signature.offset, deployed.signature.offset);
assert.equal(compiled.sha256, JSON.parse(readFileSync(`${here}/subjects.json`)).build.binarySHA256);
assert(readFileSync(`${here}/final-before-identity.txt`, 'utf8').includes(`${deployed.sha256}  /Applications/Modaliser.app/Contents/MacOS/Modaliser\n`));
const result = { compiled, deployed, matchingPrefixBytes: compiled.signature.offset,
  normalization: 'Exclude the trailing code signature; zero only LC_CODE_SIGNATURE.datasize and __LINKEDIT.filesize. All remaining bytes compare equal.', inputs };
inputPaths.forEach((path, index) => assert.equal(hash(readFileSync(path)), inputs[index].sha256, 'unchanged comparison input'));
writeFileSync(`${here}/final-binary-identity.json`, JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result));
