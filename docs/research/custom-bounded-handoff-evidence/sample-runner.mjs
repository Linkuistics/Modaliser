// Read-only measurement supervisor in the owned guest. No activation or input.
// Record actual child return independently of TestAnyware's outer launcher.
import { spawnSync } from 'node:child_process';
import { openSync, closeSync, writeFileSync } from 'node:fs';
const [id,stage,mode]=process.argv.slice(2);
if(!/^[a-z0-9-]+$/.test(id??'') || !['runtime','state'].includes(stage) ||
  !['read','listen'].includes(mode))throw new Error('invalid sample');
const output=stage==='runtime'?`/tmp/k43-runtime-${id}.json`:`/tmp/k57-${id}.json`;
const args=stage==='runtime'?['/tmp/k43-runtime.mjs',id,mode]:['/tmp/k57-probe-state.mjs'];
const stdout=openSync(stage==='state'?output:`/tmp/k57-${id}-stdout.txt`,'w');
const stderr=openSync(`/tmp/k57-${id}-stderr.txt`,'w');
const started=Date.now();
const child=spawnSync('/tmp/k57-node',args,{stdio:['ignore',stdout,stderr]});
closeSync(stdout);closeSync(stderr);
writeFileSync(`/tmp/k57-complete-${id}.json`,JSON.stringify({id,stage,mode,output,args,
  started,ended:Date.now(),status:child.status,signal:child.signal,error:child.error?.message??null})+'\n');
