// Qualify retained observations. This does not simulate keyboard delivery.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const base = new URL('./', import.meta.url);
const read = name => JSON.parse(readFileSync(new URL(name, base), 'utf8'));
const lines = text => (text ?? '').trim().split('\n').filter(Boolean).map(JSON.parse);
const sha = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const allActions = lines(readFileSync(new URL('actions.jsonl', base), 'utf8'));
const actions = allActions.map(row => ({...row, response:JSON.parse(row.stdout)}));
const successful = row => row.status === 0 && row.response.ok && !row.response.timed_out &&
  (row.response.exit_code === undefined || row.response.exit_code === 0);
const one = (values, why) => { assert.equal(values.length, 1, why); return values[0]; };
const entries = runtime => runtime.results.flatMap(target => target.entries.map(entry => ({
  target:target.target, context:entry.context, value:entry.result.result?.value,
})));
const image = runtime => one(entries(runtime).filter(entry => entry.value?.image?.height === 2400), 'one fixture image');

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

function verifyTrial(spec, samples) {
  const {start,before,after} = samples;
  for(const sample of Object.values(samples))for(const stage of ['runtime','state']) {
    const completion=sample[`${stage}Completion`];
    assert.equal(completion.status,0,'actual sampler exit');
    assert.equal(completion.signal,null);assert.equal(completion.error,null);
  }
  const first = image(before.runtime);
  const last = image(after.runtime);
  const a = first.value;
  const b = last.value;
  assert.equal(first.target.id,last.target.id,'same live content target across Space');
  assert.equal(first.context.uniqueId,last.context.uniqueId,'same content execution context across Space');
  assert.equal(a.ready,'complete');
  assert.equal(b.ready,'complete');
  assert(a.image.complete && b.image.complete,'loaded image');
  assert.equal(a.image.width,400);
  assert.equal(b.image.width,400);
  assert.equal(a.image.zoom,'1','100 percent zoom before');
  assert.equal(b.image.zoom,a.image.zoom,'unchanged zoom');
  assert.equal(a.scroll.height,b.scroll.height,'unchanged viewport');
  assert.equal(a.scroll.fullHeight,b.scroll.fullHeight,'unchanged content extent');
  assert(a.scroll.y + a.scroll.height < a.scroll.fullHeight,'scroll room before Space');
  for (const sample of [before,after]) {
    assert.deepEqual(sample.state.files,start.state.files,'unchanged named guest subjects');
    assert.equal(sample.state.terminal,start.state.terminal,'no new terminal bytes');
  }
  assert.deepEqual(start.state.files,manifest.subjects[spec.action],'expected independently named subject set');
  const terminal = lines(start.state.terminal);
  const sent = terminal.map(event=>event.text).join('');
  assert(sent.endsWith(spec.name.toUpperCase().replaceAll('-','_')+'\x1b[B'),'fresh terminal marker and Down');
  assert(terminal.at(-1).time <= start.state.time && start.state.time-terminal.at(-1).time < 60000,'fresh input precedes start');
  const tabs = sample => JSON.parse(sample.state.tabs);
  const checkTabs = (sample,index) => {
    const state=tabs(sample);
    assert(state.focused,'originating Code window focused');
    assert.equal(state.groups.length,1);
    const group=state.groups[0];
    assert(group.active && group.column===1,'current single group');
    assert.deepEqual(group.tabs.map(tab=>tab.label),['focus.svg','alpha.txt']);
    assert.deepEqual(group.tabs.map(tab=>tab.active),[index===0,index===1]);
    assert.equal(group.tabs[0].viewType,'imagePreview.previewEditor');
  };
  checkTabs(start,spec.initial==='hidden'?1:0);
  checkTabs(before,0); checkTabs(after,0);
  assert(entries(start.runtime).some(entry=>entry.value?.focused &&
    String(entry.value.active?.classes).includes('xterm-helper-textarea')),'terminal owns focus at start');
  const fresh = (b.events ?? []).filter(event=>event.time > before.state.time && event.time <= b.time &&
    event.code==='Space');
  const measurementInput=actions.filter(row=>row.args[0]==='input' && row.started>=before.screen.ended &&
    row.ended<=after.screen.ended);
  assert.equal(measurementInput.length,1,'only the measurement Space after before-capture');
  assert.deepEqual(measurementInput[0].args,['input','key','space','--vm','custom-overlay-k57','--json']);
  assert(successful(measurementInput[0]));
  const delivered = fresh.filter(event=>event.trusted && !event.ctrl && !event.meta && !event.alt && !event.shift &&
    event.key===' ' && event.target.tag==='BODY');
  if (spec.outcome === 'scroll') {
    assert.deepEqual(delivered.map(event=>event.type),['keydown','keyup'],'trusted unmodified image Space pair');
    assert(b.scroll.y>a.scroll.y,'Space scrolls image');
  } else {
    assert.equal(spec.outcome,'miss');
    assert.equal(delivered.length,0,'Space misses image');
    assert.equal(b.scroll.y,a.scroll.y,'no image scrolling');
    const outer=entries(after.runtime).filter(entry=>entry.target.type==='page').flatMap(entry=>entry.value?.events??[])
      .filter(event=>event.time>before.state.time && event.code==='Space' && event.trusted);
    assert.deepEqual(outer.map(event=>event.type),['keydown','keyup'],'trusted Space reached workbench');
  }
  const actionWindow=actions.filter(row=>row.started>=start.screen.ended && row.ended<=before.runtimeLaunch.started);
  const key=key=>actionWindow.filter(row=>row.args[0]==='input' && row.args[1]==='key' && row.args[2]===key);
  if (spec.action!=='native') {
    assert(successful(one(key('f6'),'actual overlay leader')));
    assert(successful(one(key('h'),'actual overlay image selection')));
  }
  const summary={name:spec.name,action:spec.action,initial:spec.initial,outcome:spec.outcome,
    context:first.context.uniqueId,scroll:[a.scroll.y,b.scroll.y],zoom:b.image.zoom};
  if (spec.action==='automatic') {
    const native=lines(before.state.native).filter(row=>row.started*1000>start.state.time);
    const result=one(native,'one new automatic operation');
    assert(result.ok && result.setterResult===0,'native setter actually returned success');
    assert.deepEqual(result.ack,{phase:'finished'},'actual activation completion acknowledged');
    assert.equal(result.codePid,778,'known originating Code process');
    assert.equal(result.parentPid,1171,'helper owned by tested Modaliser process');
    assert(Number.isSafeInteger(result.token) && result.token>0,'saved image token');
    assert.equal(result.prepared.slot,0,'saved strip slot');
    assert.equal(result.prepared.name,'focus.svg','saved exact name');
    assert.equal(result.prepared.column,1);
    assert.equal(result.prepared.layout.groups.length,1);
    assert.deepEqual(result.prepared.tabs,[{active:true,name:'focus.svg'},{active:false,name:'alpha.txt'}]);
    assert(result.reads<=12000 && result.nodes<=1500 && result.nativeElapsedMs<5000,'measured experimental bounds');
    assert(result.setterStarted<=result.setterReturned && result.setterReturned<=result.ended,'setter settlement recorded');
    assert(result.ended*1000<=a.time,'native operation completed before key measurement');
    const log=lines(before.state.companion).filter(row=>row.time>start.state.time);
    assert(log.every(row=>row.peer===result.peer),'same originating peer throughout exchange');
    const phases=log.map(row=>row.phase);
    assert.deepEqual(phases,['enqueued','ready','allow','native-return','activation-returned','disconnected']);
    assert.equal(log[0].token,result.token); assert.equal(log[1].token,result.token);
    assert.equal(log[1].prepared.marker,result.prepared.marker,'invocation marker echoed');
    assert.equal(log[2].marker,result.prepared.marker);
    assert.equal(log[3].result.helperPid,result.helperPid);
    assert.equal(log[4].operationPhase,'returned','worker returns after native completion');
    assert(log[2].time<=result.setterStarted*1000 && log[3].time>=Math.floor(result.setterReturned*1000));
    Object.assign(summary,{marker:result.prepared.marker,reads:result.reads,nodes:result.nodes,
      attempts:result.attempts.length,nativeElapsedMs:result.nativeElapsedMs,beforeFocus:result.beforeFocus});
  } else {
    assert.equal(before.state.native,start.state.native,'control did not invoke automatic helper');
    if(spec.action==='native') {
      const native=read(`${spec.name}-native.json`);
      assert.equal(native.actionResult,0);
      assert.equal(native.mode,'self');
      assert.equal(native.pid,778);
      const exec=one(actionWindow.filter(row=>row.args[0]==='file' && row.args[1]==='exec' &&
        row.args[2].includes(`/tmp/k57-control-${spec.name}.json`)),'separate native invocation');
      assert(successful(exec),'separate native invocation completed');
    }
  }
  return summary;
}

for(const row of actions) assert.equal(row.args[row.args.indexOf('--vm')+1],'custom-overlay-k57','owned clone only');
const manifest=read('trials.json');
const results=[];
const data=[];
for(const trial of manifest.trials) {
  const samples=Object.fromEntries(['start','before','after'].map(stage=>[stage,capture(`${trial.name}-${stage}`)]));
  results.push(verifyTrial(trial,samples)); data.push({trial,samples});
}
const automatic=results.filter(row=>row.action==='automatic');
assert.equal(new Set(automatic.map(row=>row.marker)).size,automatic.length,'fresh invocation markers');
for(const [earlier,later] of manifest.recreated) {
  assert.notEqual(results.find(row=>row.name===earlier).context,results.find(row=>row.name===later).context,'recreated content identity');
}
const refusalStart=capture('refusal-two-groups-start');
const refusalAfter=capture('refusal-two-groups-after');
assert.equal(JSON.parse(refusalStart.state.tabs).groups.length,2,'unsupported public group count');
assert.equal(JSON.parse(refusalAfter.state.tabs).groups.length,2);
assert.deepEqual(refusalStart.state.files,refusalAfter.state.files);
assert.equal(refusalStart.state.terminal,refusalAfter.state.terminal);
// This attempt failed its intended terminal precondition. Preserve its narrow
// no-dispatch observation, but do not count it as qualified layout acceptance.
assert(!lines(refusalStart.state.terminal).map(row=>row.text).join('').endsWith('REFUSAL_TWO_GROUPS\x1b[B'));
const refused=one(lines(refusalAfter.state.native).filter(row=>row.started*1000>refusalStart.state.time),'one refusal operation');
assert.equal(refused.ok,false);assert.equal(refused.error,'refused("native phase not ready")');
assert.equal(refused.setterStarted,undefined,'unsupported layout never dispatches AX setter');
assert.equal(refused.reads,undefined,'unsupported layout never enters native observation');
assert(refused.ended-refused.started<1,'measured prompt refusal');
const before=read('inputs-before.json');
const after=read('inputs-after.json');
assert.deepEqual(before.files,after.files,'unchanged experimental source/binary inventory');
for(const [path,hash] of Object.entries(before.files)) {
  // Binaries live outside the repository; the retained inventories and guest
  // hashes identify them after the owned clone and build directory are gone.
  if(!path.startsWith('/tmp/'))assert.equal(sha(new URL(`../../../${path}`,base)),hash,`current source bytes: ${path}`);
}
const nativeSubjects=manifest.subjects.automatic;
const mapped={
  '/tmp/k57-native':'/tmp/k57-native-v4',
  '/tmp/k57-node':'/tmp/node-v24.8.0-darwin-arm64/bin/node',
  '/tmp/k57-ax-control':'/tmp/k57-ax-control',
  '/tmp/k43-runtime.mjs':'docs/research/custom-ready-evidence/runtime.mjs',
  '/tmp/k57-probe-state.mjs':'docs/research/custom-overlay-evidence/probe-state.mjs',
  '/tmp/k57-sample-runner.mjs':'docs/research/custom-overlay-evidence/sample-runner.mjs',
  '/Users/admin/.config/modaliser/config.scm':'docs/research/custom-overlay-evidence/fixture/config.scm',
  ...Object.fromEntries(['editorActivation.js','extension.js','server.js'].map(name=>[
    `/tmp/k41-extensions/antony.modaliser-companion-dev/out/src/${name}`,
    `docs/research/custom-overlay-evidence/fixture/${name}`])),
  '/tmp/k41-extensions/antony.modaliser-companion-dev/out/src/bridge.cjs':'docs/research/custom-overlay-evidence/bridge.cjs',
};
for(const [guest,host] of Object.entries(mapped)) assert.equal(nativeSubjects[guest],before.files[host],`source-to-guest identity: ${guest}`);
if(manifest.subjects.original) {
  const originals=read('original/expected-files.json').files;
  for(const [guest,hash] of Object.entries(originals)) {
    const name=guest.endsWith('/config.scm')?'config.scm':guest.endsWith('/package.json')?
      'companion-package.json':guest.split('/').at(-1);
    assert.equal(sha(new URL(`original/${name}`,base)),hash,`retained original source ${name}`);
  }
  const observed=Object.fromEntries(Object.entries(manifest.subjects.original).filter(([path])=>
    path.startsWith('/tmp/k41-extensions/antony.modaliser-companion-dev/') || path==='/Users/admin/.config/modaliser/config.scm'));
  assert.deepEqual(observed,originals,'restored original companion/configuration bytes');
  const controlsBefore=read('control-inputs-before.json');
  assert.deepEqual(controlsBefore.files,read('control-inputs-after.json').files);
  for(const [path,hash] of Object.entries(controlsBefore.files)) assert.equal(sha(new URL(`../../../${path}`,base)),hash);
}
const environment=read('guest-environment.json');
assert.equal(environment.vm,'custom-overlay-k57');
assert.equal(environment.code.version,'1.137.0');
assert.equal(environment.os.exit_code,0);
assert(successful({...environment.pids,response:JSON.parse(environment.pids.stdout)}));
assert(JSON.parse(environment.pids.stdout).stdout.includes('1171     1 /Applications/Modaliser.app/Contents/MacOS/Modaliser'));
assert.equal(sha(new URL('code-package.json',base)),nativeSubjects['/Applications/Visual Studio Code.app/Contents/Resources/app/package.json']);
assert.equal(sha(new URL('code-product.json',base)),nativeSubjects['/Applications/Visual Studio Code.app/Contents/Resources/app/product.json']);
const build=read('build-verification.json');
assert.equal(build.exitCode,0);
assert.equal(build.source,before.files['docs/research/custom-overlay-evidence/native.swift']);
assert.equal(build.rebuilt,build.tested,'rebuilt binary matches tested bytes');
assert.equal(build.tested,nativeSubjects['/tmp/k57-native']);
const stop=read('clone-stop.json');
assert.deepEqual(stop.args,['vm','stop','custom-overlay-k57','--json']);
assert.equal(stop.status,0);
assert.deepEqual(JSON.parse(stop.stdout),{id:'custom-overlay-k57',ok:true,schema_version:'1.0',stopped:true},'owned clone stopped');
const archive=read('exploratory-index.json');
assert.equal(sha(new URL(archive.archive,base)),archive.sha256,'preserved exploratory archive');
const sample=data.find(row=>row.trial.action==='automatic');
const attacks={
  untrusted: copy=>{image(copy.after.runtime).value.events.filter(e=>e.code==='Space').forEach(e=>{e.trusted=false;});},
  noScroll: copy=>{image(copy.after.runtime).value.scroll.y=image(copy.before.runtime).value.scroll.y;},
  zoomDrift: copy=>{image(copy.after.runtime).value.image.zoom='2';},
  terminalBytes: copy=>{copy.after.state.terminal+='{}\n';},
  subjectDrift: copy=>{copy.after.state.files['/tmp/k57-native']='changed';},
  commonSubjectDrift: copy=>{for(const s of Object.values(copy))s.state.files['/tmp/k57-native']='same wrong bytes';},
  failedSampler: copy=>{copy.after.stateCompletion.status=1;},
  wrongSlot: copy=>{let rows=lines(copy.before.state.native);rows.at(-1).prepared.slot=1;copy.before.state.native=rows.map(JSON.stringify).join('\n');},
  nativeFailure: copy=>{let rows=lines(copy.before.state.native);rows.at(-1).setterResult=-25202;copy.before.state.native=rows.map(JSON.stringify).join('\n');},
  earlyWorkerReturn: copy=>{let rows=lines(copy.before.state.companion);const i=rows.findLastIndex(row=>row.phase==='activation-returned');[rows[i-1],rows[i]]=[rows[i],rows[i-1]];copy.before.state.companion=rows.map(JSON.stringify).join('\n');},
};
for(const [name,mutate] of Object.entries(attacks)) {
  const copy=structuredClone(sample.samples);mutate(copy);
  assert.throws(()=>verifyTrial(sample.trial,copy),undefined,`reject ${name}`);
}
console.log(JSON.stringify({ok:true,results,mutationControls:Object.keys(attacks),
  twoGroupObservation:{groups:2,nativeDispatch:false,freshTerminal:false,qualifiedLayoutRefusal:false,
    elapsedMs:(refused.ended-refused.started)*1000},
  failedOuterActionsRetained:actions.filter(row=>!successful(row)).length},null,2));
