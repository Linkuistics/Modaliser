import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SettingsHelper } from './settings-helper.mjs';
const item = (key, role, extra={}) => ({key, role, enabled:true, actions:[], children:[], ...extra});
const box = () => item('toggle','AXCheckBox',{identifier:'Modaliser_Toggle',value:1,actions:['AXPress']});
const row = () => item('row','AXRow',{url:'file:///Applications/Modaliser.app',selectable:true,selected:false,children:[box()]});
const button = name => item(name,'AXButton',{label:name,actions:['AXPress']});
const identity = {path:'/Applications/Modaliser.app',bundleID:'test.modaliser',requirement:'test requirement',sha256:'a'.repeat(64)};
const binding = {rowRole:'AXRow',parentRoles:['AXGroup','AXScrollArea'],confirmation:false,later:false,pickerTitle:'Choose an application',confirmationTitle:'Remove Modaliser?',laterTitle:'Restart advisory'};
function fixture() {
 const group=item('controls','AXGroup',{children:[row(),button('Add'),{...button('Remove'),enabled:false}]});
 const pane=item('pane','AXWindow',{title:'Accessibility',children:[item('scroll','AXScrollArea',{children:[group]})]});
 const state={roots:[pane],calls:[],clock:0};
 const transport={
  capture:async()=> 'synthetic-screen', now:()=>state.clock, sleep:async n=>{state.clock+=n;},
  identity:async()=>identity,
  snapshot:async()=>structuredClone({complete:true,roots:state.roots,frontPID:7,settingsPID:8}),
  mutate:async (target,op)=>{
   state.calls.push([target.key,op]);
   if(target.key==='row') {group.children[0].selected=true;group.children[2].enabled=true;}
   else if(target.key==='Remove') group.children=group.children.filter(x=>x.key!=='row');
   else if(target.key==='Add') state.roots.push(item('picker','AXSheet',{title:'Choose an application',children:[item('apps','AXRow',{url:'file:///Applications',selectable:true,selected:false}),item('file','AXRow',{url:'file:///Applications/Modaliser.app',selectable:true,selected:false}),button('Open')]}));
   else if(target.key==='apps'||target.key==='file') state.roots[1].children.find(x=>x.key===target.key).selected=true;
   else if(target.key==='Open') {state.roots.pop();group.children.unshift(row());}
   else if(target.key==='toggle') group.children[0].children[0].value=1-group.children[0].children[0].value;
   return {error:0};
  },journal:()=>{},
 };
 return {state,group,transport,helper:new SettingsHelper(transport,{identity,binding,codePID:7,settingsPID:8})};
}
const results=[];
async function control(name, run) {await run();results.push({name,passed:true});}
await control('complete row cycle',async()=>{const f=fixture();await f.helper.run('remove');assert(!f.group.children.some(x=>x.key==='row'));await f.helper.run('add');assert.equal(f.group.children[0].children[0].value,1);assert.deepEqual(f.state.calls.map(x=>x[0]),['row','Remove','Add','apps','file','Open']);});
await control('checkbox off/on',async()=>{const f=fixture();await f.helper.run('off');await f.helper.run('on');assert.deepEqual(f.state.calls,[['toggle','press'],['toggle','press']]);});
for(const [name,alter,reason] of [
 ['duplicate row',f=>f.group.children.unshift(row()),/duplicate/],
 ['wrong path',f=>f.group.children[0].url='file:///tmp/Modaliser.app',/identity/],
 ['missing selection exposure',f=>f.group.children[0].selectable=false,/selection/],
 ['unknown row role',f=>f.group.children[0].role='AXGroup',/row/],
 ['missing press',f=>f.group.children[2].actions=[],/press/],
 ['wrong parent',f=>f.group.role='AXList',/parent/],
 ['incomplete enumeration',f=>{f.transport.snapshot=async()=>({complete:false});},/incomplete/],
 ['focus departure',f=>{const s=f.transport.snapshot;f.transport.snapshot=async()=>({...await s(),frontPID:9});},/focus/],
 ['wrong installed identity',f=>{f.transport.identity=async()=>({...identity,sha256:'b'.repeat(64)});},/identity/],
 ['action failure',f=>{f.transport.mutate=async()=>({error:-25211});},/action/],
]) await control(name,async()=>{const f=fixture();alter(f);await assert.rejects(f.helper.run('remove'),reason);});
await control('unsettled selection does not retry',async()=>{const f=fixture();f.transport.mutate=async()=>{f.state.calls.push('select');return {error:0};};await assert.rejects(f.helper.run('remove'),/postcondition/);assert.equal(f.state.calls.length,1);});
await control('read deadline blocks mutation',async()=>{const f=fixture();const read=f.transport.snapshot;f.transport.snapshot=async()=>{f.state.clock=15;return read();};await assert.rejects(f.helper.run('remove'),/deadline/);assert.equal(f.state.calls.length,0);});
await control('checkbox postcondition bound',async()=>{const f=fixture();f.transport.mutate=async()=>{f.state.calls.push('press');return {error:0};};await assert.rejects(f.helper.run('off'),/postcondition/);assert.equal(f.state.calls.length,1);assert(f.state.clock<=2.02);});
await control('disabled Remove is never pressed',async()=>{const f=fixture();const mutate=f.transport.mutate;f.transport.mutate=async(t,op)=>{const r=await mutate(t,op);f.group.children[2].enabled=false;return r;};await assert.rejects(f.helper.run('remove'),/disabled/);assert.deepEqual(f.state.calls.map(x=>x[0]),['row']);});
await control('second Remove is refused after absence',async()=>{const f=fixture();await f.helper.run('remove');await assert.rejects(f.helper.run('remove'),/unique/);assert.equal(f.state.calls.filter(x=>x[0]==='Remove').length,1);});
await control('new row off is enabled exactly once',async()=>{const f=fixture();const mutate=f.transport.mutate;f.transport.mutate=async(t,op)=>{const r=await mutate(t,op);if(t.key==='Open')f.group.children[0].children[0].value=0;return r;};await f.helper.run('remove');await f.helper.run('add');assert.equal(f.group.children[0].children[0].value,1);assert.equal(f.state.calls.filter(x=>x[0]==='toggle').length,1);});
await control('wrong picker path never opens',async()=>{const f=fixture();const mutate=f.transport.mutate;f.transport.mutate=async(t,op)=>{const r=await mutate(t,op);if(t.key==='Add')f.state.roots[1].children[1].url='file:///tmp/Modaliser.app';return r;};await f.helper.run('remove');await assert.rejects(f.helper.run('add'),/identity/);assert(!f.state.calls.some(x=>x[0]==='Open'));});
await control('unexpected sheet aborts before mutation',async()=>{const f=fixture();f.state.roots.push(item('prompt','AXSheet'));await assert.rejects(f.helper.run('remove'),/prompt/);assert.equal(f.state.calls.length,0);});
await control('missing predeclared confirmation fails',async()=>{const f=fixture();f.helper.config={...f.helper.config,binding:{...binding,confirmation:true}};await assert.rejects(f.helper.run('remove'),/sheet/);});
await control('depth guard rejects absence',async()=>{const f=fixture();let n=item('deep','AXGroup');f.state.roots.push(n);for(let i=0;i<25;i++){const next=item('deep-'+i,'AXGroup');n.children=[next];n=next;}await assert.rejects(f.helper.run('absent'),/bounded/);});
await control('node guard rejects absence',async()=>{const f=fixture();f.state.roots.push(item('many','AXGroup',{children:Array.from({length:1200},(_,i)=>item('many-'+i,'AXStaticText'))}));await assert.rejects(f.helper.run('absent'),/bounded/);});
await control('pending operation excludes another',async()=>{const f=fixture();let release;f.transport.identity=()=>new Promise(r=>{release=r;});const pending=f.helper.run('inspect');await assert.rejects(f.helper.run('remove'),/outstanding/);release(identity);await pending;});
await control('declared removal confirmation executes once',async()=>{
 const f=fixture();f.helper.config={...f.helper.config,binding:{...binding,confirmation:true}};
 const mutate=f.transport.mutate;
 f.transport.mutate=async(t,op)=>{
  if(t.key==='Remove'){f.state.calls.push([t.key,op]);f.state.roots.push(item('confirmation','AXSheet',{title:'Remove Modaliser?',children:[{...button('Remove'),key:'confirm-remove'}]}));return {error:0};}
  if(t.key==='confirm-remove'){f.state.calls.push([t.key,op]);f.state.roots.pop();f.group.children=f.group.children.filter(x=>x.key!=='row');return {error:0};}
  return mutate(t,op);
 };
 await f.helper.run('remove');assert.deepEqual(f.state.calls.map(x=>x[0]),['row','Remove','confirm-remove']);
});
await control('changed prompt title refuses confirmation',async()=>{
 const f=fixture();f.helper.config={...f.helper.config,binding:{...binding,confirmation:true}};const mutate=f.transport.mutate;
 f.transport.mutate=async(t,op)=>{const r=await mutate(t,op);if(t.key==='Remove')f.state.roots.push(item('sheet','AXSheet',{title:'Authenticate',children:[{...button('Remove'),key:'auth-remove'}]}));return r;};
 await assert.rejects(f.helper.run('remove'),/changed prompt/);
});
await control('declared Later executes once',async()=>{
 const f=fixture();f.helper.config={...f.helper.config,binding:{...binding,later:true}};const mutate=f.transport.mutate;
 f.transport.mutate=async(t,op)=>{
  if(t.key==='Later'){f.state.calls.push([t.key,op]);f.state.roots.pop();return {error:0};}
  const r=await mutate(t,op);if(t.key==='toggle')f.state.roots.push(item('sheet','AXSheet',{title:'Restart advisory',children:[button('Later')]}));return r;
 };
 await f.helper.run('off');assert.deepEqual(f.state.calls.map(x=>x[0]),['toggle','Later']);
});
await control('retained pane only establishes buttons',async()=>{
 const source=readFileSync(new URL('../../custom-permission-entry-history-evidence/procedure/actions.jsonl',import.meta.url),'utf8').split('\n')[383];
 const snapshot=JSON.parse(JSON.parse(source).stdout);const found=[];
 function visit(n,parents=[]) {if(['Add','Remove'].includes(n.label))found.push({label:n.label,role:n.platformRole,enabled:n.enabled,actions:n.actions,parents});for(const c of n.children??[])visit(c,[n.platformRole,...parents]);}
 for(const w of snapshot.windows)for(const e of w.elements)visit(e);
 assert.equal(found.length,2);for(const b of found){assert.equal(b.role,'AXButton');assert(b.actions.includes('AXPress'));assert.deepEqual(b.parents.slice(0,2),['AXGroup','AXScrollArea']);}assert.equal(found.find(x=>x.label==='Remove').enabled,false);
});
console.log(JSON.stringify({schema:1,results,nativeAdmission:false,nativeQualification:false}));
