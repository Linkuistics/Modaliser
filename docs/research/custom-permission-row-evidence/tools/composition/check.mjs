#!/usr/bin/env node
// Offline only. Builds the already-revalidated Foundation guard extraction.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdirSync,readFileSync,writeFileSync,readdirSync } from 'node:fs';
import { resolve,join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { controls,rejectingControls,historyControls,native,nativeRuns } from './controls.mjs';
const tools='docs/research/custom-permission-row-evidence/tools';
const local=`${tools}/composition`;
const prior=`${tools}/native-guards-k212`;
const history='docs/research/custom-permission-entry-history-evidence/procedure/actions.jsonl';
const helper=`${local}/settings-helper.mjs`;
const json=p=>JSON.parse(readFileSync(p,'utf8'));
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const write=(p,value)=>writeFileSync(p,JSON.stringify(value,null,2)+'\n',{flag:'wx'});
function command(executable,args,input) {
 const r=spawnSync(executable,args,{input,encoding:'utf8',maxBuffer:16*1024*1024});
 return {executable,args,status:r.status,signal:r.signal,error:r.error?.message,stdout:r.stdout,stderr:r.stderr};
}
function sameInventory(a,b,context) {
 const paths={missing:Object.keys(a).filter(p=>!(p in b)),added:Object.keys(b).filter(p=>!(p in a)),changed:Object.keys(a).filter(p=>p in b&&a[p]!==b[p])};
 assert(Object.values(paths).every(a=>a.length===0),`${context}: ${JSON.stringify(paths)}`);
}
function inventory() {
 const retained=json(`${prior}/result.json`);
 const paths=new Set([...Object.keys(retained.inputs),...Object.keys(retained.receipts).map(p=>`${prior}/${p}`),`${prior}/result.json`,
  `${local}/check.mjs`,`${local}/controls.mjs`,helper,`${local}/COMPOSITION.md`,history,process.execPath]);
 return Object.fromEntries([...paths].sort().map(p=>[p,hash(p)]));
}
function prerequisites(save) {
 for(const [name,args] of [
  ['k203',['docs/research/custom-permission-row-evidence/repaired/verify-instrument.mjs']],
  ['k207',[`${tools}/check-helper.mjs`,'--verify',`${tools}/receipts-k207`]],
  ['k212',[`${tools}/check-native-guards.mjs`,'--verify',prior]],
 ]){const r=command(process.execPath,args);save(`${name}-revalidate.json`,r);assert.equal(r.status,0,`${name}: ${r.stderr}`);assert.equal(JSON.parse(r.stdout).revalidated,true);}
}
async function measure(executable) {
 nativeRuns.length=0;
 const positive=await controls(helper,executable);
 const rejecting=await rejectingControls(helper,executable,positive.requests);
 const mapped=await historyControls(helper,executable,history);
 // Preserve an executable regression on original frozen bytes. It must be the
 // missing AXWindow ancestor, after native acceptance, not an unrelated failure.
 const original=command(process.execPath,[`${local}/controls.mjs`,`${tools}/settings-helper.mjs`,executable]);
 assert.equal(original.status,1);assert(original.stderr.includes('complete ancestors: nested sheet/3/select/file:///Applications'));assert(original.stderr.includes("role: 'AXWindow'"));
 const add=positive.requests.find(x=>x.request.target.label==='Add');
 const truncated=structuredClone(add);truncated.name='short Add chain';truncated.request.target.parents.pop();
 // Native alone accepts this corruption, which is why the composed check exists.
 const boundary=native(executable,[truncated]);assert.deepEqual(boundary,[{name:'short Add chain',error:null}]);
 const {SettingsHelper}=await import(pathToFileURL(resolve(helper)).href);
 let entered=0;const h=new SettingsHelper({now:()=>0,journal:()=>{},mutate:async()=>{entered++;return {error:0};}},{});h.deadline=15;h.mutations=new Set();
 await assert.rejects(h.mutate(truncated.request.target,'press','add'),{message:'incomplete semantic parent chain'});assert.equal(entered,0);
 return {positive,rejecting,history:mapped,boundary:{request:truncated.request,nativeAlone:boundary[0],composedError:'incomplete semantic parent chain',nativeGuardCalls:entered},
  nativeRuns:[...nativeRuns],regression:{...original,reason:'complete ancestors: nested sheet/3/select/file:///Applications'}};
}
async function main() {
 if(process.argv.includes('--help')){console.log(`Build/replay offline SettingsHelper → unchanged Swift guard controls. No UI or guest.
Usage: node ${local}/check.mjs <new-output-directory>
       node ${local}/check.mjs --verify <retained-output-directory>
Examples:
  node ${local}/check.mjs /tmp/composition-new
  node ${local}/check.mjs --verify ${tools}/composition-k213
Exit 0: exact synthetic controls pass; 1: failure. Never grants native admission.
Build creates an exclusive directory; preserve failures and choose a new path.
Verify writes nothing and compares every retained measurement item.
Requires original k203/k207/k212 inputs, their /tmp binaries, Node and swiftc.
See COMPOSITION.md for field mapping, history gaps, copied controller and limits.`);return;}
 const verify=process.argv[2]==='--verify';assert.equal(process.argv.length,verify?4:3,'see --help');
 const output=resolve(process.argv[verify?3:2]);
 const before=inventory();
 if(!verify)mkdirSync(output);
 const save=(name,data)=>{if(!verify)write(join(output,name),data);};
 const receipt=verify?json(join(output,'result.json')):null;
 if(verify){
  sameInventory(receipt.inputs,before,'current inputs');
  assert.equal(receipt.passed,true);assert.equal(receipt.nativeAdmission,false);assert.equal(receipt.nativeQualification,false);assert.equal(receipt.guestSlotsReserved,0);
  assert.deepEqual(readdirSync(output).sort(),[...Object.keys(receipt.outputs),'result.json'].sort());
  for(const [p,digest] of Object.entries(receipt.outputs))assert.equal(hash(join(output,p)),digest,p);
  sameInventory(before,json(join(output,'inputs-before.json')),'before freeze');
  sameInventory(before,json(join(output,'inputs-after.json')),'after freeze');
 }
 save('inputs-before.json',before);
 prerequisites(save);
 const source=readFileSync(`${prior}/guards.swift`,'utf8');
 const executable=join(output,'guards');
 if(verify)assert.equal(readFileSync(join(output,'guards.swift'),'utf8'),source);
 else {
  writeFileSync(join(output,'guards.swift'),source,{flag:'wx'});
  const version=command('swiftc',['--version']);save('swift-version.json',version);assert.equal(version.status,0);
  const build=command('swiftc',[join(output,'guards.swift'),'-o',executable]);save('guards-build.json',build);assert.equal(build.status,0,build.stderr);
 }
 const measurements=await measure(executable);
 for(const [name,data] of Object.entries(measurements)) {
  if(verify)assert.deepEqual(json(join(output,`${name}.json`)),JSON.parse(JSON.stringify(data)),`${name} replay`);
  else save(`${name}.json`,data);
 }
 const after=inventory();sameInventory(before,after,'inputs changed during run');save('inputs-after.json',after);
 const summary={task:'custom-native-permission-helper-composition-k213',passed:true,positiveRequests:measurements.positive.requests.length,rejectingControls:measurements.rejecting.length,
  historyGaps:measurements.history.gaps.length,nativeAdmission:false,nativeQualification:false,guestSlotsReserved:0};
 if(!verify){const outputs=Object.fromEntries(readdirSync(output).sort().map(p=>[p,hash(join(output,p))]));write(join(output,'result.json'),{...summary,inputs:before,outputs});}
 console.log(JSON.stringify({...summary,revalidated:verify,output}));
}
try{await main();}catch(error){console.error(JSON.stringify({code:'COMPOSITION_CHECK_FAILED',error:error.message,action:'Inspect preserved receipts; restore exact inputs or use a new build directory. See --help.',nativeAdmission:false}));process.exitCode=1;}
