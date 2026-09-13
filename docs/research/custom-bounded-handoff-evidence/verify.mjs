// Qualify retained observations. This does not simulate keyboard delivery.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const base = new URL('./', import.meta.url);
const read = name => JSON.parse(readFileSync(new URL(name, base), 'utf8'));
const lines = text => (text ?? '').trim().split('\n').filter(Boolean).map(JSON.parse);
const sha = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const allActions = lines(readFileSync(new URL('actions.jsonl', base), 'utf8'));
const actions = allActions.map(row => { let response; try { response=JSON.parse(row.stdout); } catch { response={ok:false}; } return {...row,response}; });
const successful = row => row.status === 0 && row.response.ok && !row.response.timed_out &&
  (row.response.exit_code === undefined || row.response.exit_code === 0);
const one = (values, why) => { assert.equal(values.length, 1, why); return values[0]; };
const entries = runtime => runtime.results.flatMap(target => target.entries.map(entry => ({
  target:target.target, context:entry.context, value:entry.result.result?.value,
})));
const image = runtime => one(entries(runtime).filter(entry => entry.value?.image?.height === 2400), 'one fixture image');
const workbench = runtime => one(entries(runtime).filter(entry =>
  entry.target.type === 'page' && entry.target.url === entry.value?.url &&
  entry.target.url.startsWith('vscode-file://vscode-app/') &&
  entry.target.url.endsWith('/workbench/workbench.html') &&
  entry.context.origin === 'vscode-file://vscode-app' && entry.context.auxData?.isDefault),
  'one originating workbench main context');

function verifyCompletion(sample, stage) {
  const completion = sample[`${stage}Completion`];
  const launch = sample[`${stage}Launch`];
  const download = sample[`${stage}CompletionDownload`];
  assert.equal(completion.status, 0, 'actual sampler exit');
  assert.equal(completion.signal, null); assert.equal(completion.error, null);
  assert(Number.isSafeInteger(completion.started) && Number.isSafeInteger(completion.ended));
  assert(completion.started <= completion.ended, 'ordered child timestamps');
  // Host/guest clocks differ slightly. This is a capture-provenance guard,
  // not a native observation or content-readiness deadline.
  assert(completion.started >= Date.parse(launch.started) - 1000 &&
    completion.ended <= Date.parse(download.ended) + 1000,
    'child completion belongs to its recorded launch/download interval');
  const times = stage === 'state' ? [sample.state.time] :
    entries(sample.runtime).filter(entry => entry.value?.document).map(entry => entry.value.time);
  assert(times.length > 0, 'sampler actually produced timestamped observations');
  for (const time of times) assert(Number.isSafeInteger(time) &&
    completion.started <= time && time <= completion.ended,
    'observation produced within the same guest child lifetime');
}

function capture(sample) {
  const result = {};
  for (const stage of ['runtime','state']) {
    result[stage] = read(`${sample}-${stage}.json`);
    const download = one(actions.filter(row => row.args[0] === 'file' && row.args[1] === 'download' &&
      row.args[3].endsWith(`/${sample}-${stage}.json`)), `unique ${sample} ${stage} download`);
    assert(successful(download), 'download succeeded');
    const remote = download.args[2];
    const completion=read(`${sample}-${stage}-completion.json`);
    result[`${stage}Completion`]=completion;
    assert.equal(completion.status,0,'sampling subprocess actually exited zero');
    assert.equal(completion.signal,null); assert.equal(completion.error,null);
    assert.equal(completion.stage,stage); assert.equal(completion.output,remote);
    assert(completion.started<=completion.ended);
    const completionDownload=one(actions.filter(row=>row.args[0]==='file' && row.args[1]==='download' &&
      row.args[2]===`/tmp/k57-complete-${completion.id}.json`),'named child completion download');
    assert(successful(completionDownload));
    result[`${stage}CompletionDownload`] = completionDownload;
    const launch = one(actions.filter(row => row.args[0] === 'file' && row.args[1] === 'exec' &&
      row.args[2]===`/tmp/k57-node /tmp/k57-sample-runner.mjs ${completion.id} ${stage} listen` &&
      row.ended <= completionDownload.started), 'named sampling invocation');
    // An outer TestAnyware timeout is never credited as child settlement.
    // spawnSync's actual status and successful completion download are required.
    assert.deepEqual(completion.args,stage==='runtime'?['/tmp/k43-runtime.mjs',completion.id,'listen']:['/tmp/k57-probe-state.mjs']);
    if (stage === 'runtime') assert.equal(remote, `/tmp/k43-runtime-${result.runtime.sample}.json`);
    result[`${stage}Launch`] = launch;
  }
  const screen = one(actions.filter(row => row.args[0] === 'screen' && row.args[1] === 'capture' &&
    row.args[3].endsWith(`/${sample}.png`)), 'named screenshot');
  assert(successful(screen), 'screenshot succeeded');
  result.screen = screen;
  return result;
}

const subjects = read('subjects.json').subjects;
const manifest = read('trials.json');
const eventPair = (events, why) => {
  assert.equal(events.length, 2, why);
  assert.deepEqual(events.map(event => event.type), ['keydown','keyup'], why);
  for (const event of events) {
    assert(event.trusted && !event.ctrl && !event.meta && !event.alt && !event.shift, why);
    assert.equal(event.key, ' ', why); assert.equal(event.target.tag, 'BODY', why);
  }
};
const identity = (value, why) => {
  assert.equal(typeof value, 'string', why); assert(value.length > 0, why); return value;
};
const requiredTrials = [];
for (const prefix of ['baseline','validate','matched','observe','focus','matched-after','final']) {
  const arm = ['baseline','final'].includes(prefix) ? 'original' : prefix === 'matched-after' ? 'matched' : prefix;
  for (const suffix of ['a','b']) requiredTrials.push({name:prefix+'-hidden-'+suffix,arm,initial:'hidden'});
  if (!['baseline','matched-after'].includes(prefix)) requiredTrials.push({name:prefix+'-selected-a',arm,initial:'selected'});
}
const requiredRecreated = ['baseline','validate','matched','observe','focus','matched-after','final']
  .map(prefix=>[prefix+'-hidden-a',prefix+'-hidden-b']);
requiredTrials.push({name:'native-group',arm:'original',initial:'selected'},
  {name:'native-navigation',arm:'original',initial:'hidden'});
function verifyCoverage(input) {
  assert.equal(new Set(input.trials.map(row => row.name)).size, input.trials.length, 'unique trial names');
  assert.deepEqual(input.trials.map(({name,arm,initial}) => ({name,arm,initial})), requiredTrials,
    'complete repeated hidden/selected comparison in recorded cohort order');
  assert.deepEqual(input.recreated, requiredRecreated, 'required recreated-content comparisons');
}
function verifyTrial(spec, samples) {
  const {start,before,after} = samples;
  for (const sample of Object.values(samples)) {
    for (const stage of ['runtime','state']) {
      verifyCompletion(sample, stage);
    }
    assert.deepEqual(sample.state.files, subjects[spec.arm], 'independently named expected subjects');
    assert.equal(sample.state.terminal, start.state.terminal, 'no terminal bytes during selection or Space');
  }
  const first = image(before.runtime), last = image(after.runtime);
  const origin = workbench(start.runtime);
  for (const sample of Object.values(samples)) {
    const page = workbench(sample.runtime);
    identity(page.target.id, 'observed workbench target id');
    identity(page.context.uniqueId, 'observed workbench live context id');
    assert.equal(page.target.id, page.context.auxData.frameId, 'main workbench frame');
    assert.equal(page.target.id, origin.target.id, 'same workbench as fresh terminal input');
    assert.equal(page.context.uniqueId, origin.context.uniqueId, 'same live workbench context');
  }
  const a = first.value, b = last.value;
  for (const entry of [first,last]) {
    identity(entry.target.id, 'observed live target id');
    identity(entry.context.uniqueId, 'observed live execution-context id');
  }
  assert.equal(first.target.id, last.target.id, 'same live target across Space');
  assert.equal(first.context.uniqueId, last.context.uniqueId, 'same content context across Space');
  for (const v of [a,b]) {
    assert.equal(v.ready, 'complete'); assert(v.image.complete, 'loaded image');
    assert.equal(v.image.width, 400); assert.equal(v.image.height, 2400);
    assert.equal(v.image.zoom, '1', 'unchanged 100 percent zoom');
  }
  assert.equal(a.scroll.height, b.scroll.height, 'unchanged viewport');
  assert.equal(a.scroll.fullHeight, b.scroll.fullHeight, 'unchanged content extent');
  assert(a.scroll.y + a.scroll.height < a.scroll.fullHeight, 'room for Space to scroll');
  const terminal = lines(start.state.terminal);
  assert(terminal.map(row => row.text).join('').endsWith(
    spec.name.toUpperCase().replaceAll('-','_') + '\x1b[B'), 'fresh terminal marker plus Down');
  assert(terminal.at(-1).time <= start.state.time && start.state.time-terminal.at(-1).time < 60000,
    'fresh terminal input precedes capture');
  assert(entries(start.runtime).some(entry => entry.value?.focused &&
    String(entry.value.active?.classes).includes('xterm-helper-textarea')), 'terminal owns initial focus');
  for (const [stage, selected] of [['start',spec.initial === 'hidden' ? 1 : 0],['before',0],['after',0]]) {
    const tabs = JSON.parse(samples[stage].state.tabs);
    assert(tabs.focused, 'originating window focused'); assert.equal(tabs.version, '1.137.0');
    assert.equal(tabs.groups.length, 1);
    const group = tabs.groups[0]; assert(group.active && group.column === 1);
    assert.deepEqual(group.tabs.map(tab => tab.label), ['focus.svg','alpha.txt']);
    assert.deepEqual(group.tabs.map(tab => tab.active), [selected === 0, selected === 1]);
    assert.equal(group.tabs[0].viewType, 'imagePreview.previewEditor');
  }
  if (spec.initial === 'hidden') {
    assert.equal(entries(start.runtime).filter(entry => entry.value?.image?.height === 2400).length, 0,
      'hidden image has no sampled live content context');
  } else {
    assert.equal(image(start.runtime).context.uniqueId, first.context.uniqueId, 'selected content survives invocation');
  }
  const inWindow = (from,to) => actions.filter(row => row.started >= from && row.ended <= to);
  const selectionActions = inWindow(start.screen.ended, before.runtimeLaunch.started);
  const input = selectionActions.filter(row => row.args[0] === 'input');
  const nativeKey = spec.name === 'native-group' ? 'f9' : spec.name === 'native-navigation' ? 'f10' : null;
  assert.deepEqual(input.map(row => row.args), (nativeKey ? [nativeKey] : ['f6','h']).flatMap(key => ['key-down','key-up'].map(action =>
    ['input',action,key,'--vm','custom-bounded-k118','--json'])), 'declared overlay or separate native control only');
  assert(input.every(successful));
  if (nativeKey) {
    const command = nativeKey === 'f9' ? 'workbench.action.focusActiveEditorGroup' : 'workbench.action.previousEditorInGroup';
    const trace = lines(readFileSync(new URL(`${spec.name}-commands.jsonl`,base),'utf8'))
      .filter(row=>row.time>start.state.time && row.time<=before.state.time);
    assert.deepEqual(trace.map(row=>[row.phase,row.id]), [['before',command],['settled',command]],
      'exact separately invoked native command and actual return');
    const download = one(actions.filter(row=>row.args[0]==='file' && row.args[1]==='download' &&
      row.args[3].endsWith(`/${spec.name}-commands.jsonl`)), 'named native command trace');
    assert(successful(download));
  } else {
    assert(successful(one(selectionActions.filter(row => row.args[0] === 'screen' &&
      row.args[3].endsWith(`/${spec.name}-overlay.png`)), 'actual overlay screenshot')));
  }
  const measurement = inWindow(before.screen.ended, after.screen.ended).filter(row => row.args[0] === 'input');
  assert.deepEqual(measurement.map(row => row.args), ['key-down','key-up'].map(action =>
    ['input',action,'space','--vm','custom-bounded-k118','--json']), 'only held Space during measurement');
  assert(measurement.every(successful));
  const fresh = events => (events ?? []).filter(event =>
    event.time > before.state.time && event.time <= b.time && event.code === 'Space');
  if (spec.outcome === 'scroll') {
    eventPair(fresh(b.events), 'trusted unmodified image-body Space');
    assert(b.scroll.y > a.scroll.y, 'Space scrolls image');
  } else {
    assert.equal(spec.outcome, 'miss');
    assert.equal(fresh(b.events).length, 0, 'no image Space');
    assert.equal(b.scroll.y, a.scroll.y, 'no image scrolling');
    eventPair(fresh(workbench(after.runtime).value.events), 'trusted unmodified originating workbench-body Space');
  }
  const summary = {name:spec.name, arm:spec.arm, initial:spec.initial, history:spec.history,
    outcome:spec.outcome, context:first.context.uniqueId, scroll:[a.scroll.y,b.scroll.y], zoom:b.image.zoom};
  assert.equal(after.state.native, before.state.native, 'no subsequent native operation');
  assert.equal(after.state.companion, before.state.companion, 'no pending or subsequent companion work');
  if (spec.arm === 'original') {
    assert.equal(before.state.native, start.state.native, 'original action invokes no helper');
    assert.equal(before.state.companion, start.state.companion, 'original action invokes no experimental bridge');
    return summary;
  }
  const result = one(lines(before.state.native).filter(row => row.started*1000 > start.state.time),
    'one completed automatic helper');
  assert.equal(result.mode, spec.arm); assert.equal(result.ok, true);
  assert.deepEqual(result.ack, {phase:'finished'}, 'actual worker return acknowledged');
  assert.equal(result.codePid, spec.codePid); assert.equal(result.parentPid, spec.parentPid);
  assert(Number.isSafeInteger(result.token) && result.token > 0);
  const prepared = result.prepared;
  assert.equal(prepared.phase, 'ready'); assert.equal(prepared.slot, 0);
  assert.equal(prepared.name, 'focus.svg'); assert.equal(prepared.column, 1);
  assert.equal(prepared.layout.groups.length, 1); assert.equal(prepared.layout.groups[0].groups, undefined);
  assert.deepEqual(prepared.tabs, [{active:true,name:'focus.svg'},{active:false,name:'alpha.txt'}]);
  assert(result.started <= result.exposureReturned && result.exposureReturned <= result.ended);
  assert(result.ended*1000 <= a.time, 'helper completes before keyboard measurement');
  assert(result.reads <= 12000 && result.nodes <= 1500 && result.nativeElapsedMs < 5000,
    'measured experimental bounds, not production budgets');
  const log = lines(before.state.companion).filter(row => row.time > start.state.time);
  const phases = ['enqueued','ready','allow',
    'native-return','activation-returned','disconnected'];
  assert.deepEqual(log.map(row => row.phase), phases, 'serial worker ordering');
  assert(log.every(row => row.peer === result.peer), 'one originating peer');
  assert(log.every((row,i) => i === 0 || row.time >= log[i-1].time), 'monotonic recorded exchange');
  assert.equal(log[0].token, result.token); assert.equal(log[1].token, result.token);
  assert.deepEqual(log[1].prepared, prepared);
  const returned = log.find(row => row.phase === 'native-return');
  assert.equal(returned.result.helperPid, result.helperPid);
  assert.equal(returned.result.mode, spec.arm); assert.equal(returned.result.ok, true);
  assert.equal(log.at(-2).operationPhase, 'returned');
  assert(returned.time >= Math.floor(result.exposureReturned*1000), 'exposure precedes native return');
  if (['validate','matched'].includes(spec.arm)) {
    assert.equal(result.reads, 0); assert.equal(result.nodes, 0); assert.deepEqual(result.attempts, []);
    assert.equal(result.beforeFocus, undefined, 'validation controls do not observe focus');
    assert(result.validationStarted <= result.validationReturned && result.validationReturned <= result.ended);
    assert.equal(log[2].marker, prepared.marker);
    if (spec.arm === 'matched') {
      assert.equal(result.diagnosticDelayMs, 300);
      assert(result.nativeElapsedMs >= 300 && result.nativeElapsedMs < 1000, 'measured diagnostic duration');
    } else assert.equal(result.diagnosticDelayMs, undefined, 'validation-only has no diagnostic delay');
  } else {
    assert(result.reads > 0 && result.nodes > 0 && result.attempts.length > 0, 'real native observation');
    assert.equal(log[2].marker, prepared.marker);
    assert.equal(typeof result.beforeFocus, 'boolean');
  }
  if (spec.arm === 'focus') {
    assert.equal(result.setterResult, 0, 'actual setter returned success');
    assert(result.exposureReturned <= result.setterStarted && result.setterStarted <= result.setterReturned &&
      result.setterReturned <= result.ended, 'setter invocation and real return');
    assert(log[2].time <= result.setterStarted*1000 && returned.time >= Math.floor(result.setterReturned*1000),
      'validated before setter, worker held until setter return');
    assert.equal(returned.result.setterResult, result.setterResult);
    assert(Math.abs(returned.result.setterReturned-result.setterReturned) < 0.000001,
      'same recorded setter return within JSON numeric precision');
  } else {
    for (const field of ['setterStarted','setterReturned','setterResult']) {
      assert.equal(result[field], undefined, 'control never calls AXFocused setter');
      assert.equal(returned.result[field], undefined, 'control return has no setter');
    }
  }
  Object.assign(summary, {marker:prepared.marker, helperPid:result.helperPid, codePid:result.codePid,
    parentPid:result.parentPid, reads:result.reads, nodes:result.nodes, attempts:result.attempts.length,
    nativeElapsedMs:result.nativeElapsedMs, beforeFocus:result.beforeFocus});
  return summary;
}

for (const row of actions) {
  assert.equal(row.args[row.args.indexOf('--vm')+1], 'custom-bounded-k118', 'owned clone only');
}
verifyCoverage(manifest);
const data = manifest.trials.map(trial => ({trial, samples:Object.fromEntries(
  ['start','before','after'].map(stage => [stage,capture(`${trial.name}-${stage}`)]))}));
const results = data.map(({trial,samples}) => verifyTrial(trial,samples));
assert(data.every((row,i) => i === 0 || data[i-1].samples.after.state.time < row.samples.start.state.time),
  'recorded cohorts and trials occur in the stated serial order');
const automatic = results.filter(row => row.arm !== 'original');
assert.equal(new Set(automatic.map(row => row.marker)).size, automatic.length, 'fresh invocation markers');
for (const [earlier,later] of manifest.recreated) {
  assert.notEqual(results.find(row => row.name === earlier).context,
    results.find(row => row.name === later).context, 'recreated content identity');
}
const beforeInputs = read('inputs-before.json'), afterInputs = read('inputs-after.json');
assert.deepEqual(afterInputs.files, beforeInputs.files, 'unchanged experiment inputs across recorded boundary');
for (const [path,hash] of Object.entries(beforeInputs.files)) {
  assert.equal(sha(new URL(path,base)), hash, `current retained input: ${path}`);
}
const build = read('build-verification.json');
assert.equal(build.exitCode, 0); assert.equal(build.source, sha(new URL('native.swift',base)));
assert.equal(build.rebuilt, build.tested, 'deterministic rebuild matches exercised native binary');
const expected = read('subjects.json');
const prior = read(expected.provenance.prior);
assert.equal(sha(new URL(expected.provenance.prior,base)), expected.provenance.sha256);
const original = {...prior.subjects.original};
delete original['/tmp/k57-ax-control'];
original['/tmp/k57-native'] = build.tested;
original['/tmp/k57-probe-state.mjs'] = sha(new URL('probe-state.mjs',base));
original['/tmp/k41-profile/User/keybindings.json'] = sha(new URL('fixture/keybindings.json',base));
assert.deepEqual(subjects.original, original, 'original expected inventory derives from retained k115 original');
const root = '/tmp/k41-extensions/antony.modaliser-companion-dev/out/src/';
const originals = read('../custom-overlay-evidence/original/expected-files.json').files;
for (const [guest,hash] of Object.entries(originals)) {
  const name = guest.endsWith('/config.scm') ? 'config.scm' : guest.endsWith('/package.json') ?
    'companion-package.json' : guest.split('/').at(-1);
  assert.equal(sha(new URL(`../custom-overlay-evidence/original/${name}`,base)), hash);
  assert.equal(original[guest], hash, 'original companion/configuration exact bytes');
}
for (const arm of ['validate','matched','observe','focus']) {
  const files = {...original};
  for (const name of ['editorActivation.js','extension.js','server.js','bridge.cjs']) {
    files[root+name] = sha(new URL(`fixture/${name}`,base));
  }
  files['/Users/admin/.config/modaliser/config.scm'] = sha(new URL(`fixture/config-${arm}.scm`,base));
  assert.deepEqual(subjects[arm], files, 'only explicitly named native-arm replacements');
}
assert.equal(original['/tmp/k43-runtime.mjs'], sha(new URL('../custom-ready-evidence/runtime.mjs',base)));
assert.equal(original['/tmp/k57-sample-runner.mjs'], sha(new URL('sample-runner.mjs',base)));
const stop = read('clone-stop.json');
assert.deepEqual(stop.args, ['vm','stop','custom-bounded-k118','--json']); assert.equal(stop.status, 0);
assert.deepEqual(JSON.parse(stop.stdout), {id:'custom-bounded-k118',ok:true,schema_version:'1.0',stopped:true});
const exclusions = read('exclusions.json');
assert(exclusions.trials.includes('baseline-selected-a'), 'overlapping setup attempt is excluded');
assert(manifest.trials.every(row=>!exclusions.trials.includes(row.name)));
const rewrite = (copy,field,mutate) => {
  const rows = lines(copy.before.state[field]); mutate(rows);
  copy.before.state[field] = rows.map(JSON.stringify).join('\n') + '\n';
  if (field === 'native') copy.after.state.native = copy.before.state.native;
};
const mutations = [];
const attack = (arm,name,mutate) => {
  const sample = data.find(row => row.trial.arm === arm);
  assert(sample, `arm present: ${arm}`);
  const copy = structuredClone(sample.samples); mutate(copy);
  assert.throws(() => verifyTrial(sample.trial,copy), undefined, `reject ${name}`);
  mutations.push(name);
};
attack('focus','untrusted-image-space',copy => {
  image(copy.after.runtime).value.events.filter(event => event.code === 'Space').forEach(event => {event.trusted=false;});
});
attack('focus','no-scroll',copy => {image(copy.after.runtime).value.scroll.y=image(copy.before.runtime).value.scroll.y;});
attack('focus','zoom-drift',copy => {image(copy.after.runtime).value.image.zoom='2';});
attack('focus','terminal-input',copy => {copy.after.state.terminal+='{}\n';});
attack('focus','subject-drift',copy => {copy.after.state.files['/tmp/k57-native']='changed';});
attack('focus','same-wrong-subject-at-all-stages',copy => {
  for (const sample of Object.values(copy)) sample.state.files['/tmp/k57-native']='same wrong bytes';
});
attack('focus','failed-sampler',copy => {copy.after.stateCompletion.status=1;});
attack('validate','stale-completion-for-failed-launch',copy => {
  copy.after.stateLaunch.status = 7;
  copy.after.stateLaunch.response = {ok:false,timed_out:true};
  copy.after.stateCompletion.started = 0;
  copy.after.stateCompletion.ended = 1;
});
attack('validate','observation-outside-child-lifetime',copy => {
  copy.after.stateCompletion.started = copy.after.state.time + 1;
  copy.after.stateCompletion.ended = copy.after.state.time + 2;
});
attack('validate','new-pending-companion-work',copy => {
  copy.after.state.companion += JSON.stringify({phase:'enqueued',time:copy.after.state.time})+'\n';
});
attack('original','missing-workbench-live-identities',copy => {
  for(const sample of Object.values(copy)) for(const entry of entries(sample.runtime).filter(row=>row.target.type==='page')) {
    delete entry.target.id; delete entry.context.uniqueId;
  }
});
attack('original','unrelated-page-body-miss',copy => {
  workbench(copy.after.runtime).target.url='https://unrelated.invalid/';
});
attack('focus','missing-live-context-identity',copy => {
  delete image(copy.before.runtime).context.uniqueId; delete image(copy.after.runtime).context.uniqueId;
});
attack('focus','missing-live-target-identity',copy => {
  delete image(copy.before.runtime).target.id; delete image(copy.after.runtime).target.id;
});
attack('focus','wrong-slot',copy => rewrite(copy,'native',rows => {rows.at(-1).prepared.slot=1;}));
attack('focus','failed-setter',copy => rewrite(copy,'native',rows => {rows.at(-1).setterResult=-25202;}));
attack('focus','missing-setter-return',copy => rewrite(copy,'native',rows => {delete rows.at(-1).setterReturned;}));
attack('focus','premature-worker-return',copy => rewrite(copy,'companion',rows => {
  const i=rows.findLastIndex(row => row.phase === 'activation-returned'); [rows[i-1],rows[i]]=[rows[i],rows[i-1]];
}));
attack('validate','validation-that-reads',copy => rewrite(copy,'native',rows => {rows.at(-1).reads=1;}));
attack('observe','observation-that-sets-focus',copy => rewrite(copy,'native',rows => {rows.at(-1).setterResult=0;}));
attack('original','untrusted-workbench-miss',copy => {
  for (const entry of entries(copy.after.runtime).filter(row => row.target.type === 'page')) {
    entry.value?.events?.filter(event => event.code === 'Space').forEach(event => {event.trusted=false;});
  }
});
attack('original','modified-workbench-miss',copy => {
  for (const entry of entries(copy.after.runtime).filter(row => row.target.type === 'page')) {
    entry.value?.events?.filter(event => event.code === 'Space').forEach(event => {event.shift=true;});
  }
});
for (const [name,mutate] of Object.entries({
  'duplicate-trial': copy => {copy.trials[1]=structuredClone(copy.trials[0]);},
  'missing-selected-controls': copy => {copy.trials=copy.trials.filter(row => row.initial !== 'selected');},
  'omitted-recreation-checks': copy => {copy.recreated=[];},
  'wrong-arm-coverage': copy => {copy.trials[0].arm='focus';},
})) {
  const copy=structuredClone(manifest); mutate(copy);
  assert.throws(() => verifyCoverage(copy), undefined, `reject ${name}`); mutations.push(name);
}
console.log(JSON.stringify({ok:true, results, mutationControls:mutations,
  failedOuterActionsRetained:actions.filter(row => !successful(row)).length}, null, 2));
