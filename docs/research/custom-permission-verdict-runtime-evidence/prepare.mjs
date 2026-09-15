// Copy the retained coordination subject into a separate runtime cohort.
import assert from 'node:assert/strict';
import { copyFileSync, cpSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const root = new URL('.', import.meta.url);
const source = new URL('../custom-permission-access-evidence/', root);
const inherited = {};
for (const entry of readdirSync(source, { withFileTypes: true })) {
  if (!entry.isFile() || !/\.(swift|mjs|scm|cjs)$/.test(entry.name)) continue;
  assert(!existsSync(new URL(entry.name, root)));
  copyFileSync(new URL(entry.name, source), new URL(entry.name, root));
  inherited[entry.name] = createHash('sha256').update(readFileSync(new URL(entry.name, source))).digest('hex');
}
for (const name of ['fixture', 'runtime-sys', 'runtime-profile']) cpSync(new URL(name, source), new URL(name, root), { recursive: true, errorOnExist: true });
for (const name of ['candidate-build.json', 'helper-build.json', 'build-environment.json', 'setup-archives.json', 'review.json']) copyFileSync(new URL(name, source), new URL(name, root));
const subject = JSON.parse(readFileSync(new URL('subject.json', source)));
subject.task = 'custom-native-permission-runtime-qualification-k174';
subject.vm = 'custom-permission-k174';
subject.parent = 'custom-native-permission-authority-k172';
subject.candidateParent = 'custom-native-permission-coordination-k173';
subject.setup = 'Fresh owned guest; setup precedes each declared immutable interval.';
subject.outcome = 'Runtime qualification in progress; no acceptance inferred from inherited files.';
writeFileSync(new URL('subject.json', root), JSON.stringify(subject, null, 2) + '\n');
writeFileSync(new URL('inherited-source.json', root), JSON.stringify(inherited, null, 2) + '\n');
const drive = new URL('drive.mjs', root);
writeFileSync(drive, readFileSync(drive, 'utf8').replaceAll('custom-permission-k172', 'custom-permission-k174'));
