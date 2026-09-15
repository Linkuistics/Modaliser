// Guest-local observation removes host launch latency from the tested ordering.
// Only this fixture writes the existing control file; it never changes a subject call.
import net from 'node:net';
import { readFileSync, writeFileSync, renameSync } from 'node:fs';
const [stage, peer, id] = process.argv.slice(2);
const destination = `/tmp/k148-trigger-${id}`;
writeFileSync(destination + '-ready', 'ready');
const deadline = Date.now() + 15000;
function peerSnapshot() {
  return new Promise((resolve, reject) => {
    let bytes = '';
    const socket = net.createConnection(peer);
    socket.setTimeout(1000, () => socket.destroy(new Error('peer snapshot timeout')));
    socket.on('connect', () => socket.write(JSON.stringify({ op: 'k141-control', action: 'snapshot' }) + '\n'));
    socket.on('error', reject);
    socket.on('data', chunk => {
      bytes += chunk;
      const end = bytes.indexOf('\n');
      if (end >= 0) { socket.destroy(); resolve(JSON.parse(bytes.slice(0, end))); }
    });
  });
}
while (Date.now() < deadline) {
  const host = JSON.parse(readFileSync('/tmp/k141-events.json'));
  const observed = stage === 'command-held' ? await peerSnapshot() : host.lifetime;
  if (stage === 'command-held' ? observed.commandHeld : observed.held.includes(stage)) {
    const result = { stage, id, time: Date.now(), host, observed };
    writeFileSync(destination + '.json', JSON.stringify(result));
    writeFileSync(destination + '-command', JSON.stringify({ id, op: 'dispose' }));
    renameSync(destination + '-command', '/tmp/k141-command.json');
    process.exit(0);
  }
  await new Promise(resolve => setTimeout(resolve, 10));
}
throw new Error('controlled call never reached its held boundary');
