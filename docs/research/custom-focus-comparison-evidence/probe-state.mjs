// Owned-guest read-only inventory and evidence capture; no editor calls.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
const root = '/tmp/k41-extensions/antony.modaliser-companion-dev';
const files = [
  '/Applications/Modaliser.app/Contents/MacOS/Modaliser',
  '/Applications/Visual Studio Code.app/Contents/Resources/app/package.json',
  '/Applications/Visual Studio Code.app/Contents/Resources/app/product.json',
  '/tmp/k57-native', '/tmp/k57-node', '/tmp/k43-runtime.mjs', '/tmp/k38-terminal-probe.mjs',
  '/tmp/k57-probe-state.mjs', '/tmp/k57-sample-runner.mjs', '/tmp/k41-project/focus.svg', '/tmp/k41-project/alpha.txt',
  '/tmp/k41-profile/User/settings.json', '/Users/admin/.config/modaliser/config.scm',
  '/tmp/k41-profile/User/keybindings.json',
  `${root}/package.json`, '/tmp/k41-extensions/fixture.k41-observer/observer.cjs',
  '/tmp/k41-extensions/fixture.k41-observer/package.json',
  ...readdirSync(`${root}/out/src`).map(name => `${root}/out/src/${name}`),
];
const sha = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const read = path => existsSync(path) ? readFileSync(path,'utf8') : null;
process.stdout.write(JSON.stringify({time:Date.now(), files:Object.fromEntries(files.sort().map(path => [path,sha(path)])),
  terminal:read('/tmp/k38-terminal-events.jsonl'), tabs:read('/tmp/k41-tabs.json'),
  native:read('/tmp/k57-native.jsonl'), companion:read('/tmp/k57-companion.jsonl'),
  nativeErrors:read('/tmp/k57-native-errors.txt'),
}) + '\n', () => process.exit(0));
