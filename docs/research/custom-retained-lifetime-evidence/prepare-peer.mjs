// Instrument the retained real companion at command return and transport seams.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
const here = 'docs/research/custom-retained-lifetime-evidence';
let peer = readFileSync('docs/research/custom-image-composition-evidence/peer.ts', 'utf8');
function replace(from, to) {
  assert.equal(peer.split(from).length, 2, 'exact peer site');
  peer = peer.replace(from, to);
}
replace('import { createPeer } from "./carrier";', 'import { createPeer, lifetimeFault, transportEvents } from "./carrier";');
replace('  let sequence = 0;', '  let sequence = 0;\n  let holdCommand = false;\n  let releaseCommand: (() => void) | undefined;');
replace('      record("workbench-return", command);', `      record("workbench-return", command);
      if (holdCommand) {
        holdCommand = false;
        record("command-held", command);
        await new Promise<void>(resolve => { releaseCommand = resolve; });
        releaseCommand = undefined;
      }
      record("command-return", command);`);
replace('      socket.end(JSON.stringify({ sequence, events, image: image?.key ?? null }) + "\\n");', `      if ("action" in request && typeof request.action === "string") {
        if (request.action === "hold-command") holdCommand = true;
        else if (request.action === "release-command") releaseCommand?.();
        else lifetimeFault(request.action);
      }
      socket.end(JSON.stringify({ sequence, events, image: image?.key ?? null, transportEvents,
        commandHeld: releaseCommand !== undefined }) + "\\n");`);
writeFileSync(here + '/peer.ts', peer);
let script = readFileSync('docs/research/custom-image-composition-evidence/companion.mjs', 'utf8')
  .replaceAll('custom-image-composition-evidence', 'custom-retained-lifetime-evidence')
  .replaceAll('modaliser-k141-companion-reviewed', 'modaliser-k148-companion');
const injection = `
carrier = carrier.replace('export class Wire {', \`export const transportEvents: { op: string; key?: string; dropped: boolean }[] = [];
let opening: Wire | undefined;
let dropping: string | undefined;
let remaining = 0;
export function lifetimeFault(action: string): void {
  if (action === "disconnect") opening?.close();
  if (action.startsWith("drop-")) {
    dropping = action.slice(5);
    remaining = dropping === "returned" ? 2 : 1;
  }
}
export class Wire {\`);
carrier = carrier.replace('    if (this.dead) return;\\n    // Small fixed', \`    if (this.dead) return;
    if (frame.op === "opened") opening = this;
    const dropped = frame.op === dropping && remaining > 0;
    if (transportEvents.length === 256) transportEvents.shift();
    transportEvents.push({ op: frame.op, ...(frame.key === undefined ? {} : { key: frame.key }), dropped });
    if (dropped) { remaining--; queueMicrotask(() => this.close()); return; }
    // Small fixed\`);
`;
script = script.replace('writeFileSync(carrierPath, carrier);', injection + '\nwriteFileSync(carrierPath, carrier);');
writeFileSync(here + '/companion.mjs', script);
