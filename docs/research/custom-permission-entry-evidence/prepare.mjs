// Create an independent subject; never modify a predecessor's frozen inputs.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { copyFileSync, cpSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

const root = new URL('.', import.meta.url);
const source = new URL('../custom-permission-verdict-runtime-evidence/', root);
const inherited = {};
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
for (const entry of readdirSync(source, { withFileTypes: true })) {
  if (!entry.isFile() || !/\.(swift|mjs|scm|cjs)$/.test(entry.name) || entry.name === 'prepare.mjs') continue;
  const target = new URL(entry.name, root);
  assert(!existsSync(target), `refuse to overwrite ${target.pathname}`);
  copyFileSync(new URL(entry.name, source), target);
  inherited[new URL(entry.name, source).pathname] = hash(target);
}
for (const name of ['fixture', 'runtime-sys', 'runtime-profile']) {
  assert(!existsSync(new URL(name, root)));
  cpSync(new URL(name, source), new URL(name, root), { recursive: true, errorOnExist: true });
}
for (const name of ['candidate-build.json', 'helper-build.json', 'build-environment.json', 'setup-archives.json']) {
  copyFileSync(new URL(name, source), new URL(name, root));
  inherited[new URL(name, source).pathname] = hash(new URL(name, root));
}
const subject = JSON.parse(readFileSync(new URL('subject.json', source)));
subject.task = 'custom-native-permission-disagreement-entry-k181';
subject.vm = 'custom-permission-k181';
subject.parent = 'custom-native-permission-verdict-runtime-k179';
subject.helper = 'Real Accessibility Settings off/on actions in the pinned guest.';
subject.setup = 'Signing, grants and setup restarts precede unchanged-process measurement.';
subject.outcome = 'Separate entry-stimulus experiment; copied evidence grants no qualification.';
writeFileSync(new URL('subject.json', root), JSON.stringify(subject, null, 2) + '\n');
writeFileSync(new URL('predecessor-inputs.json', root), JSON.stringify(inherited, null, 2) + '\n');
const drive = new URL('drive.mjs', root);
writeFileSync(drive, readFileSync(drive, 'utf8').replaceAll('custom-permission-k179', 'custom-permission-k181'));
