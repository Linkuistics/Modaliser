// Exercise failed-prefix retention using the exact runner with only its process
// boundary and output destinations replaced. No real toolchain command runs.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here=fileURLToPath(new URL('.',import.meta.url));
const directory=mkdtempSync(join(tmpdir(),'permission-audit-failure-'));
try {
  let source=readFileSync(new URL('run-audit.mjs',import.meta.url),'utf8');
  const substitute=(from,to)=>{assert.equal(source.split(from).length,2,from);source=source.replace(from,to);};
  substitute("from './audit.mjs'",'from '+JSON.stringify(new URL('audit.mjs',import.meta.url).href));
  substitute("const here = fileURLToPath(new URL('.',import.meta.url));",'const here = '+JSON.stringify(here)+';');
  substitute("const resultPath = join(here,'audit-result.json');",'const resultPath = '+JSON.stringify(join(directory,'audit-result.json'))+';');
  substitute("const directory=join(here,'audit-run');",'const directory = '+JSON.stringify(join(directory,'audit-run'))+';');
  substitute('const result=spawnSync(command,args,{cwd,env:environment,encoding:\'utf8\',timeout:55000,maxBuffer:16*1024*1024});',
    "const result={status:23,signal:null,stdout:'tool output before failure',stderr:'controlled tool failure'};");
  const file=join(directory,'runner.mjs');writeFileSync(file,source);
  const run=spawnSync(process.execPath,[file,'freeze'],{encoding:'utf8'});
  assert.equal(run.status,1,run.stdout+run.stderr);
  const receipt=join(directory,'audit-run/toolchain-0-receipt.json');
  assert(existsSync(receipt),'failed tool command receipt must be retained');
  const value=JSON.parse(readFileSync(receipt));
  assert.equal(value.command,'swift'); assert.equal(value.status,23);
  assert.equal(value.stdout,'tool output before failure');assert.equal(value.stderr,'controlled tool failure');
  assert(!existsSync(join(directory,'audit-result.json')),'failed run must not publish a passing result');
  console.log(JSON.stringify({failedToolReceiptRetained:true,passingResultAbsent:true,nativeQualification:false}));
} finally {rmSync(directory,{recursive:true,force:true});}
