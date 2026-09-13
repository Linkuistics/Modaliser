import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const here = 'docs/research/custom-source-binding-evidence';
const stage = '/tmp/modaliser-k133-companion-final';
mkdirSync(stage);
cpSync('vscode-extension/src', stage + '/src', { recursive: true });
cpSync(here + '/peer.ts', stage + '/src/sourceBinding.ts');
for (const name of ['tsconfig.json', 'package.json', 'README.md']) cpSync('vscode-extension/' + name, stage + '/' + name);
symlinkSync(resolve('vscode-extension/node_modules'), stage + '/node_modules');
function change(name, from, to) {
  const path = stage + '/src/' + name;
  const source = readFileSync(path, 'utf8');
  assert.equal(source.split(from).length, 2, name + ' exact patch');
  writeFileSync(path, source.replace(from, to));
}
change('extension.ts', 'const listener = createServer(env, registry);',
  'const listener = createServer(env, registry, sourceBinding(vscode, context));');
change('extension.ts', 'import * as vscode from "vscode";',
  'import * as vscode from "vscode";\nimport { sourceBinding } from "./sourceBinding";');
change('server.ts', 'registry: TokenRegistry): net.Server', 'registry: TokenRegistry, binding?: (line: string, socket: net.Socket) => boolean): net.Server');
change('server.ts', '      void dispatch(env, registry, line).then(',
  '      if (binding?.(line, socket)) return;\n      void dispatch(env, registry, line).then(');
const result = spawnSync(process.execPath, ['vscode-extension/node_modules/typescript/bin/tsc', '-p', stage], { encoding: 'utf8' });
writeFileSync(here + '/companion-build.log', result.stdout + result.stderr);
assert.equal(result.status, 0, result.stdout + result.stderr);
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const inputs = Object.fromEntries(readdirSync(stage + '/src').sort().map(name => [name, hash(stage + '/src/' + name)]));
const output = Object.fromEntries(readdirSync(stage + '/out/src').sort().map(name => [name, hash(stage + '/out/src/' + name)]));
writeFileSync(here + '/companion-build.json', JSON.stringify({ stage, inputs, output }, null, 2) + '\n');
console.log('Actual companion source compiled with the source-binding hook.');
