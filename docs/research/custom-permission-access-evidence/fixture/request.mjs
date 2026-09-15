import net from 'node:net';
import { writeFileSync, renameSync } from 'node:fs';
const [peer, encoded, destination] = process.argv.slice(2);
const message = Buffer.from(encoded, 'base64').toString();
let bytes = '';
const socket = net.createConnection(peer);
socket.setTimeout(2000, () => socket.destroy(new Error('reply did not arrive')));
socket.on('connect', () => socket.write(message + '\n'));
socket.on('data', chunk => {
  bytes += chunk;
  if (bytes.length > 1024 * 1024) socket.destroy(new Error('oversized reply'));
  const end = bytes.indexOf('\n');
  if (end >= 0) {
    const response = bytes.slice(0, end + 1);
    JSON.parse(response);
    if (destination) {
      writeFileSync(destination + '.next', response);
      renameSync(destination + '.next', destination);
    } else process.stdout.write(response);
    socket.destroy();
  }
});
socket.on('error', error => { console.error(error.message); process.exitCode = 1; });
