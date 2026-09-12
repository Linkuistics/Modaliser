import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const [location, destination] = process.argv.slice(2);
if (!['host', 'guest'].includes(location) || !destination) throw Error('Expected host|guest and destination');
const source = 'docs/research/custom-group-evidence';
const extension = '/tmp/k41-extensions/antony.modaliser-companion-dev';
const code = '/Applications/Visual Studio Code.app/Contents';
const paths = location === 'host' ? [
  ...readdirSync('vscode-extension/src').map(name => `vscode-extension/src/${name}`),
  ...readdirSync('vscode-extension/out/src').map(name => `vscode-extension/out/src/${name}`),
  ...['drive.mjs', 'marker.cjs', 'prepare-variant.mjs', 'sample.mjs', 'capture.mjs', 'inventory.mjs', 'source-identities.json'].map(name => `${source}/${name}`),
  ...JSON.parse(readFileSync(`${source}/source-identities.json`)).map(row => row.path),
  'vscode-extension/package.json',
  'docs/research/custom-peer-evidence/ax-relations.swift',
  '/tmp/k49-ax-relations', '/tmp/k51-extension.js', '/tmp/k51-package.json',
  '/tmp/modaliser-k22/apps.tgz', '/tmp/modaliser-k41/payload.tgz',
] : [
  ...readdirSync(`${extension}/out/src`).map(name => `${extension}/out/src/${name}`),
  `${extension}/package.json`, '/tmp/k51-marker.cjs', '/tmp/k51-sample.mjs',
  '/tmp/k51-ax-relations', '/tmp/k51-inventory.mjs', '/tmp/k45-ax-probe',
  '/tmp/k41-extensions/fixture.k41-observer/observer.cjs',
  '/tmp/k41-extensions/fixture.k41-observer/package.json',
  '/tmp/k41-profile/User/settings.json', '/tmp/k41-project/focus.svg', '/tmp/k41-project/alpha.txt',
  `${code}/MacOS/Code`, `${code}/Resources/app/package.json`, `${code}/Resources/app/product.json`,
  `${code}/Resources/app/out/vs/workbench/workbench.desktop.main.js`,
];
writeFileSync(destination, JSON.stringify(paths.sort().map(path => ({
  path, sha256: createHash('sha256').update(readFileSync(path)).digest('hex'),
})), null, 2));
