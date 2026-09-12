import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { run } from './drive.mjs';

const [stage] = process.argv.slice(2);
if (!['before', 'after'].includes(stage)) throw new Error('Inventory stage must be before or after');
const root = 'docs/research/custom-peer-evidence';
const inherited = JSON.parse(readFileSync('docs/research/custom-native-evidence/before-local.json'));
const locals = [...new Set([...inherited.map(file => file.path),
  ...['drive.mjs', 'capture.mjs', 'inventory.mjs', 'ax-relations.swift'].map(name => `${root}/${name}`),
  'docs/research/custom-native-evidence/before-local.json',
  '/tmp/modaliser-k47-ax-relations', '/tmp/modaliser-k41/webviewEditor.ts',
  '/tmp/modaliser-k47-multiEditorTabsControl.ts', '/tmp/modaliser-k47-editorGroupView.ts',
])];
writeFileSync(`${root}/${stage}-local.json`, JSON.stringify(locals.map(path => ({
  path, sha256: createHash('sha256').update(readFileSync(path)).digest('hex'),
})), null, 2));
const guest = [
  '/tmp/k41-extensions/antony.modaliser-companion-dev',
  '/tmp/k41-extensions/fixture.k41-observer', '/tmp/k41-project', '/tmp/k47-other-project',
  '/tmp/k38-terminal-probe.mjs', '/tmp/k38-read-parts.mjs', '/tmp/k41-read-parts.mjs',
  '/tmp/k41-digest.mjs', '/tmp/k43-runtime.mjs', '/tmp/k45-ax-probe', '/tmp/k47-ax-relations',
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
const destination = `/tmp/k47-inventory-${stage}.json`;
const quote = value => `'${value.replaceAll("'", "'\\''")}'`;
const result = run('file', 'exec', 'exec env ELECTRON_RUN_AS_NODE=1 "/Applications/Visual Studio Code.app/Contents/MacOS/Code" /tmp/k41-digest.mjs ' + [destination, ...guest].map(quote).join(' '), '--timeout', '8');
if (result.exit_code !== 0 || result.timed_out) throw new Error('Inventory launcher did not complete');
run('file', 'download', destination, `${root}/${stage}-guest.json`);
console.log(JSON.stringify({ stage, localFiles: locals.length }));
