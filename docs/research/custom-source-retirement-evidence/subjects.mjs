import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const label = process.argv[2];
assert(['before', 'after'].includes(label));
const root = new URL('.', import.meta.url);
const collect = (directory, prefix = '') => readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
  const path = prefix + entry.name;
  if (entry.isDirectory()) return ['inherited', 'fixture'].includes(path) ? collect(new URL(entry.name + '/', directory), path + '/') : [];
  if (!path.startsWith('fixture/') && !/\.(swift|mjs|scm)$/.test(path)) return [];
  if (path === 'verify.mjs') return []; // Offline checker is not an executing subject.
  return [[path, createHash('sha256').update(readFileSync(new URL(entry.name, directory))).digest('hex')]];
});
const inventory = Object.fromEntries(collect(root).sort(([a], [b]) => a.localeCompare(b)));
if (label === 'after') assert.deepEqual(inventory, JSON.parse(readFileSync(new URL('subjects-before.json', root))));
writeFileSync(new URL(`subjects-${label}.json`, root), JSON.stringify(inventory, null, 2) + '\n');
console.log(`${Object.keys(inventory).length} local source and instrument identities${label === 'after' ? ', unchanged' : ''}`);
