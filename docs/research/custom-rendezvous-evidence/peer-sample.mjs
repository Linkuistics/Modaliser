// Read-only guest diagnostic: request each recorded peer directly, never redirect.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createConnection } from 'node:net';

const [label, output] = process.argv.slice(2);
if (!label || !output) throw new Error('Expected label and output path');
function parts(peer, id) {
  return new Promise((resolve) => {
    let done = false;
    let buffer = '';
    const client = createConnection(peer);
    const finish = value => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      client.destroy();
      resolve(value);
    };
    const timer = setTimeout(() => finish({ error: 'observation timeout' }), 2000);
    client.on('connect', () => client.write(JSON.stringify({ id, method: 'parts' }) + '\n'));
    client.on('error', error => finish({ error: String(error) }));
    client.on('end', () => finish({ error: 'ended without a complete reply' }));
    client.on('data', data => {
      buffer += data;
      if (buffer.length > 1048576) return finish({ error: 'reply bound' });
      if (!buffer.includes('\n')) return;
      try {
        const reply = JSON.parse(buffer.slice(0, buffer.indexOf('\n')));
        finish(reply.id === id ? { reply } : { error: 'wrong reply id' });
      } catch (error) { finish({ error: String(error) }); }
    });
  });
}
const peers = [];
for (const file of readdirSync('/tmp').filter(name => /^k49-marker-.*\.json$/.test(name)).sort()) {
  const marker = JSON.parse(readFileSync(`/tmp/${file}`, 'utf8'));
  peers.push({ marker, ...await parts(marker.peer, `${label}-${file}`) });
}
writeFileSync(output, JSON.stringify({ label, time: Date.now(), peers }, null, 2));
