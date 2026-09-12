// Freeze every named source/fixture/probe; mutable editor state is not a subject.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { run } from './drive.mjs';
const [stage] = process.argv.slice(2);
if (!/^[a-z-]+$/.test(stage ?? '')) throw new Error('Named inventory stage required');
const directory = fileURLToPath(new URL('.', import.meta.url));
const inherited = JSON.parse(readFileSync(new URL('../custom-focus-evidence/local-before.json', import.meta.url)));
const locals = [...new Set([...inherited.map(file => file.path),
  ...['drive', 'trial', 'inventory'].map(name => `docs/research/custom-native-evidence/${name}.mjs`),
  'docs/research/custom-ready-evidence/runtime.mjs',
  'docs/research/provider-remedy-evidence/ax-probe.swift', '/tmp/modaliser-k34/ax-probe',
  'docs/research/custom-focus-evidence/local-before.json',
  'docs/research/custom-focus-evidence/read-parts.mjs',
  'docs/research/custom-focus-evidence/digest-file.mjs',
  '/tmp/modaliser-k22/apps.tgz', '/tmp/modaliser-k41/payload.tgz',
])];
writeFileSync(`${directory}${stage}-local.json`, JSON.stringify(locals.map(path => ({
  path, sha256: createHash('sha256').update(readFileSync(path)).digest('hex'),
})), null, 2));
const guest = [
  '/tmp/k41-extensions/antony.modaliser-companion-dev/package.json',
  '/tmp/k41-extensions/antony.modaliser-companion-dev/out/src',
  '/tmp/k41-extensions/fixture.k41-observer', '/tmp/k41-project',
  '/tmp/k38-terminal-probe.mjs', '/tmp/k38-read-parts.mjs',
  '/tmp/k41-read-parts.mjs', '/tmp/k41-digest.mjs', '/tmp/k43-runtime.mjs', '/tmp/k45-ax-probe',
  '/tmp/k41-profile/User/settings.json', '/Users/admin/.config/modaliser/config.scm',
  '/Applications/Modaliser.app/Contents/MacOS/Modaliser',
  '/Applications/Modaliser.app/Contents/Info.plist',
  '/Applications/Modaliser.app/Contents/Resources/Modaliser_Modaliser.bundle/Scheme',
  '/Applications/Visual Studio Code.app/Contents/Resources/app/package.json',
  '/Applications/Visual Studio Code.app/Contents/Resources/app/product.json',
  '/Applications/Visual Studio Code.app/Contents/Resources/app/extensions/media-preview',
  '/Applications/Visual Studio Code.app/Contents/Resources/app/out/vs/workbench/workbench.desktop.main.js',
  '/Applications/Visual Studio Code.app/Contents/Resources/app/out/vs/workbench/contrib/webview/browser/pre',
];
const destination = `/tmp/k43-inventory-${stage}.json`;
const quote = value => `'${value.replaceAll("'", "'\\''")}'`;
const command = 'exec env ELECTRON_RUN_AS_NODE=1 "/Applications/Visual Studio Code.app/Contents/MacOS/Code" /tmp/k41-digest.mjs ' + [destination, ...guest].map(quote).join(' ');
let outcome;
try { outcome = run('file', 'exec', command, '--timeout', '5'); }
catch (error) { outcome = { error: String(error) }; }
writeFileSync(`${directory}${stage}-inventory-command.json`, JSON.stringify(outcome, null, 2));
run('file', 'download', destination, `${directory}${stage}-guest.json`);
const reading = JSON.parse(readFileSync(`${directory}${stage}-guest.json`, 'utf8'));
if (reading.destination !== destination || !reading.files.length) throw new Error('Stale inventory');
console.log(JSON.stringify({ stage, localFiles: locals.length, guestFiles: reading.files.length }));
