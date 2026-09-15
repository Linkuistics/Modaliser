// One frozen set per preliminary/final interval. Output receipts are not inputs.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = dirname(fileURLToPath(import.meta.url));
const [arm, phase, interval = 'measurement'] = process.argv.slice(2);
assert(['procedure', 'history'].includes(arm));
assert(['before', 'after'].includes(phase));
assert(['preliminary', 'measurement'].includes(interval));
const directory = resolve(root, arm);
const walk = path => readdirSync(path, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? walk(resolve(path, entry.name)) : [resolve(path, entry.name)]);
const paths = walk(directory).filter(path => /\.(mjs|swift|scm)$/.test(path) || ['/fixture/', '/runtime/'].some(part => path.includes(part)));
for (const name of readdirSync(root).filter(name => name.endsWith('.mjs'))) paths.push(resolve(root, name));
paths.push(resolve(root, 'comparison.json'));
for (const name of ['subject.json', 'candidate-build.json', 'initial-build.json', 'helper-build.json', 'build-environment.json', 'toolchain.json', 'setup-archives.json', 'predecessor-inputs.json']) paths.push(resolve(directory, name));
for (const receiptName of ['candidate-build.json', 'initial-build.json']) {
  const receipt = JSON.parse(readFileSync(resolve(directory, receiptName)));
  paths.push(receipt.binary);
  for (const path of Object.keys(receipt.before)) paths.push(resolve(path));
}
const subject = JSON.parse(readFileSync(resolve(directory, 'subject.json')));
for (const path of Object.values(subject.replacements)) paths.push(resolve(directory, path));
const helper = JSON.parse(readFileSync(resolve(directory, 'helper-build.json'))); paths.push(helper.binary);
for (const path of Object.keys(JSON.parse(readFileSync(resolve(directory, 'setup-archives.json'))).archives)) paths.push(path);
for (const name of ['snapshot.mjs', 'check.mjs']) paths.push(resolve(root, '../custom-permission-entry-recorder', name));
paths.push(resolve(root, '../custom-permission-verdict-evidence/witness-oracle.mjs'));
const inputs = Object.fromEntries([...new Set(paths)].sort().map(path => [relative(directory, path), createHash('sha256').update(readFileSync(path)).digest('hex')]));
if (phase === 'after') assert.deepEqual(inputs, JSON.parse(readFileSync(resolve(directory, interval + '-before.json'))).inputs);
const output = resolve(directory, interval + '-' + phase + '.json'); assert(!existsSync(output));
writeFileSync(output, JSON.stringify({ time: new Date().toISOString(), arm, interval, inputs }, null, 2) + '\n');
console.log(arm + ' ' + interval + ' ' + phase + ': ' + Object.keys(inputs).length + ' unchanged inputs');
