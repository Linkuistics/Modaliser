import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const [side, output] = process.argv.slice(2);
if (!['host', 'guest'].includes(side) || !output) throw new Error('host|guest OUTPUT');
const files = {};
function tree(root) {
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const path = join(root, entry.name);
    if (entry.isDirectory()) tree(path);
    else add(path);
  }
}
function add(path) {
  files[path] = createHash('sha256').update(readFileSync(path)).digest('hex');
}
if (side === 'host') {
  for (const name of ['native-trust.swift', 'prepare.mjs', 'inventory.mjs', 'drive.mjs']) {
    add(`docs/research/custom-activation-evidence/${name}`);
  }
  tree('/tmp/k53-context');
  tree('/tmp/modaliser-k41/payload/companion');
  for (const path of ['/tmp/k53-native-trust', '/tmp/modaliser-k22/apps.tgz',
    '/tmp/modaliser-k41/payload.tgz', '/tmp/modaliser-k41/payload/config.scm']) add(path);
} else {
  tree('/tmp/k41-extensions');
  for (const path of ['/tmp/k53-native-trust', '/tmp/k53-inventory.mjs',
    '/Users/admin/.config/modaliser/config.scm', '/tmp/k41-profile/User/settings.json',
    '/tmp/k41-project/focus.svg', '/tmp/k41-project/alpha.txt',
    '/Applications/Modaliser.app/Contents/MacOS/Modaliser',
    '/Applications/Visual Studio Code.app/Contents/Resources/app/package.json',
    '/Applications/Visual Studio Code.app/Contents/Resources/app/product.json']) add(path);
}
writeFileSync(output, JSON.stringify({ side, time: Date.now(), files }, null, 2));
