// Temporary source injection builds an experiment only. Original source bytes
// are restored even on compiler failure; generated paths are never overwritten.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve, relative } from 'node:path';
const repo = process.cwd();
const here = resolve('docs/research/custom-permission-feedback-evidence');
const variant = process.argv[2];
assert(['final', 'inherited'].includes(variant));
const sourceDirectory = variant === 'inherited' ? resolve(here, 'inherited') : here;
const experimentSource = 'FocusExperiment.swift';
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
const generated = ['K159HostAdmission.swift', 'K159FocusExperiment.swift', 'K159FocusCallbackRoute.swift', 'K159BindingObservation.swift', 'K159SourceWire.swift', 'K159SwiftCarrier.swift', 'K159ImageObservation.swift', 'K159ImageWire.swift', 'K159ImagePreparation.swift', 'K159LifetimeProbe.swift'].map(name => resolve('Sources/Modaliser', name));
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
  cpSync(resolve(sourceDirectory, experimentSource), generated[1]);
  cpSync('docs/research/custom-focus-lifetime-evidence/FocusCallbackRoute.swift', generated[2]);
  cpSync(resolve(sourceDirectory, 'BindingObservation.swift'), generated[3]);
  cpSync(resolve(sourceDirectory, 'SourceWire.swift'), generated[4]);
  cpSync(resolve(sourceDirectory, 'SwiftCarrier.swift'), generated[5]);
  for (const [i, name] of ['ImageObservation.swift', 'ImageWire.swift', 'ImagePreparation.swift'].entries()) cpSync(resolve(sourceDirectory, name), generated[6 + i]);
  cpSync(resolve(sourceDirectory, 'LifetimeProbe.swift'), generated[9]);
  during = inventory();
  const result = spawnSync('swift', ['build', '-c', 'debug'], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  status = result.status;
  writeFileSync(resolve(here, `${variant}-build.log`), result.stdout + result.stderr);
  assert.deepEqual(inventory(), during, 'compilation inputs changed during build');
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const directory = `/tmp/modaliser-k159-${variant}`;
  mkdirSync(directory, { recursive: true });
  cpSync('.build/debug/Modaliser', resolve(directory, 'Modaliser'));
  writeFileSync(resolve(here, `${variant}-build.json`), JSON.stringify({
    variant, status, before, during, binary: resolve(directory, 'Modaliser'),
    binarySHA256: hash(readFileSync(resolve(directory, 'Modaliser'))),
    routeSHA256: hash(readFileSync('docs/research/custom-focus-lifetime-evidence/FocusCallbackRoute.swift')),
    experimentSource, experimentSHA256: hash(readFileSync(resolve(sourceDirectory, experimentSource))),
  }, null, 2) + '\n');
  console.log(resolve(directory, 'Modaliser'));
} finally {
  assert.equal(hash(readFileSync(enginePath)), hash(engine), 'refuse to overwrite a concurrent engine edit');
  writeFileSync(enginePath, original);
  for (const path of generated) rmSync(path);
  assert.deepEqual(inventory(), before, 'original inputs must be restored');
}
