#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, appendFileSync, openSync, closeSync } from 'node:fs';
import { resolve, join } from 'node:path';
// k218 copy: retain original launcher and receipts; use k213's complete ancestry.
import { classifyNative } from "file:///Users/antony/Development/Modaliser/docs/research/custom-permission-row-evidence/tools/native-receipt.mjs";
import { SettingsHelper } from "file:///Users/antony/Development/Modaliser/docs/research/custom-permission-row-evidence/tools/composition/settings-helper.mjs";
if(process.argv.includes('--help')) {
 console.log(`Guest-only Settings semantic helper. No foreground or pointer fallback.
Usage: node helper.mjs <inspect|absent|off|on|remove|add> <config.json> <new-output-directory>
Config: codePID, settingsPID, nativeExecutable, identity {path,bundleID,requirement,sha256},
 binding {rowRole,parentRoles:observed roles,confirmation:boolean,later:boolean,
 pickerTitle,confirmationTitle,laterTitle}.
Output: exclusive directory with request.json, journal.jsonl, native JSON receipts and screenshots.
Later applies only after a checkbox press (off/on or enabling an added row).
Exit: 0 sequence completed (inspect evidenceComplete); 1 refused/partial. Never retry a mutation after failure.
Example: node helper.mjs inspect /tmp/guest-helper.json /tmp/helper-inspect-1
Example: node helper.mjs remove /tmp/guest-helper.json /tmp/helper-remove-1
Only invoke within the protocol's pinned owned guest. This helper cannot admit a
measurement; the consuming driver must validate readiness and reservation first.`);
 process.exit(0);
}
let output,ownsOutput=false;const nativeCalls=[];let evidenceComplete=true;
try {
 const [mode,configPath,out,...extra]=process.argv.slice(2);
 if(!mode||!configPath||!out||extra.length)throw Error('see --help for required arguments');
 const config=JSON.parse(readFileSync(configPath,'utf8'));
 output=resolve(out);mkdirSync(output);ownsOutput=true; // Exclusive output ownership; never append to a predecessor.
 const journal=entry=>{
  // The controller deliberately continues semantic steps after capture failure.
  // Its caught failure must still reach both the CLI and the final receipt.
  if(entry.phase==='capture-failed')evidenceComplete=false;
  appendFileSync(join(output,'journal.jsonl'),JSON.stringify(entry)+'\n');
 };
 writeFileSync(join(output,'request.json'),JSON.stringify({mode,config},null,2),{flag:'wx'});
 let serial=0;
 let nativeAnchor=0, localAnchor=performance.now()/1000;
 const now=()=>nativeAnchor+performance.now()/1000-localAnchor;
 function native(operation,target,deadline) {
  const sequence=++serial;const request={operation,target,deadline,settingsPID:config.settingsPID,codePID:config.codePID,identity:config.identity};
  journal({phase:'native-launch',sequence,time:now(),request});
  // No timeout: a deadline stops new calls; it cannot complete an entered AX call.
  const stdoutPath=join(output,`${sequence}.stdout`), stderrPath=join(output,`${sequence}.stderr`);
  const stdoutFD=openSync(stdoutPath,'wx'), stderrFD=openSync(stderrPath,'wx');
  let result;
  try {
   result=spawnSync(config.nativeExecutable,[],{input:JSON.stringify(request),encoding:'utf8',stdio:['pipe',stdoutFD,stderrFD]});
  } finally {closeSync(stdoutFD);closeSync(stderrFD);}
  journal({phase:'native-complete',sequence,time:now(),status:result.status,signal:result.signal,error:result.error?.message});
  if(['press','select'].includes(operation)){const outcome={sequence,operation,...classifyNative(readFileSync(stderrPath,'utf8'),result)};nativeCalls.push(outcome);journal({phase:'native-outcome',...outcome});}
  if(result.status!==0||result.error)throw Error(`native operation failed; preserve ${sequence}.stderr; no retry`);
  return JSON.parse(readFileSync(stdoutPath,'utf8'));
 }
 // Anchor at the returned native sample, deliberately excluding reply transit.
 // The resulting native deadline is conservative; process launch cannot renew it.
 const clock=native('clock');nativeAnchor=clock.uptime;localAnchor=performance.now()/1000;
 const io={now,journal,identity:async()=>native('identity'),snapshot:async deadline=>native('snapshot',undefined,deadline),mutate:async(t,op,deadline)=>native(op,t,deadline),sleep:seconds=>new Promise(r=>setTimeout(r,seconds*1000)),
  capture:async()=>{
   return;
   const name=`screen-${++serial}.png`;journal({phase:'capture-enter',name,time:now()});
   const result=spawnSync('/usr/sbin/screencapture',['-x',join(output,name)],{encoding:'utf8'});
   journal({phase:'capture-return',name,time:now(),status:result.status,stderr:result.stderr,error:result.error?.message});
  if(result.status!==0||result.error)throw Error('screen capture failed');
   return name;
  }};
 const value=await new SettingsHelper(io,config).run(mode);
 writeFileSync(join(output,'result.json'),JSON.stringify({completed:true,value,nativeCalls,evidenceComplete,nativeAdmission:false,nativeQualification:false}),{flag:'wx'});
 console.log(JSON.stringify({completed:true,output,nativeCalls,evidenceComplete,nativeAdmission:false,nativeQualification:false}));
} catch(error) {
 // An exclusive directory failure must never write into the existing evidence root.
 const failure={completed:false,error:error.message,nativeCalls,evidenceComplete:false,nativeAdmission:false,nativeQualification:false};
 if(ownsOutput)writeFileSync(join(output,'result.json'),JSON.stringify(failure),{flag:'wx'});
 console.error(JSON.stringify(failure));process.exitCode=1;
}
