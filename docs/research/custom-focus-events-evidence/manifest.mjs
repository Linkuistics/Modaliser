import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const here = resolve('docs/research/custom-focus-events-evidence');
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const files = Object.fromEntries(readdirSync(here).filter(name => name !== 'manifest.json').sort().map(name => [name, hash(resolve(here, name))]));
const prerequisites = Object.fromEntries([
  '/tmp/modaliser-k22/apps.tgz',
  '/tmp/modaliser-k41/payload.tgz',
  'docs/research/custom-native-host-evidence/HostAdmission.swift',
].map(path => [path, hash(path)]));
writeFileSync(resolve(here, 'manifest.json'), JSON.stringify({ algorithm: 'sha256', files, prerequisites }, null, 2) + '\n');
console.log(`${Object.keys(files).length} evidence files identified`);
