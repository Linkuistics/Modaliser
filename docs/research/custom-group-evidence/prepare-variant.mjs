// Reconstruct the diagnostic from the unchanged compiled companion.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

const original = readFileSync('vscode-extension/out/src/extension.js', 'utf8');
const needle = 'const registry = new registry_1.TokenRegistry();';
assert.equal(original.split(needle).length, 2);
writeFileSync('/tmp/k51-extension.js', original.replace(needle,
  'require("/tmp/k51-marker.cjs").install(vscode, context, socketPath);\n    ' + needle));
const manifest = JSON.parse(readFileSync('vscode-extension/package.json', 'utf8'));
manifest.contributes.keybindings = [{
  key: 'ctrl+alt+g', command: 'fixture.k51.capture',
}, ...['image','split','reorder','down','hide','auxiliary'].map((name, index) => ({
  key: `ctrl+alt+${index+1}`, command: `fixture.k51.${name}`,
}))];
writeFileSync('/tmp/k51-package.json', JSON.stringify(manifest, null, 2));
