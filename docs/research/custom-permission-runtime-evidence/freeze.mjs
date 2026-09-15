import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('.', import.meta.url));
const phase = process.argv[2];
assert(['before', 'after'].includes(phase));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(resolve(dir, e.name)) : [resolve(dir, e.name)]);
const paths = walk(root).filter(path => /\.(mjs|swift|scm)$/.test(path) || path.includes('/fixture/') || path.includes('/runtime-sys/') || path.includes('/runtime-profile/'));
for (const name of ['subject.json', 'candidate-build.json', 'helper-build.json', 'candidate-binary-identity.json',
  'build-environment.json', 'setup-archives.json', 'guest-environment.json', 'review.json',
  'inherited-source.json', 'menu-target.json', 'inherited-verification.json', 'runtime-review.json']) paths.push(resolve(root, name));
for (const path of Object.keys(JSON.parse(readFileSync(resolve(root, 'candidate-build.json'))).before)) paths.push(resolve(path));
for (const path of Object.values(JSON.parse(readFileSync(resolve(root, 'subject.json'))).replacements)) paths.push(resolve(root, path));
const inputs = Object.fromEntries([...new Set(paths)].sort().map(path => [relative(root, path), hash(readFileSync(path))]));
if (phase === 'after') assert.deepEqual(inputs, JSON.parse(readFileSync(resolve(root, 'measurement-before.json'))).inputs);
const output = resolve(root, 'measurement-' + phase + '.json');
assert(!existsSync(output), 'never overwrite a measurement freeze');
writeFileSync(output, JSON.stringify({ time: new Date().toISOString(), inputs }, null, 2) + '\n');
console.log(phase + ': ' + Object.keys(inputs).length + ' complete host inputs');
