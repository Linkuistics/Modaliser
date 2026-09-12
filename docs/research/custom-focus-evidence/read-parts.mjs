// Owned-guest read-only sample. A uniquely labelled response file, not the
// process launcher's exit report, proves completion of this socket read.
import { readFileSync, writeFileSync } from 'node:fs';
import { createConnection } from 'node:net';
const sample = process.argv[2];
if (!sample) throw new Error('A unique sample label is required');
const peer = readFileSync('/Users/admin/.config/modaliser/vscode/focused', 'utf8').trim();
const socket = createConnection(peer);
let buffer = '';
socket.setEncoding('utf8');
socket.setTimeout(2000, () => socket.destroy(new Error('parts reply timed out')));
socket.on('connect', () => socket.write('{"jsonrpc":"2.0","id":1,"method":"parts"}\n'));
socket.on('data', chunk => {
  buffer += chunk;
  const end = buffer.indexOf('\n');
  if (end < 0) return;
  const reply = JSON.parse(buffer.slice(0, end));
  if (reply.id !== 1 || !reply.result || reply.result.peer !== peer) {
    throw new Error('Unexpected parts response');
  }
  writeFileSync('/tmp/k41-parts.json', JSON.stringify({ sample, time: Date.now(), reply }, null, 2));
  socket.destroy();
  process.exit(0);
});
socket.on('error', error => { console.error(error.message); process.exit(1); });
