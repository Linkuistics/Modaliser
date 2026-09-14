import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve, relative, dirname } from 'node:path';

const stage = '/tmp/modaliser-k135-assembly-reviewed';
mkdirSync(stage); // refuse an old assembly rather than merge stale files
const inputs = {};
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
function copyFile(source, destination) {
  const bytes = readFileSync(source);
  const path = resolve(stage, destination);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, bytes);
  inputs[source] = { destination, sha256: hash(bytes) };
}
function tree(source, destination) {
  for (const entry of readdirSync(source, { withFileTypes: true })) {
    const path = resolve(source, entry.name);
    if (entry.isDirectory()) tree(path, `${destination}/${entry.name}`);
    else if (entry.isFile()) copyFile(relative(process.cwd(), path), `${destination}/${entry.name}`);
  }
}
tree('Sources/Modaliser/Scheme', 'Modaliser_Modaliser.bundle/Scheme');
tree('.build/checkouts/swift-lispkit/Sources/LispKit/Resources/Libraries', 'LispKitLibraries');
copyFile('Info.plist', 'Info.plist');
for (const name of ['package.json', 'README.md']) copyFile(`/tmp/modaliser-k135-companion-reviewed/${name}`, `companion/${name}`);
// Only current compiled source members enter the fixture payload.
for (const entry of readdirSync('/tmp/modaliser-k135-companion-reviewed/src')) {
  assert(entry.endsWith('.ts'), `unexpected companion source member: ${entry}`);
  const name = entry.replace(/\.ts$/, '.js');
  copyFile(`/tmp/modaliser-k135-companion-reviewed/out/src/${name}`, `companion/out/src/${name}`);
}
for (const [source, value] of Object.entries(inputs)) assert.equal(hash(readFileSync(source)), value.sha256);
const archive = '/tmp/modaliser-k135-current.tgz';
const tar = spawnSync('tar', ['-czf', archive, '-C', stage, '.'], { encoding: 'utf8' });
assert.equal(tar.status, 0, tar.stderr);
writeFileSync(new URL('assembly.json', import.meta.url), JSON.stringify({
  inputs, archive, archiveSHA256: hash(readFileSync(archive)),
  binary: '/tmp/modaliser-k135-final/Modaliser',
  binarySHA256: hash(readFileSync('/tmp/modaliser-k135-final/Modaliser')),
}, null, 2) + '\n');
console.log(`${Object.keys(inputs).length} current resource/payload inputs assembled`);
