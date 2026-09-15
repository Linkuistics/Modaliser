import assert from 'node:assert/strict';
import { classifyNative } from './native-receipt.mjs';
const enter={phase:'native-enter'},returned=error=>({phase:'native-return',receipt:{error}});
const cases=[
 ['refused-before-entry',[],1],
 ['entered-without-return',[enter],1],
 ['returned-error',[enter,returned(-25204)],0],
 ['returned-success',[enter,returned(0)],0],
 ['returned-success-process-failed',[enter,returned(0)],1],
];
for(const [classification,rows,status]of cases)assert.equal(classifyNative(rows.map(x=>JSON.stringify(x)).join('\n'),{status}).classification,classification);
assert.equal(classifyNative('{bad',{status:1}).classification,'indeterminate-prefix');
assert.equal(classifyNative(JSON.stringify(returned(0)),{status:0}).classification,'indeterminate-prefix');
console.log(JSON.stringify({passed:true,cases:cases.map(x=>x[0]).concat(['malformed-prefix','orphan-return']),nativeAdmission:false,nativeQualification:false}));
