// Owned guest only: correlate an explicit sample request with its peer replies.
import { readdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs';

const [id, action = 'capture', peer = ''] = process.argv.slice(2);
if (!id || !/^[a-z0-9-]+$/.test(id)) throw Error('Invalid diagnostic request ID');
writeFileSync('/tmp/k51-request.tmp', JSON.stringify({id, action, peer}));
renameSync('/tmp/k51-request.tmp', '/tmp/k51-request.json');
const deadline = Date.now() + 3000;
let found;
while (Date.now() < deadline) {
  const rows = readdirSync('/tmp').filter(x => /^k51-public-.*\.json$/.test(x))
    .flatMap(x => { try { return [JSON.parse(readFileSync(`/tmp/${x}`, 'utf8'))]; } catch { return []; } })
    .filter(row => row.requestId === id);
  found = rows.find(row => peer ? row.peer === peer : row.focused);
  if (found) break;
  await new Promise(resolve => setTimeout(resolve, 20));
}
if (!found) throw Error(`No matching public response for ${id}`);
process.stdout.write(JSON.stringify(found));
