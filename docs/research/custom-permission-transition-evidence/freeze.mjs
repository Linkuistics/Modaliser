// Declared measurement sources and fixtures, fixed before the final cohort.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
const root = new URL('.', import.meta.url);
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
function inputs() {
  const names = readdirSync(root).filter(name => /\.(swift|ts|mjs|scm)$/.test(name));
  const nested = directory => readdirSync(new URL(directory, root), { withFileTypes: true }).flatMap(entry =>
    entry.isDirectory() ? nested(directory + entry.name + '/') : [directory + entry.name]);
  names.push(...nested('runtime-sys/'));
  for (const name of readdirSync(new URL('fixture/', root))) names.push('fixture/' + name);
  for (const name of readdirSync(new URL('diagnostic-source/', root))) names.push('diagnostic-source/' + name);
  names.push('subject.json', 'environment.json', 'annotated-build.json', 'passive-build.json',
    'annotated-binary-identity.json', 'passive-binary-identity.json');
  names.push('../custom-native-host-evidence/HostAdmission.swift',
    '../custom-focus-lifetime-evidence/FocusCallbackRoute.swift',
    '../custom-permission-revocation-evidence/FocusExperiment.swift');
  for (const name of ['BindingObservation', 'SourceWire', 'SwiftCarrier', 'ImageObservation', 'ImageWire', 'ImagePreparation', 'LifetimeProbe']) names.push('../custom-permission-revocation-evidence/' + name + '.swift');
  for (const name of ['KeyboardCapture', 'KeyboardLibrary', 'KeyboardHandlerRegistry', 'KeyboardPermissionGate', 'InputProbe']) names.push('../custom-permission-input-evidence/' + name + '.swift');
  names.push('../custom-permission-input-evidence/final-before-identity.txt');
  return Object.fromEntries(names.sort().map(name => [name, hash(new URL(name, root))]));
}
const beforePath = new URL('measurement-before.json', root);
if (process.argv[2] === 'before') {
  assert(!existsSync(beforePath), 'never overwrite a frozen measurement start');
  writeFileSync(beforePath, JSON.stringify({ time: new Date().toISOString(), inputs: inputs() }, null, 2) + '\n');
} else {
  const before = JSON.parse(readFileSync(beforePath));
  const after = { time: new Date().toISOString(), inputs: inputs() };
  assert.deepEqual(after.inputs, before.inputs, 'all declared measurement files unchanged');
  writeFileSync(new URL('measurement-after.json', root), JSON.stringify(after, null, 2) + '\n');
  console.log(Object.keys(after.inputs).length + ' unchanged host measurement inputs');
}
