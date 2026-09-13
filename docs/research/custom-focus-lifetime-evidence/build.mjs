// Temporary source injection builds an experiment only. Original source bytes
// are restored even on compiler failure; generated paths are never overwritten.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve, relative } from 'node:path';
const repo = process.cwd();
const here = resolve('docs/research/custom-focus-lifetime-evidence');
const variant = process.argv[2];
assert.equal(variant, 'final');
const experimentSource = variant === 'red' ? 'AppOnlyExperiment.swift' : 'FocusExperiment.swift';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const files = dir => readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
  if (['.git', '.build'].includes(entry.name)) return [];
  const path = resolve(dir, entry.name);
  return entry.isDirectory() ? files(path) : entry.isFile() ? [[relative(repo, path), hash(readFileSync(path))]] : [];
});
const inventory = () => Object.fromEntries([
  ...files(resolve('Sources')), ...files(resolve('.build/checkouts')),
  ...['Package.swift', 'Package.resolved', '.build/workspace-state.json'].map(path => [path, hash(readFileSync(path))]),
].sort(([a], [b]) => a.localeCompare(b)));
const enginePath = resolve('Sources/Modaliser/SchemeEngine.swift');
const original = readFileSync(enginePath);
const generated = ['K129HostAdmission.swift', 'K129FocusExperiment.swift', 'K129FocusCallbackRoute.swift'].map(name => resolve('Sources/Modaliser', name));
for (const path of generated) assert(!existsSync(path), `refuse to overwrite ${path}`);
const registration = '        // Register primitive libraries';
assert.equal(original.toString().split(registration).length, 2);
const engine = original.toString().replace(registration, `        try context.libraries.register(libraryType: FocusEventExperimentLibrary.self)
        try context.environment.import(FocusEventExperimentLibrary.name)
${registration}`);
const before = inventory();
let during;
let status;
try {
  writeFileSync(enginePath, engine);
  cpSync('docs/research/custom-native-host-evidence/HostAdmission.swift', generated[0]);
  cpSync(resolve(here, experimentSource), generated[1]);
  cpSync(resolve(here, 'FocusCallbackRoute.swift'), generated[2]);
  during = inventory();
  const result = spawnSync('swift', ['build', '-c', 'debug'], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  status = result.status;
  writeFileSync(resolve(here, `${variant}-build.log`), result.stdout + result.stderr);
  assert.deepEqual(inventory(), during, 'compilation inputs changed during build');
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const directory = `/tmp/modaliser-k129-${variant}`;
  mkdirSync(directory, { recursive: true });
  cpSync('.build/debug/Modaliser', resolve(directory, 'Modaliser'));
  writeFileSync(resolve(here, `${variant}-build.json`), JSON.stringify({
    variant, status, before, during, binary: resolve(directory, 'Modaliser'),
    binarySHA256: hash(readFileSync(resolve(directory, 'Modaliser'))),
    routeSHA256: hash(readFileSync(resolve(here, 'FocusCallbackRoute.swift'))),
    experimentSource, experimentSHA256: hash(readFileSync(resolve(here, experimentSource))),
  }, null, 2) + '\n');
  console.log(resolve(directory, 'Modaliser'));
} finally {
  assert.equal(hash(readFileSync(enginePath)), hash(engine), 'refuse to overwrite a concurrent engine edit');
  writeFileSync(enginePath, original);
  for (const path of generated) rmSync(path);
  assert.deepEqual(inventory(), before, 'original inputs must be restored');
}
