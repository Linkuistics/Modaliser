import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const identity = {path:'/Applications/Modaliser.app',bundleID:'test.modaliser',requirement:'test requirement',sha256:'a'.repeat(64)};
const binding = {rowRole:'AXRow',parentRoles:['AXGroup','AXScrollArea'],confirmation:false,later:false,pickerTitle:'Choose an application',confirmationTitle:'Remove Modaliser?',laterTitle:'Restart advisory'};
const node = (role, extra={}, children=[]) => ({role,enabled:true,actions:[],...extra,children});
const button = label => node('AXButton',{label,title:label,actions:['AXPress']});
const row = () => node('AXRow',{enabled:false,url:'file:///Applications/Modaliser.app',selectable:true,selected:false},[node('AXCheckBox',{identifier:'Modaliser_Toggle',value:1,actions:['AXPress']})]);

// Independently reproduce SettingsAX.walk's numeric child-index paths and records.
// Never derive expected ancestors or native records from SettingsHelper.flat.
export function observe(roots, nativeFields=true) {
 const records={};
 function walk(n,key) {
  const {children=[],...fields}=n;
  if(nativeFields) {
   // Source-exact normalizations from SettingsAX.walk; no AX calls are made.
   if(fields.role==='AXCheckBox'&&typeof fields.value==='boolean')fields.value=Number(fields.value);
   if(typeof fields.title==='string'&&fields.title)fields.label=fields.title;
   if(typeof fields.url==='string')fields.url=fields.url.replace(/^\/+|\/+$/g,'');
   fields.actions??=[];
   fields.selectable??=false;
  }
  records[key]={...fields,key};
  return {...records[key],children:children.map((c,i)=>walk(c,`${key}.${i}`))};
 }
 return {snapshot:{complete:true,frontPID:7,settingsPID:8,roots:roots.map((r,i)=>walk(r,String(i)))},records};
}
function ancestors(key,records) {
 const keys=key.split('.'); const parents=[];
 while(keys.length>1){keys.pop();const k=keys.join('.');parents.push({key:k,role:records[k].role});}
 return parents;
}
export const nativeRuns=[];
export function native(executable,cases) {
 const run=spawnSync(executable,[],{input:JSON.stringify(cases),encoding:'utf8',maxBuffer:16*1024*1024});
 nativeRuns.push({executable,input:JSON.stringify(cases),status:run.status,signal:run.signal,stdout:run.stdout,stderr:run.stderr});
 assert.equal(run.status,0,run.stderr);return JSON.parse(run.stdout);
}

export async function controls(helperPath,executable) {
 const {SettingsHelper}=await import(pathToFileURL(helperPath).href);
 const raw=node('AXCheckBox',{title:'Title wins',label:'description',identifier:'mapping',value:true,url:'file:///Applications/Modaliser.app///',selected:false});
 const expected={key:'0',role:'AXCheckBox',enabled:true,actions:[],title:'Title wins',label:'Title wins',identifier:'mapping',value:1,url:'file:///Applications/Modaliser.app',selected:false,selectable:false};
 const mapped=observe([raw]);assert.deepEqual(mapped.records,{'0':expected});assert.deepEqual(mapped.snapshot.roots,[{...expected,children:[]}]);
 const falseValue=observe([node('AXCheckBox',{value:false})]);assert.equal(falseValue.records['0'].value,0);
 const mapping={raw,expected,actual:mapped,falseValue:falseValue.records['0']};
 const requests=[],runs=[];
 async function scenario(name,{confirmation=false,later=false,newRowOff=false,sheetRoot=false}={}) {
  const group=node('AXGroup',{},[row(),button('Add'),{...button('Remove'),enabled:false}]);
  const pane=node('AXWindow',{title:'Accessibility'},[node('AXSplitGroup',{},[node('AXScrollArea',{},[group])])]);
  let roots=[pane],clock=0;
  const applied=[];
  const addSheet=(title,children)=>{const sheet=node('AXSheet',{title},[node('AXGroup',{},children)]);if(sheetRoot)roots.push(sheet);else pane.children.push(sheet);};
  const dismiss=()=>{if(sheetRoot)roots.pop();else pane.children.pop();};
  const removeRow=()=>{group.children=group.children.filter(n=>n.role!=='AXRow');};
  const config={identity,binding:{...binding,confirmation,later:false},codePID:7,settingsPID:8};
  const io={now:()=>clock,sleep:async n=>{clock+=n;},identity:async()=>identity,capture:async()=>{},journal:()=>{},
   snapshot:async()=>observe(roots).snapshot,
   mutate:async(target,operation,deadline)=>{
    const {records}=observe(roots);
    const request={operation,target,deadline,settingsPID:8,codePID:7,identity,observedIdentity:{...identity},records};
    const entry={name:`${name}/${applied.length}/${operation}/${target.label??target.url??target.identifier}`,request};
    const outcome=native(executable,[entry])[0];
    requests.push({...entry,expected:null,actual:outcome.error});
    assert.equal(outcome.error,null,entry.name);
    assert.deepEqual(target.parents,ancestors(target.key,records),`complete ancestors: ${entry.name}`);
    for(const field of ['role','title','identifier','label','url','enabled','selected','selectable','value','actions'])assert.deepEqual(target[field],records[target.key][field],field);
    applied.push(target.label??target.url??target.identifier);
    // Apply synthetic effects only after the unchanged native guards accepted.
    const indices=target.key.split('.').map(Number);let actual=roots[indices.shift()];for(const i of indices)actual=actual.children[i];
    if(operation==='select'){actual.selected=true;if(target.url==='file:///Applications/Modaliser.app'&&!target.parents.some(p=>p.role==='AXSheet'))group.children.find(n=>n.label==='Remove').enabled=true;}
    else if(target.label==='Remove') {
     if(target.parents.some(p=>p.role==='AXSheet')){dismiss();removeRow();}
     else if(confirmation)addSheet(binding.confirmationTitle,[button('Remove')]);else removeRow();
    } else if(target.label==='Add')addSheet(binding.pickerTitle,[node('AXRow',{url:'file:///Applications',selected:false,selectable:true}),node('AXRow',{url:'file:///Applications/Modaliser.app',selected:false,selectable:true}),button('Open')]);
    else if(target.label==='Open'){dismiss();const n=row();n.children[0].value=newRowOff?0:1;group.children.unshift(n);}
    else if(target.identifier==='Modaliser_Toggle'){actual.value=1-actual.value;if(config.binding.later)addSheet(binding.laterTitle,[button('Later')]);}
    else if(target.label==='Later')dismiss();else throw Error('unhandled synthetic effect');
    return {error:0};
   }};
  const helper=new SettingsHelper(io,config);
  await helper.run('remove');
  config.binding.later=later;
  await helper.run('add');
  config.binding.later=false;
  await helper.run('off');await helper.run('on');
  assert.equal(group.children.find(n=>n.role==='AXRow').children[0].value,1);
  runs.push({name,applied});
 }
 await scenario('nested sheet');
 await scenario('root sheet',{sheetRoot:true});
 await scenario('confirmation',{confirmation:true});
 await scenario('enable and Later',{newRowOff:true,later:true});
 return {requests,runs,mapping};
}
if(process.argv[1]===new URL(import.meta.url).pathname){
 try {const result=await controls(process.argv[2],process.argv[3]);console.log(JSON.stringify(result));}
 catch(error){console.error(error);process.exitCode=1;}
}

export async function rejectingControls(helperPath,executable,positives) {
 const {SettingsHelper}=await import(pathToFileURL(helperPath).href);
 const results=[];
 async function reject(name,base,alter,expected) {
  const request=structuredClone(base.request);alter(request);
  let entered=0,error=null;
  const helper=new SettingsHelper({now:()=>0,journal:()=>{},mutate:async(target,operation,deadline)=>{
   entered++;request.target=target;request.operation=operation;request.deadline=deadline;
   const result=native(executable,[{name,request}])[0];
   if(result.error!==null)throw Error(result.error);return {error:0};
  }},{identity,binding,codePID:7,settingsPID:8});
  helper.deadline=15;helper.mutations=new Set();
  try {await helper.mutate(request.target,request.operation,'control');}catch(e){error=e.message;}
  assert.equal(error,expected,name);results.push({name,request,error,nativeGuardCalls:entered});
 }
 const remove=positives.find(x=>x.name.startsWith('nested sheet/')&&x.request.target.label==='Remove');
 const add=positives.find(x=>x.name.startsWith('nested sheet/')&&x.request.target.label==='Add');
 const open=positives.find(x=>x.name.startsWith('nested sheet/')&&x.request.target.label==='Open');
 const select=positives.find(x=>x.request.operation==='select');
 for(const base of [remove,add,open,select]) {
  const tag=base.request.target.label??'selection';
  await reject(`${tag}: no ancestors`,base,r=>{delete r.target.parents;},'incomplete semantic parent chain');
  await reject(`${tag}: empty ancestors`,base,r=>{r.target.parents=[];},'incomplete semantic parent chain');
  for(let i=0;i<base.request.target.parents.length;i++) {
   await reject(`${tag}: missing ancestor ${i}`,base,r=>{r.target.parents.splice(i,1);},'incomplete semantic parent chain');
   await reject(`${tag}: stale ancestor role ${i}`,base,r=>{r.records[r.target.parents[i].key].role='AXUnknown';},'parent relation changed');
  }
  await reject(`${tag}: reordered ancestors`,base,r=>{r.target.parents.reverse();},'incomplete semantic parent chain');
  await reject(`${tag}: nonnative key`,base,r=>{r.target.key='pane.button';},'invalid native target key');
  for(const field of ['role','title','identifier','label','url','enabled','selected','selectable','value','actions']) {
   await reject(`${tag}: stale ${field}`,base,r=>{r.records[r.target.key][field]=field==='actions'?['AXDifferent']:typeof r.target[field]==='boolean'?!r.target[field]:'changed';},`stale semantic target: ${field}`);
  }
 }
 await reject('Remove lost selection',remove,r=>{for(const n of Object.values(r.records))if(n.selected)n.selected=false;},'changed row selection');
 await reject('Remove wrong URL',remove,r=>{Object.values(r.records).find(n=>n.selected).url='file:///tmp/Other.app';},'selected row identity changed');
 await reject('Remove lost checkbox association',remove,r=>{const n=Object.values(r.records).find(n=>n.identifier==='Modaliser_Toggle');delete n.identifier;r.records['0.9']={key:'0.9',identifier:'Modaliser_Toggle'};},'selected checkbox association changed');
 for(const field of ['url','identifier'])await reject(`Add reappeared ${field}`,add,r=>{r.records['0.9']={key:'0.9',[field]:field==='url'?'file:///Applications/Modaliser.app':'Modaliser_Toggle'};},'row reappeared before Add');
 await reject('Open selection changed',open,r=>{for(const n of Object.values(r.records))if(n.url==='file:///Applications/Modaliser.app')n.selected=false;},'picker identity changed before Open');
 await reject('Open URL changed',open,r=>{for(const n of Object.values(r.records))if(n.url==='file:///Applications/Modaliser.app')n.url='file:///tmp/Other.app';},'picker identity changed before Open');
 await reject('identity changed',add,r=>{r.observedIdentity.sha256='b'.repeat(64);},'installed identity changed');
 return results;
}

export async function historyControls(helperPath,executable,historyPath) {
 const {SettingsHelper}=await import(pathToFileURL(helperPath).href);
 const line=readFileSync(historyPath,'utf8').split('\n')[383];
 const historical=JSON.parse(JSON.parse(line).stdout);
 const gaps=[];
 function map(n,path) {
  if(n.childCount!==(n.children?.length??0))gaps.push({path,reported:n.childCount,retained:n.children?.length??0});
  const fields={};
  for(const [from,to] of [['platformRole','role'],['id','identifier'],['enabled','enabled'],['value','value'],['actions','actions']])if(Object.hasOwn(n,from))fields[to]=n[from];
  if(Object.hasOwn(n,'label'))fields.title=n.label;
  if(Object.hasOwn(n,'label')||Object.hasOwn(n,'description'))fields.label=n.label||n.description;
  return {...fields,children:(n.children??[]).map((c,i)=>map(c,`${path}.${i}`))};
 }
 // Window role and numeric positions are reconstruction assumptions. Missing
 // children mean these keys are NOT claimed to be the original AX child indices.
 const roots=historical.windows.map((w,i)=>({role:'AXWindow',title:w.title,children:w.elements.map((n,j)=>map(n,`${i}.${j}`))}));
 const {snapshot,records}=observe(roots,false);snapshot.complete=false;
 assert(gaps.length>0);
 assert(Object.values(records).every(n=>!Object.hasOwn(n,'url')&&!Object.hasOwn(n,'selected')&&!Object.hasOwn(n,'selectable')));
 let launches=0;
 const helper=new SettingsHelper({now:()=>0,identity:async()=>identity,journal:()=>{},snapshot:async()=>snapshot,mutate:async()=>{launches++;return {error:0};}},{identity,binding,codePID:7,settingsPID:8});
 await assert.rejects(helper.run('add'),{message:'incomplete enumeration'});assert.equal(launches,0);
 // A field-projection control only: absence among retained nodes, not a full
 // snapshot or native Add admission. No invented URL/selection/settability.
 helper.absence(snapshot);const target=helper.button(snapshot,'Add');
 assert.deepEqual(target.parents,ancestors(target.key,records));
 const request={operation:'press',target,identity,observedIdentity:{...identity},records};
 const positive={name:'history retained-node Add projection',request};
 assert.deepEqual(native(executable,[positive]),[{name:positive.name,error:null}]);
 const invalid=structuredClone(positive);invalid.name='history projection reappearance';invalid.request.records['0.999']={key:'0.999',identifier:'Modaliser_Toggle'};
 assert.deepEqual(native(executable,[invalid]),[{name:invalid.name,error:'row reappeared before Add'}]);
 return {line:384,gaps,snapshot,requests:[positive,invalid],nativeResults:native(executable,[positive,invalid]),
  fullController:{error:'incomplete enumeration',nativeGuardCalls:launches},
  limitations:['omitted children','no URL or selection exposure','reconstructed window role and numeric keys','projected Add guard acceptance is synthetic only']};
}
