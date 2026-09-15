import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
const root='docs/research/custom-permission-row-evidence/tools';
const paths=[...['settings-helper.mjs','helper.mjs','native-receipt.mjs','native-receipt-controls.mjs','SettingsAX.swift','helper-controls.mjs','check-helper.mjs','HELPER.md','history/PermissionStimulus.swift'].map(p=>`${root}/${p}`),
 'docs/research/custom-permission-entry-history-evidence/procedure/PermissionStimulus.swift',
 'docs/research/custom-permission-entry-history-evidence/procedure/actions.jsonl',
 'docs/specs/native-permission-row-entry.md'];
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const inventory=()=>Object.fromEntries(paths.map(p=>[p,hash(p)]));
if(process.argv.includes('--help')) {
 console.log('Offline helper controls/build. No guest or UI is launched.\nUsage: node '+root+'/check-helper.mjs <new-receipt-directory>\nRevalidate: node '+root+'/check-helper.mjs --verify <receipt-directory>\nExample: node '+root+'/check-helper.mjs /tmp/k204-helper-check\nExit 0: controls and build passed; 1: failed. Use a fresh output path; failed receipts remain.');process.exit(0);
}
const verify=process.argv[2]==='--verify';const output=resolve(process.argv[verify?3:2]??'');
assert(process.argv.length===(verify?4:3),'see --help');
function run(name,command,args,input) {
 const r=spawnSync(command,args,{encoding:'utf8',input});
 writeFileSync(join(output,`${name}.json`),JSON.stringify({command,args,status:r.status,signal:r.signal,error:r.error?.message,stdout:r.stdout,stderr:r.stderr},null,2),{flag:'wx'});
 assert.equal(r.status,0,`${name} failed; retained receipt`);return r.stdout;
}
if(verify) {
 const result=JSON.parse(readFileSync(join(output,'result.json')));
 assert.equal(result.passed,true);assert.deepEqual(result.inputs,inventory());
 for(const [path,digest]of Object.entries(result.receipts))assert.equal(hash(join(output,path)),digest,path);
 assert.deepEqual(JSON.parse(readFileSync(join(output,'inputs-after.json'))),result.inputs);
 assert.equal(hash(join(output,'SettingsAX')),result.binarySHA256);
 assert.equal(result.nativeAdmission,false);assert.equal(result.nativeQualification,false);assert.equal(result.guestSlotsReserved,0);
 console.log(JSON.stringify({revalidated:true,controls:result.controls,nativeAdmission:false}));
} else {
 mkdirSync(output);const before=inventory();writeFileSync(join(output,'inputs-before.json'),JSON.stringify(before,null,2),{flag:'wx'});
 assert.equal(before[`${root}/history/PermissionStimulus.swift`],before['docs/research/custom-permission-entry-history-evidence/procedure/PermissionStimulus.swift']);
 const controls=JSON.parse(run('controls',process.execPath,[`${root}/helper-controls.mjs`]));
 run('native-receipt-controls',process.execPath,[`${root}/native-receipt-controls.mjs`]);
 run('swift-version','swiftc',['--version']);run('sdk','xcrun',['--show-sdk-path']);
 run('build','swiftc',[`${root}/SettingsAX.swift`,'-o',join(output,'SettingsAX')]);
 const clock=JSON.parse(run('native-clock',join(output,'SettingsAX'),[],JSON.stringify({operation:'clock'})));
 assert(clock.uptime>0); // Only the non-GUI native clock branch is invoked.
 run('help',process.execPath,[`${root}/helper.mjs`,'--help']);
 const source=readFileSync(`${root}/settings-helper.mjs`,'utf8');
 const needle="if(actual[k]!==expected[k])",replacement="if(false)";
 assert.equal(source.split(needle).length,2);
 const mutant=source.replace(needle,replacement),mutantPath=join(output,'mutant-settings-helper.mjs');
 writeFileSync(mutantPath,mutant,{flag:'wx'});
 const lines=source.split('\n'),line=lines.findIndex(x=>x.includes(needle));
 const patch=`--- settings-helper.mjs\n+++ mutant-settings-helper.mjs\n@@ -${line+1},1 +${line+1},1 @@\n-${lines[line]}\n+${lines[line].replace(needle,replacement)}\n`;
 writeFileSync(join(output,'mutant.patch'),patch,{flag:'wx'});
 const mutation=spawnSync(process.execPath,[`${root}/helper-controls.mjs`,mutantPath],{encoding:'utf8'});
 const mutationResult=JSON.parse(mutation.stdout);
 writeFileSync(join(output,'mutant-control.json'),JSON.stringify({status:mutation.status,stdout:mutation.stdout,stderr:mutation.stderr,sourceSHA256:hash(mutantPath)},null,2),{flag:'wx'});
 assert.equal(mutation.status,1);
 assert.deepEqual(mutationResult.results.filter(x=>!x.passed).map(x=>x.name),['wrong installed identity']);
 assert.equal(mutationResult.results.find(x=>x.name==='wrong path').passed,true);
 const after=inventory();writeFileSync(join(output,'inputs-after.json'),JSON.stringify(after,null,2),{flag:'wx'});assert.deepEqual(after,before);
 const receipts=Object.fromEntries(['controls','swift-version','sdk','build','native-clock','help','native-receipt-controls','mutant-control','inputs-before','inputs-after'].map(n=>[n+'.json',hash(join(output,n+'.json'))]));
 receipts['mutant.patch']=hash(join(output,'mutant.patch'));receipts['mutant-settings-helper.mjs']=hash(mutantPath);
 const result={schema:1,passed:true,controls:controls.results,inputs:before,receipts,binarySHA256:hash(join(output,'SettingsAX')),nativeAdmission:false,nativeQualification:false,guestSlotsReserved:0};
 writeFileSync(join(output,'result.json'),JSON.stringify(result,null,2),{flag:'wx'});
 console.log(JSON.stringify({passed:true,controls:controls.results.length,output,nativeAdmission:false}));
}
