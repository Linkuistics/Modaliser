// Read-only subject inventory. Each run writes a uniquely labelled result;
// the guest process launcher sometimes reports timeout after output completed.
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const [destination, ...subjects] = process.argv.slice(2);
if (!destination || subjects.length === 0) throw new Error('Destination and subjects required');
function inventory(path) {
  const stat = lstatSync(path);
  if (stat.isDirectory()) return readdirSync(path).sort().flatMap(name => inventory(join(path, name)));
  if (!stat.isFile()) throw new Error(`Expected regular file: ${path}`);
  return [{ path, sha256: createHash('sha256').update(readFileSync(path)).digest('hex') }];
}
writeFileSync(destination, JSON.stringify({ destination, time: Date.now(), files: subjects.flatMap(inventory) }, null, 2));
process.exit(0);
