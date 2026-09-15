// Counterexamples supplied by the one bounded instrument review.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { verifyWitness } from './witness-oracle.mjs';
const root = new URL('.', import.meta.url);
const trace = JSON.parse(readFileSync(new URL('trace-check.json',root))).results
  .find(row=>row.mode==='recovery').snapshot.permissionWitness;
const insertAfter=(events,stage,row)=>{events.splice(events.findIndex(e=>e.stage===stage)+1,0,row);return events;};
const cases=[
  ['loss-before-enable',events=>insertAfter(events,'resume-admitted',
    {stage:'loss',revision:'2',alreadySuspended:false}),/tap enable lacks current resume admission/],
  ['missing-type-ids',events=>{const row=events.find(e=>e.stage==='native-verdict'&&e.verdict==='usable');
    delete row.valueType;delete row.stringType;return events;},/native classification/],
  ['null-type-ids',events=>{const row=events.find(e=>e.stage==='native-verdict'&&e.verdict==='usable');
    row.valueType=null;row.stringType=null;return events;},/native classification/],
  ['stop-before-admission',events=>insertAfter(events,'worker-result',
    {stage:'worker-stopped',pending:true}),/stopped result mislabeled|observation after stop/],
  ['stop-before-usable-admission',events=>{const i=events.findIndex(e=>e.stage==='usable-admission');
    events.splice(i,0,{stage:'worker-stopped',pending:true});return events;},/usable admission lacks live usable result/],
];
const results=[];
for(const [name,mutate,reason] of cases) {
  const events=mutate(structuredClone(trace.events));events.forEach((row,index)=>row.seq=String(index+1));
  let failure;
  try {verifyWitness([{events,lastSequence:String(events.length),dropped:'0'}]);}
  catch(error){failure=String(error);}
  results.push({name,accepted:!failure,failure,expectedReason:reason.source});
}
const red=process.argv[2]==='red';
writeFileSync(new URL(red?'review-red.json':'review-check.json',root),JSON.stringify({results},null,2)+'\n');
for(const row of results){assert(!row.accepted,row.name+': corrupted evidence accepted');assert(new RegExp(row.expectedReason).test(row.failure),row.failure);}
console.log('Five review counterexamples rejected for their intended reasons.');
