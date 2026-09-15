// One immutable baseline-control run, or read-only revalidation of its receipt.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { auditSubject, enumerate, sha256 } from './audit.mjs';

const here = fileURLToPath(new URL('.',import.meta.url));
const repo = resolve(here,'../../../..');
const resultPath = join(here,'audit-result.json');
const mode = process.argv[2] ?? 'revalidate';
const json = path => JSON.parse(readFileSync(path));
const digest = path => sha256(readFileSync(path));
const write = (path,value) => writeFileSync(path,JSON.stringify(value,null,2)+'\n',{flag:'wx'});
const environment = {...process.env,DEVELOPER_DIR:'/Library/Developer/CommandLineTools'};
const scripts = ['native-read-check','access-check','tap-cleanup-check','escape-check',
  'replay-check','arbitration-check','trace-check','review-controls'];
const outputs = ['native-read-check.json','access-check.json','tap-cleanup-check.json',
  'escape-check.json','replay-check.json','trace-check.json','review-check.json'];
const localInputs = ['audit.mjs','audit-check.mjs','audit-runner-check.mjs','run-audit.mjs','copy-map.json',
  'README.md','audit-red.log','audit-coverage-red.log','audit-runner-red.log','review.json'];
const subjects = () => {
  const subject = auditSubject(repo,json(join(here,'copy-map.json')));
  for (const file of localInputs) subject.inputs[relative(repo,join(here,file))]=digest(join(here,file));
  for (const path of ['docs/specs/native-permission-row-entry.md',
    'docs/research/custom-native-permission-verdict-instrument.md']) subject.inputs[path]=digest(join(repo,path));
  return subject;
};
function run(command,args,cwd) {
  const started = new Date().toISOString();
  const result=spawnSync(command,args,{cwd,env:environment,encoding:'utf8',timeout:55000,maxBuffer:16*1024*1024});
  return {command,args,cwd,started,finished:new Date().toISOString(),status:result.status,
    signal:result.signal,error:result.error?.message??null,stdout:result.stdout,stderr:result.stderr};
}
function requireSuccess(receipt) {
  assert.equal(receipt.error,null,receipt.error??'');
  assert.equal(receipt.status,0,receipt.stdout+receipt.stderr);
}
function tree(directory) {
  return Object.fromEntries(enumerate(directory).filter(path=>!outputs.includes(relative(directory,path)))
    .map(path=>[relative(directory,path),digest(path)]));
}
try {
  if (mode === '--help') {
    console.log(`Audit the frozen permission subject; no app or guest is launched.
Usage: node docs/research/custom-permission-row-evidence/repaired/run-audit.mjs [freeze|revalidate]
  freeze      Run copied inert controls once; refuses existing output directories.
  revalidate  Default. Verify exact retained input/receipt hashes without rerunning tests.
Outputs JSON. Exit 0 means this offline audit passed; exit 1 means failure.
A missing temporary binary is an explicit limit; changed bytes fail. Neither mode grants native admission.
An interrupted freeze retains its partial run and must not be overwritten; inspect it before making a new experiment copy.
Examples:
  node docs/research/custom-permission-row-evidence/repaired/run-audit.mjs freeze
  node docs/research/custom-permission-row-evidence/repaired/run-audit.mjs revalidate`);
  } else if (mode === 'revalidate') {
    const result=json(resultPath);
    assert.equal(result.passed,true); assert.equal(result.nativeAdmission,false); assert.equal(result.nativeQualification,false);
    const current=subjects();
    assert.deepEqual(current.inputs,result.inputsBefore,'input drift since frozen audit');
    assert.deepEqual(result.inputsBefore,result.inputsAfter,'run inputs changed');
    for (const [path,hash] of Object.entries(result.receipts)) assert.equal(digest(join(repo,path)),hash,'receipt drift: '+path);
    for (const path of result.commandReceipts) requireSuccess(json(join(repo,path)));
    console.log(JSON.stringify({revalidated:true,commands:result.commandReceipts.length,nativeAdmission:false,nativeQualification:false}));
  } else {
    assert.equal(mode,'freeze','use --help for modes');
    assert(!existsSync(resultPath),'audit already sealed; use revalidate');
    const directory=join(here,'audit-run');
    mkdirSync(directory); // Exclusive run ownership; never overwrite a failed prefix.
    const before=subjects();
    const receiptPaths=[];
    const commandReceipts=[];
    const retain=(name,value,isCommand=false)=>{
      const path=join(directory,name+'.json');write(path,value);receiptPaths.push(path);
      if(isCommand)commandReceipts.push(relative(repo,path));
    };
    const tools=[];
    for(const [command,args] of [['swift',['--version']],['node',['--version']],['xcrun',['--show-sdk-path']],['sw_vers',[]],['uname',['-m']]]) {
      const receipt=run(command,args,repo);
      retain('toolchain-'+tools.length+'-receipt',receipt,true);
      tools.push(receipt);requireSuccess(receipt);
    }
    retain('toolchain',tools);
    const checks=run(process.execPath,[join(here,'audit-check.mjs')],repo);
    retain('audit-controls',checks,true);requireSuccess(checks);
    const failureCheck=run(process.execPath,[join(here,'audit-runner-check.mjs')],repo);
    retain('audit-runner-controls',failureCheck,true);requireSuccess(failureCheck);
    const temporary=mkdtempSync(join(tmpdir(),'permission-baseline-controls-'));
    try {
      cpSync(join(here,'baseline'),temporary,{recursive:true});
      const tempBefore=tree(temporary);
      retain('temporary-inputs-before',tempBefore);
      for(const script of scripts) {
        const receipt=run(process.execPath,[join(temporary,script+'.mjs')],repo);
        retain(script+'-receipt',receipt,true);requireSuccess(receipt);
        process.stderr.write(script+': passed\n');
      }
      for(const output of outputs) retain('output-'+output.slice(0,-5),json(join(temporary,output)));
      const tempAfter=tree(temporary);retain('temporary-inputs-after',tempAfter);
      assert.deepEqual(tempAfter,tempBefore,'temporary control source changed or unexpected output appeared');
    } finally { rmSync(temporary,{recursive:true,force:true}); }
    const after=subjects();
    assert.deepEqual(after,before,'audit inputs changed while controls ran');
    write(resultPath,{schema:1,task:'custom-native-permission-subject-audit-k200',passed:true,
      ...before,inputs:undefined,inputsBefore:before.inputs,inputsAfter:after.inputs,
      commandReceipts,receipts:Object.fromEntries(receiptPaths.map(path=>[relative(repo,path),digest(path)])),
      scope:'Copied baseline and retained build provenance; controlled OS/evaluator boundaries only.',
      toolchainLimit:'Compiler/SDK versions and location are recorded, not a byte inventory of the installed SDK.',
      handoff:'custom-native-permission-causal-instrument-k201 must implement and build the causal stream before k192 admission.'});
    console.log(JSON.stringify({passed:true,commands:commandReceipts.length,nativeAdmission:false,nativeQualification:false}));
  }
} catch(error) {
  console.error(JSON.stringify({code:'AUDIT_FAILED',message:error.message,
    action:'Inspect the named input or retained partial run. Preserve predecessor evidence; do not treat this as native admission.'}));
  process.exitCode=1;
}
