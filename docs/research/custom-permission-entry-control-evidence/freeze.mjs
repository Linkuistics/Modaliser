import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = dirname(fileURLToPath(import.meta.url));
const [arm, phase] = process.argv.slice(2);
assert(['rejected', 'repaired'].includes(arm) && ['before', 'after'].includes(phase));
const directory = resolve(root, arm);
const walk = path => readdirSync(path, { withFileTypes: true }).flatMap(entry =>
  entry.isDirectory() ? walk(resolve(path, entry.name)) : [resolve(path, entry.name)]);
const paths = walk(directory).filter(path => /\.(mjs|swift|scm)$/.test(path) ||
  ['/fixture/', '/runtime-sys/', '/runtime-profile/'].some(part => path.includes(part)));
for (const name of readdirSync(root).filter(name => /\.(mjs|json)$/.test(name))) paths.push(resolve(root, name));
for (const name of ['subject.json', 'candidate-build.json', 'helper-build.json', 'candidate-binary-identity.json',
  'build-environment.json', 'toolchain.json', 'setup-archives.json', 'guest-environment.json',
  'predecessor-inputs.json', 'setup-exclusions.json']) paths.push(resolve(directory, name));
const build = JSON.parse(readFileSync(resolve(directory, 'candidate-build.json')));
paths.push(build.binary);
for (const path of Object.keys(build.before)) paths.push(resolve(path));
for (const path of Object.values(JSON.parse(readFileSync(resolve(directory, 'subject.json'))).replacements)) paths.push(resolve(directory, path));
paths.push(resolve(root, '../custom-permission-entry-recorder/snapshot.mjs'));
paths.push(resolve(root, '../custom-permission-entry-recorder/check.mjs'));
const inputs = Object.fromEntries([...new Set(paths)].sort().map(path =>
  [relative(directory, path), createHash('sha256').update(readFileSync(path)).digest('hex')]));
if (phase === 'after') assert.deepEqual(inputs, JSON.parse(readFileSync(resolve(directory, 'measurement-before.json'))).inputs);
const output = resolve(directory, 'measurement-' + phase + '.json');
assert(!existsSync(output));
writeFileSync(output, JSON.stringify({ time: new Date().toISOString(), arm, inputs }, null, 2) + '\n');
console.log(arm + ' ' + phase + ': ' + Object.keys(inputs).length + ' unchanged input identities');
