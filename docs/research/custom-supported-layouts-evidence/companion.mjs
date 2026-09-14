import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { prepare } from '../custom-native-completion-evidence/prepare.mjs';
const here = 'docs/research/custom-supported-layouts-evidence';
const variant = process.argv[2] ?? 'final-causal';
const peers = { 'detached-layout': 'peer-detached.ts', 'joined-layout': 'peer-joined-open.ts', sealed: 'peer-sealed.ts', 'final-causal': 'peer.ts' };
assert(Object.hasOwn(peers, variant));
const stage = '/tmp/modaliser-k149-companion-' + variant;
mkdirSync(stage);
prepare(stage);
const carrierPath = stage + '/carrier.ts';
let carrier = readFileSync(carrierPath, 'utf8');
carrier = carrier.replace('ready: (signal: AbortSignal) => Promise<void>) => Promise<void>;',
  'ready: (signal: AbortSignal) => Promise<void>, key: string) => Promise<void>;');
carrier = carrier.replace('signal => ready(invocation, signal))).catch',
  'signal => ready(invocation, signal), invocation.key)).catch');
assert(carrier.includes('invocation.key)).catch'));

carrier = carrier.replace('export class Wire {', `export const transportEvents: { op: string; key?: string; dropped: boolean }[] = [];
let opening: Wire | undefined;
let dropping: string | undefined;
let remaining = 0;
export function lifetimeFault(action: string): void {
  if (action === "disconnect") opening?.close();
  if (action === "stale-return") opening?.send({ op: "returned", key: "expired-k154" });
  if (action.startsWith("drop-")) {
    dropping = action.slice(5);
    remaining = dropping === "returned" ? 2 : 1;
  }
}
export class Wire {`);
carrier = carrier.replace('    if (this.dead) return;\n    // Small fixed', `    if (this.dead) return;
    if (frame.op === "opened") opening = this;
    const dropped = frame.op === dropping && remaining > 0;
    if (transportEvents.length === 256) transportEvents.shift();
    transportEvents.push({ op: frame.op, ...(frame.key === undefined ? {} : { key: frame.key }), dropped });
    if (dropped) { remaining--; queueMicrotask(() => this.close()); return; }
    // Small fixed`);

writeFileSync(carrierPath, carrier);
// The same retained peer protocol runs on an adjacent, uniquely named socket.
for (const name of ['carrier.ts', 'coordinator.ts']) cpSync(stage + '/' + name, stage + '/src/' + name);
cpSync(here + '/' + peers[variant], stage + '/src/automaticCarrier.ts');
cpSync(variant === 'final-causal' ? here + '/source-binding.ts' : 'docs/research/custom-source-binding-evidence/peer.ts', stage + '/src/sourceBinding.ts');
for (const name of ['tsconfig.json', 'package.json', 'README.md']) cpSync('vscode-extension/' + name, stage + '/' + name);
symlinkSync(resolve('vscode-extension/node_modules'), stage + '/node_modules');
function change(name, from, to) {
  const path = stage + '/src/' + name;
  const source = readFileSync(path, 'utf8');
  assert.equal(source.split(from).length, 2, name + ' exact patch');
  writeFileSync(path, source.replace(from, to));
}
change('extension.ts', 'const listener = createServer(env, registry);',
  'const sourceHook = sourceBinding(vscode, context);\n  const carrierControl = installCarrier(vscode, context, env, registry);\n  const listener = createServer(env, registry, (line, socket) => sourceHook(line, socket) || carrierControl(line, socket));');
change('extension.ts', 'import * as vscode from "vscode";',
  'import * as vscode from "vscode";\nimport { sourceBinding } from "./sourceBinding";\nimport { installCarrier } from "./automaticCarrier";');
change('server.ts', 'registry: TokenRegistry): net.Server', 'registry: TokenRegistry, binding?: (line: string, socket: net.Socket) => boolean): net.Server');
change('server.ts', '      void dispatch(env, registry, line).then(',
  '      if (binding?.(line, socket)) return;\n      void dispatch(env, registry, line).then(');
const result = spawnSync(process.execPath, ['vscode-extension/node_modules/typescript/bin/tsc', '-p', stage], { encoding: 'utf8' });
writeFileSync(here + '/' + variant + '-companion-build.log', result.stdout + result.stderr);
assert.equal(result.status, 0, result.stdout + result.stderr);
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const inputs = Object.fromEntries(readdirSync(stage + '/src').sort().map(name => [name, hash(stage + '/src/' + name)]));
const output = Object.fromEntries(readdirSync(stage + '/out/src').sort().map(name => [name, hash(stage + '/out/src/' + name)]));
writeFileSync(here + '/' + variant + '-companion-build.json', JSON.stringify({ stage, inputs, output }, null, 2) + '\n');
console.log('Compiled the actual companion with automatic source and ordinary editor carrier.');
