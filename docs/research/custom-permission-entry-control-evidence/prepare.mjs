// Assemble immutable comparison copies; never alter predecessor evidence.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const predecessor = resolve(root, '../custom-permission-entry-evidence');
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const copied = {};
for (const [arm, sourceName] of [['rejected', 'custom-permission-authority-evidence'], ['repaired', 'custom-permission-verdict-evidence']]) {
  const directory = resolve(root, arm);
  assert(!existsSync(directory));
  mkdirSync(directory);
  const source = resolve(root, '..', sourceName);
  copied[arm] = {};
  for (const name of readdirSync(predecessor)) {
    if (!/\.(mjs|swift|scm)$/.test(name)) continue;
    const from = resolve(predecessor, name);
    cpSync(from, resolve(directory, name));
    copied[arm][from] = hash(from);
  }
  cpSync(resolve(predecessor, 'fixture'), resolve(directory, 'fixture'), { recursive: true });
  for (const name of readdirSync(source).filter(name => name.endsWith('.swift'))) {
    const from = resolve(source, name);
    cpSync(from, resolve(directory, name));
    copied[arm][from] = hash(from);
  }
  for (const name of ['candidate-build.json']) cpSync(resolve(source, name), resolve(directory, name));
  for (const name of ['setup-archives.json', 'helper-build.json', 'build-environment.json', 'toolchain.json']) {
    cpSync(resolve(predecessor, name), resolve(directory, name));
  }
  const build = JSON.parse(readFileSync(resolve(directory, 'candidate-build.json')));
  assert.equal(hash(build.binary), build.binarySHA256);
  const subject = JSON.parse(readFileSync(resolve(predecessor, 'subject.json')));
  subject.task = 'custom-native-permission-entry-control-k183';
  subject.vm = `custom-permission-k183-${arm}`;
  subject.arm = arm;
  subject.nativeSource = sourceName;
  subject.outcome = 'Unmeasured comparison copy; no native qualification.';
  for (const [key, value] of Object.entries(subject.replacements)) {
    if (value.startsWith('../')) subject.replacements[key] = '../' + value;
    if (arm === 'rejected' && key.includes('K172')) delete subject.replacements[key];
  }
  writeFileSync(resolve(directory, 'subject.json'), JSON.stringify(subject, null, 2) + '\n');
  const drive = readFileSync(resolve(directory, 'drive.mjs'), 'utf8').replaceAll('custom-permission-k181', subject.vm);
  writeFileSync(resolve(directory, 'drive.mjs'), drive);
  const setup = readFileSync(resolve(directory, 'setup.mjs'), 'utf8')
    .replaceAll("'/tmp/modaliser-k178-candidate/Modaliser'", 'build.binary')
    .replaceAll('`/tmp/modaliser-k178-${variant}/Modaliser`', 'build.binary')
    .replace("const variant =", "const build = JSON.parse(readFileSync(new URL('candidate-build.json', import.meta.url)));\nconst variant =");
  writeFileSync(resolve(directory, 'setup.mjs'), setup);
  for (const name of ['snapshot.mjs']) cpSync(resolve(root, '../custom-permission-entry-recorder', name), resolve(directory, name));
  writeFileSync(resolve(directory, 'predecessor-inputs.json'), JSON.stringify(copied[arm], null, 2) + '\n');
  writeFileSync(resolve(directory, 'setup-exclusions.json'), JSON.stringify({ setup: [] }, null, 2) + '\n');
}
console.log('Prepared two source copies and verified retained binaries.');
