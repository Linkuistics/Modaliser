import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const directory = 'docs/research/custom-activation-evidence';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const read = name => JSON.parse(readFileSync(join(directory, name), 'utf8'));
const lines = name => readFileSync(join(directory, name), 'utf8').trim().split('\n').map(JSON.parse);
function digest(root) {
  const result = {};
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const path = join(root, entry.name);
    if (entry.isDirectory()) Object.assign(result, digest(path));
    else if (entry.name !== 'verification.json') result[path] = hash(readFileSync(path));
  }
  return result;
}
const frozen = digest(directory);
const evidence = {
  hostBefore: read('before-host.json'), hostAfter: read('after-host.json'),
  guestBefore: read('before-guest.json'), guestAfter: read('after-guest.json'),
  agent: lines('agent-context.jsonl'), extension: lines('extension-context.jsonl'),
  modaliser: lines('modaliser-context.jsonl'),
  trials: [read('overlay-trial.json'), read('overlay-repeat-trial.json')],
  processes: read('processes-and-os.json'),
  actions: lines('actions.jsonl'),
};
const agentCommand = '/tmp/k53-native-trust --owned-guest >> /tmp/k53-agent-context.jsonl';
// Evidence correlation only: host/guest wall clocks and key dispatch are not synchronous.
// This is neither a measured clock-skew bound nor a production activation deadline.
const correlationAllowanceMs = 1000;

function successfulActions(e, prefix, side) {
  const candidates = e.actions.filter(row => Array.isArray(row.args)
    && prefix.every((part, index) => row.args[index] === part));
  const matches = [];
  for (const row of candidates) {
    assert.deepEqual(row.args, [...prefix, '--vm', 'custom-activation-k53', '--json'],
      'foreign launcher route');
    const started = Date.parse(row.started);
    const ended = Date.parse(row.ended);
    assert(Number.isFinite(started) && Number.isFinite(ended) && started <= ended,
      'invalid launcher interval');
    if (row.error !== undefined || row.status !== 0) continue;
    const response = JSON.parse(row.stdout);
    if (response.ok !== true || response.timed_out === true
      || (response.exit_code !== undefined && response.exit_code !== 0)) continue;
    assert.equal(row.stderr, '', 'launcher stderr');
    if (prefix[0] === 'file') {
      assert.equal(response.command, agentCommand, 'different agent command');
      assert.equal(response.exit_code, 0, 'missing agent exit outcome');
      assert.equal(response.timed_out, false, 'missing agent timeout outcome');
      assert.equal(response.stderr, '', 'agent launcher stderr');
    } else {
      assert.equal(response.key, prefix[2], 'different input key');
      assert.deepEqual(response.modifiers, [], 'unexpected input modifiers');
    }
    matches.push({ started, ended });
  }
  assert.equal(matches.length, 2, `missing successful ${side} launchers`);
  return matches;
}

function check(e) {
  assert.deepEqual(e.hostBefore.files, e.hostAfter.files, 'host byte drift');
  assert.deepEqual(e.guestBefore.files, e.guestAfter.files, 'guest byte drift');
  assert.equal(e.hostBefore.files['/tmp/k53-native-trust'],
    e.guestBefore.files['/tmp/k53-native-trust'], 'different helper bytes');
  assert.equal(e.processes.exit_code, 0, 'process reading failed');
  assert.equal(e.processes.timed_out, false, 'process reading timed out');
  const processes = e.processes.stdout.split('\n').map(line => line.trim().match(/^(\d+)\s+(\d+)\s+(.+)$/))
    .filter(Boolean).map(match => ({ pid: Number(match[1]), parent: Number(match[2]), command: match[3] }));
  const code = processes.find(row => row.command === '/Applications/Visual Studio Code.app/Contents/MacOS/Code');
  const app = processes.find(row => row.command === '/Applications/Modaliser.app/Contents/MacOS/Modaliser');
  const plugin = processes.find(row => row.command.endsWith('/Code Helper (Plugin)'));
  assert(code && app && plugin, 'missing process identity');
  assert.equal(app.parent, 1, 'Modaliser not launched independently');
  assert.equal(plugin.parent, code.pid, 'foreign extension host');
  const actions = {
    agent: successfulActions(e, ['file', 'exec', agentCommand, '--timeout', '5'], 'agent'),
    extension: successfulActions(e, ['input', 'key', 'f12'], 'extension'),
    modaliser: successfulActions(e, ['input', 'key', 'h'], 'modaliser'),
  };
  const samples = [];
  for (const [side, rows] of Object.entries({ agent: e.agent, extension: e.extension, modaliser: e.modaliser })) {
    assert.equal(rows.length, 2, `missing ${side} repeat`);
    for (let i = 0; i < rows.length; i++) {
      const envelope = rows[i];
      if (side === 'extension') {
        assert.equal(envelope.error, null, 'extension helper failed');
        assert.equal(envelope.stderr, '', 'extension helper stderr');
        assert.equal(envelope.peer, rows[0].peer, 'peer changed');
      }
      const row = side === 'extension' ? JSON.parse(envelope.stdout) : envelope;
      assert.equal(row.codePid, code.pid, 'foreign Code target');
      assert.equal(row.trusted, side !== 'extension', 'unexpected trust result');
      assert.equal(row.roleError, side === 'extension' ? -25211 : 0, 'unexpected native read result');
      assert.equal(row.role, side === 'extension' ? '' : 'AXApplication', 'unexpected native role');
      assert(row.time * 1000 >= e.guestBefore.time && row.time * 1000 <= e.guestAfter.time,
        'sample outside frozen byte interval');
      const action = actions[side][i];
      assert(row.time * 1000 >= action.started - correlationAllowanceMs
        && row.time * 1000 <= action.ended + correlationAllowanceMs, 'sample/action correlation');
      if (side === 'agent') {
        assert(Number.isInteger(row.parentPid) && row.parentPid > 0
          && ![code.pid, plugin.pid, app.pid].includes(row.parentPid),
        'agent parent contradicts launcher route');
      }
      if (side === 'extension') {
        assert.equal(row.parentPid, plugin.pid, 'wrong extension parent');
        assert(envelope.started <= row.time * 1000 && row.time * 1000 <= envelope.ended,
          'extension completion bracket');
      }
      if (side === 'modaliser') {
        assert.equal(row.parentPid, app.pid, 'wrong Modaliser parent');
        assert.equal(e.trials[i].key, 'h', 'wrong overlay key');
        assert(e.trials[i].started <= action.started && action.ended <= e.trials[i].ended,
          'overlay action bracket');
        assert(e.trials[i].started <= row.time * 1000 && row.time * 1000 <= e.trials[i].ended,
          'overlay action bracket');
      }
      samples.push({ side, repeat: i + 1, pid: row.pid, roleError: row.roleError,
        launcher: action, sampleTimeMs: row.time * 1000 });
    }
  }
  assert.equal(new Set(samples.map(row => row.pid)).size, samples.length, 'reused native sample');
  return samples;
}

const samples = check(evidence);
for (const name of ['native-trust.swift', 'prepare.mjs', 'inventory.mjs', 'drive.mjs']) {
  const path = `${directory}/${name}`;
  assert.equal(hash(readFileSync(path)), evidence.hostBefore.files[path], `changed source ${name}`);
}
for (const [name, remote] of [
  ['extension.js', '/tmp/k41-extensions/antony.modaliser-companion-dev/out/src/extension.js'],
  ['package.json', '/tmp/k41-extensions/antony.modaliser-companion-dev/package.json'],
  ['settings.json', '/tmp/k41-profile/User/settings.json'],
  ['config.scm', '/Users/admin/.config/modaliser/config.scm'],
]) {
  const expected = hash(readFileSync(`${directory}/fixture/${name}`));
  assert.equal(expected, evidence.hostBefore.files[`/tmp/k53-context/${name}`], `different generated ${name}`);
  assert.equal(expected, evidence.guestBefore.files[remote], `different installed ${name}`);
}
let unchangedCompanionFiles = 0;
for (const [path, expected] of Object.entries(evidence.hostBefore.files)) {
  const root = '/tmp/modaliser-k41/payload/companion/';
  if (!path.startsWith(root)) continue;
  const suffix = path.slice(root.length);
  if (['package.json', 'out/src/extension.js'].includes(suffix)) continue;
  assert.equal(expected, evidence.guestBefore.files[`/tmp/k41-extensions/antony.modaliser-companion-dev/${suffix}`],
    `unexpected companion change ${suffix}`);
  unchangedCompanionFiles++;
}
for (const [name, path] of [['extension.js', 'out/src/extension.js'], ['package.json', 'package.json']]) {
  assert.equal(hash(readFileSync(`${directory}/fixture/original-${name}`)),
    evidence.hostBefore.files[`/tmp/modaliser-k41/payload/companion/${path}`], `different original ${name}`);
}
assert.equal(read('code-package.json').version, '1.137.0', 'unexpected Code version');
assert.equal(read('code-product.json').commit, '645f29cc3176500b4b5762ba887cf2a7f0ffdf2c', 'unexpected Code revision');
function alterAgentOutcomes(e, changes) {
  for (const row of e.actions) {
    if (row.args[0] === 'file' && row.args[2] === agentCommand) {
      row.stdout = JSON.stringify({ ...JSON.parse(row.stdout), ...changes });
    }
  }
}
const mutations = [
  ['empty action ledger', e => { e.actions = [{}]; }, /missing successful agent launchers/],
  ['contradictory agent parent', e => {
    e.agent[0].parentPid = JSON.parse(e.extension[0].stdout).parentPid;
  }, /agent parent contradicts launcher route/],
  ['failed agent launcher', e => { alterAgentOutcomes(e, { exit_code: 126 }); },
    /missing successful agent launchers/],
  ['timed-out agent launcher', e => { alterAgentOutcomes(e, { timed_out: true }); },
    /missing successful agent launchers/],
  ['wrong clone', e => {
    const row = e.actions.find(action => action.args[2] === agentCommand);
    row.args[row.args.indexOf('--vm') + 1] = 'foreign-vm';
  }, /foreign launcher route/],
  ['missing overlay action', e => {
    e.actions = e.actions.filter(row => !(row.args[0] === 'input' && row.args[2] === 'h'));
  }, /missing successful modaliser launchers/],
  ['missing companion action', e => {
    e.actions = e.actions.filter(row => !(row.args[0] === 'input' && row.args[2] === 'f12'));
  }, /missing successful extension launchers/],
  ['native read failure', e => { e.modaliser[0].roleError = -25204; }, /unexpected native read result/],
  ['Code trust substitution', e => {
    const row = JSON.parse(e.extension[0].stdout); row.trusted = true; e.extension[0].stdout = JSON.stringify(row);
  }, /unexpected trust result/],
  ['foreign target', e => { e.modaliser[0].codePid++; }, /foreign Code target/],
  ['foreign launcher', e => { e.modaliser[0].parentPid++; }, /wrong Modaliser parent/],
  ['stale action', e => { e.trials[0].started = e.trials[0].ended + 1; }, /overlay action bracket/],
  ['changed bytes', e => { e.guestAfter.files['/tmp/k53-native-trust'] = 'changed'; }, /guest byte drift/],
  ['different helper', e => {
    e.guestBefore.files['/tmp/k53-native-trust'] = 'foreign'; e.guestAfter.files['/tmp/k53-native-trust'] = 'foreign';
  }, /different helper bytes/],
];
for (const [name, mutate, expected] of mutations) {
  const altered = structuredClone(evidence);
  mutate(altered);
  assert.throws(() => check(altered), expected, name);
}
check(evidence);
assert.deepEqual(digest(directory), frozen, 'evidence changed during verification');
console.log(JSON.stringify({ samples, correlationAllowanceMs,
  mutations: mutations.map(([name]) => name), unchangedCompanionFiles,
  hostFiles: Object.keys(evidence.hostBefore.files).length,
  guestFiles: Object.keys(evidence.guestBefore.files).length, verifierSubjects: frozen }, null, 2));
