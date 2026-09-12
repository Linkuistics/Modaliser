// Preserve a reconstructible guest-only extension variant; shipping files are inputs.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

const original = readFileSync('vscode-extension/out/src/extension.js', 'utf8');
const needle = 'const registry = new registry_1.TokenRegistry();';
assert.equal(original.split(needle).length, 2);
writeFileSync('/tmp/k49-extension.js', original.replace(needle,
  'require("/tmp/k49-marker.cjs").install(vscode, context, socketPath);\n    ' + needle));
const manifest = JSON.parse(readFileSync('vscode-extension/package.json', 'utf8'));
manifest.contributes.keybindings = ['hide', 'show', 'renew'].map((name, index) => ({
  key: ['ctrl+alt+h', 'ctrl+alt+s', 'ctrl+alt+r'][index], command: `fixture.k49.${name}`,
}));
writeFileSync('/tmp/k49-package.json', JSON.stringify(manifest, null, 2));
