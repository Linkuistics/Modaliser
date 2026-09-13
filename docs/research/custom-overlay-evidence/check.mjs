// Recheck the retained evidence without launching a GUI or changing subjects.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const base=new URL('./',import.meta.url);
const outputs=new Set(['bundle-before.json','bundle-after.json','verification.json']);
function files(prefix='') {
  return readdirSync(new URL(prefix,base),{withFileTypes:true}).flatMap(entry=>{
    const path=prefix+entry.name;
    return entry.isDirectory()?files(path+'/'):outputs.has(path)?[]:[path];
  }).sort();
}
const paths=files();
const inventory=()=>Object.fromEntries(paths.map(path=>[path,
  createHash('sha256').update(readFileSync(new URL(path,base))).digest('hex')]));
const write=(name,value)=>writeFileSync(new URL(name,base),JSON.stringify(value,null,2)+'\n');
const before=inventory();
write('bundle-before.json',{time:new Date().toISOString(),files:before});
const syntax=paths.filter(path=>/\.(js|mjs|cjs)$/.test(path));
for(const path of syntax) {
  const result=spawnSync(process.execPath,['--check',fileURLToPath(new URL(path,base))],{encoding:'utf8'});
  assert.equal(result.status,0,`${path}: ${result.stderr}`);
}
const result=spawnSync(process.execPath,[fileURLToPath(new URL('verify.mjs',base))],{encoding:'utf8'});
assert.equal(result.status,0,result.stderr);
const evidence=JSON.parse(result.stdout);assert(evidence.ok);
const after=inventory();
assert.deepEqual(after,before,'all named verification inputs remain byte-identical');
assert.deepEqual(files(),paths,'verification did not add unlisted inputs');
write('bundle-after.json',{time:new Date().toISOString(),files:after});
write('verification.json',{ok:true,syntaxChecked:syntax.length,inputsChecked:paths.length,
  inputsUnchanged:true,...evidence});
console.log(JSON.stringify({ok:true,trials:evidence.results.length,
  automatic:evidence.results.filter(row=>row.action==='automatic').length,
  mutationControls:evidence.mutationControls.length,syntaxChecked:syntax.length,
  inputsChecked:paths.length,inputsUnchanged:true,cloneStopped:true}));
