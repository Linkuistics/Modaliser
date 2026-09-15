import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
const arm = process.argv[2];
assert(['procedure', 'history'].includes(arm));
const interval = process.argv[3];
assert(['preliminary', 'measurement'].includes(interval));
const root = new URL(arm + '/', import.meta.url);
const output = new URL('runtime/' + interval + '/', root);
mkdirSync(output, { recursive: true });
const { run } = await import(new URL('drive.mjs', root));
const record = (name, value) => writeFileSync(new URL(name + '.json', output), JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
const prefix = '/tmp/k185-runtime-' + randomUUID();
record('runtime-copy', run('file', 'exec', `tar -czf ${prefix}-sys.tgz -C /Users/admin/.config/modaliser sys && tar -czf ${prefix}-profile.tgz -C /tmp/k141-profile User/settings.json User/keybindings.json && touch ${prefix}-done`, '--detach', '--timeout', '2'));
let complete = false;
for (let attempt = 0; attempt < 60; attempt++) {
  try { run('file', 'download', prefix + '-done', prefix + '-host-done'); complete = true; break; }
  catch (error) { if (!String(error).includes('no such file')) throw error; }
  await new Promise(resolve => setTimeout(resolve, 500));
}
assert(complete, 'both archive commands must complete before copying');
for (const name of ['sys', 'profile']) {
  const local = prefix + '-host-' + name + '.tgz';
  run('file', 'download', prefix + '-' + name + '.tgz', local);
  const destination = fileURLToPath(new URL(name, output));
  mkdirSync(destination);
  execFileSync('tar', ['-xzf', local, '-C', destination, ...(name === 'sys' ? ['--strip-components=1'] : [])]);
}
const deployed = prefix + '-deployed';
run('file', 'download', '/Applications/Modaliser.app/Contents/MacOS/Modaliser', deployed);
const buildPath = fileURLToPath(new URL(interval === 'preliminary' ? 'initial-build.json' : 'candidate-build.json', root));
const expected = JSON.parse(readFileSync(buildPath));
const identity = execFileSync(process.execPath, [fileURLToPath(new URL('binary-identity.mjs', root)), interval,
  expected.binary, deployed, buildPath], { encoding: 'utf8' });
record('deployed', { ...JSON.parse(identity), time: new Date().toISOString() });
rmSync(deployed);
let metadata;
try { metadata = run('file', 'exec', 'sw_vers; uname -m; /usr/libexec/PlistBuddy -c "Print CFBundleShortVersionString" "/Applications/Visual Studio Code.app/Contents/Info.plist"', '--timeout', '5'); }
catch (error) { if (!error.response?.timed_out) throw error; metadata = error.response; }
record('guest-environment', metadata);
console.log('Retained ' + arm + ' runtime inputs.');
