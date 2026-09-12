// Generate only the owned guest's diagnostic wiring; production files stay inert.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const stage = '/tmp/k53-context';
mkdirSync(stage, { recursive: true });
const original = readFileSync('/tmp/modaliser-k41/payload/companion/out/src/extension.js', 'utf8');
const needle = 'const registry = new registry_1.TokenRegistry();';
assert.equal(original.split(needle).length, 2);
const injection = `context.subscriptions.push(vscode.commands.registerCommand('fixture.k53.trust', () => {
        const started = Date.now();
        require('node:child_process').execFile('/tmp/k53-native-trust', ['--owned-guest'], (error, stdout, stderr) => {
            require('node:fs').appendFileSync('/tmp/k53-extension-context.jsonl', JSON.stringify({
                started, ended: Date.now(), peer: socketPath, error: error ? String(error) : null, stdout, stderr
            }) + '\\n');
        });
    }));
    `;
writeFileSync(`${stage}/extension.js`, original.replace(needle, injection + needle));
const manifest = JSON.parse(readFileSync('/tmp/modaliser-k41/payload/companion/package.json', 'utf8'));
manifest.contributes ??= {};
manifest.contributes.keybindings = [{ key: 'f12', command: 'fixture.k53.trust' }];
writeFileSync(`${stage}/package.json`, JSON.stringify(manifest, null, 2));
const settings = JSON.parse(readFileSync('docs/research/custom-focus-evidence/settings.json', 'utf8'));
settings['terminal.integrated.commandsToSkipShell'].push('fixture.k53.trust');
writeFileSync(`${stage}/settings.json`, JSON.stringify(settings, null, 2));
const config = readFileSync('/tmp/modaliser-k41/payload/config.scm', 'utf8');
const hook = `(import (modaliser shell))
(define context-original-notify (code:current-vscode-notify-runner))
(code:current-vscode-notify-runner
  (lambda (peer method params)
    (when (string=? method "focus-editor")
      (run-shell "/tmp/k53-native-trust --owned-guest >> /tmp/k53-modaliser-context.jsonl"))
    (context-original-notify peer method params)))

`;
assert.equal(config.split('(modaliser:start!').length, 2);
writeFileSync(`${stage}/config.scm`, config.replace('(modaliser:start!', hook + '(modaliser:start!'));
