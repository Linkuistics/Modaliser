// Offline verification of the frozen consent comparison. No guest actions.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { checkEdge, loadEdge, counterexamples } from './check.mjs';
const root = new URL('.', import.meta.url);
const read = name => JSON.parse(readFileSync(new URL(name, root)));
const text = name => readFileSync(new URL(name, root), 'utf8');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const actions = text('actions.jsonl').trim().split('\n').map(JSON.parse);
function identity(group, summary, evidence) {
  const inventory = text(group + '-before-identity.txt');
  assert.equal(inventory, text(group + '-after-identity.txt'));
  const rows = inventory.trim().split('\n');
  assert.equal(rows.filter(row => row.includes('/.config/modaliser/sys/')).length, 93);
  const guest = Object.fromEntries(rows.map(row => { const [digest, path] = row.split('  '); return [path, digest]; }));
  const fixtures = {
    '/tmp/k141-runtime.mjs': 'fixture/runtime.mjs', '/tmp/k141-terminal.mjs': 'fixture/terminal.mjs',
    '/tmp/k148-request.mjs': 'fixture/request.mjs', '/tmp/k148-dispose-trigger.mjs': 'fixture/dispose-trigger.mjs',
    '/tmp/k154-matrix-trigger.mjs': 'fixture/matrix-trigger.mjs',
    '/tmp/k141-profile/User/settings.json': 'fixture/settings.json',
    '/tmp/k141-profile/User/keybindings.json': 'fixture/keybindings.json',
    '/tmp/k141-extensions/fixture.k41-observer/package.json': 'fixture/package.json',
    '/tmp/k141-extensions/fixture.k41-observer/observer.cjs': 'fixture/observer.cjs',
    '/tmp/k141-one/focus.svg': 'fixture/focus.svg',
    '/Users/admin/.config/modaliser/config.scm': 'config.scm',
  };
  for (const remote of Object.keys(guest)) if (remote.startsWith('/Users/admin/.config/modaliser/sys/')) fixtures[remote] = remote.replace('/Users/admin/.config/modaliser/', 'runtime-sys/');
  for (const [remote, local] of Object.entries(fixtures)) assert.equal(guest[remote], hash(readFileSync(new URL(local, root))), remote);
  assert.equal(guest['/tmp/k160-permission-stimulus'], read('helper-build.json').binarySHA256);
  assert.equal(hash(readFileSync(new URL('PermissionStimulus.swift', root))), read('helper-build.json').sourceSHA256);
  const inherited = text('../custom-permission-input-evidence/final-before-identity.txt').trim().split('\n');
  const companion = rows.filter(row => row.includes('  /tmp/k141-extensions/antony.modaliser-companion-dev/'));
  assert.equal(companion.length, 42);
  assert(companion.every(row => inherited.includes(row)), 'same retained companion build');
  const binary = read('candidate-binary-identity.json');
  assert.equal(binary.compiled.sha256, read('candidate-build.json').binarySHA256);
  assert.equal(binary.compiled.normalizedSHA256, binary.deployed.normalizedSHA256);
  assert.equal(guest['/Applications/Modaliser.app/Contents/MacOS/Modaliser'], binary.deployed.sha256);
  const downloads = phase => actions.filter(row => row.status === 0 && row.args[0] === 'file' && row.args[1] === 'download' && row.args[3].endsWith('/' + group + '-' + phase + '-identity.txt'));
  assert.equal(downloads('before').length, 1); assert.equal(downloads('after').length, 1);
  assert(Date.parse(downloads('before')[0].ended) < Date.parse(evidence.before.captureStarted));
  const stem = downloads('after')[0].args[2].replace(/\.txt$/, '.next');
  const collection = actions.filter(row => row.args[0] === 'file' && row.args[1] === 'exec' && row.args[2].includes(stem));
  assert.equal(collection.length, 1);
  assert(Date.parse(collection[0].started) > evidence.result.permissionRestored.time * 1000);
  for (const pid of [summary.process, summary.targetPID]) {
    const selected = phase => text('processes-' + group + '-' + phase + '.txt').split('\n').filter(row => row.trim().startsWith(pid + ' '));
    assert.equal(selected('before').length, 1);
    assert.deepEqual(selected('after'), selected('before'), 'same PID, command and process start time');
  }
  return rows.length;
}
const start = read('measurement-before.json'), end = read('measurement-after.json');
assert.deepEqual(start.inputs, end.inputs);
for (const [path, expected] of Object.entries(start.inputs)) assert.equal(hash(readFileSync(new URL(path, root))), expected, path);
const subject = read('subject.json'), build = read(subject.build);
for (const [compiled, source] of Object.entries(subject.replacements)) assert.equal(build.during[compiled], hash(readFileSync(new URL(source, root))), compiled);
for (const [path, expected] of Object.entries(build.before)) assert.equal(start.inputs['../../../' + path], expected, 'restored complete build input: ' + path);
const summaries = [], exclusions = [], attempted = [];
for (const [group, declaration] of Object.entries(subject.groups)) {
  for (const label of declaration.arms) {
    if (!existsSync(new URL(label + '-attempt.json', root))) continue;
    attempted.push(label);
    const attempt = read(label + '-attempt.json');
    assert(['complete', 'failed'].includes(attempt.status));
    assert(attempt.ended && Date.parse(attempt.started) > Date.parse(start.time) && Date.parse(attempt.ended) < Date.parse(end.time));
    if (attempt.status === 'failed') { assert(attempt.error); exclusions.push({label, phase:attempt.phase, error:attempt.error, attemptedKeys:attempt.evidence.input}); continue; }
    const evidence = loadEdge(label);
    assert.deepEqual(attempt.evidence, evidence.result);
    assert.deepEqual(evidence.result.consent, read(label + '-permissions.json'));
    const summary = checkEdge(evidence);
    assert.equal(summary.independentListenConsent, declaration.listen);
    assert.equal(summary.independentListenState, declaration.listenState);
    summaries.push({...summary, guestInputs:identity(group,summary,evidence), rejectedMutations:counterexamples(evidence)});
  }
  assert(attempted.includes(declaration.arms[0]), 'both declared groups must be attempted');
}
const finalAttempts = readdirSync(root).filter(name => /-final-[abc]-attempt\.json$/.test(name)).map(name => name.replace(/-attempt\.json$/, ''));
assert.deepEqual(finalAttempts.sort(), attempted.sort(), 'every final attempt accounted for');
assert(summaries.some(row => row.independentListenConsent === 0), 'observed AX-only comparison');
assert(summaries.some(row => row.independentListenConsent === 1), 'observed both-permissions comparison');
const output = {task:subject.task, verifiedAt:new Date().toISOString(), hostInputs:Object.keys(start.inputs).length, summaries, exclusions,
  qualification:'Only the recorded timing cases are established. Early suspension cannot prove callback-first delivery; Input Monitoring revocation setup does not establish an unchanged-focus availability guarantee.'};
writeFileSync(new URL('verification.json',root),JSON.stringify(output,null,2)+'\n');
console.log(JSON.stringify(output,null,2));
