// k213 copy: preserve full sheet ancestry. Original k207 bytes remain frozen.
class Pending extends Error {}
// The native transport owns AX handles only for one request. No removed handle survives.
export class SettingsHelper {
 constructor(io, config) { this.io=io; this.config=config; this.busy=false; }
 async run(mode) {
  if(this.busy) throw Error('outstanding semantic operation');
  if(!['inspect','off','on','remove','add','absent'].includes(mode)) throw Error('unknown operation');
  if(typeof this.config.binding.confirmation!=='boolean'||typeof this.config.binding.later!=='boolean') throw Error('undeclared prompt branch');
  if(mode==='remove'&&this.config.binding.later)throw Error('Later requires checkbox press');
  this.busy=true; this.deadline=this.io.now()+15; this.mutations=new Set();
  try {
   await this.identity();
   if(mode==='inspect') return await this.snapshot();
   if(mode==='absent') return await this.absent();
   if(mode==='off'||mode==='on') return await this.toggle(mode==='on'?1:0);
   if(mode==='remove') {
    const s=await this.snapshot();const {row,box}=this.row(s);
    if(box.value!==1) throw Error('row must initially be enabled');
    await this.capture();
    await this.select(row,'row');
    await this.press(this.button(await this.snapshot(),'Remove'),'remove');
    if(this.config.binding.confirmation) await this.prompt('Remove','confirmation');
    const absent=await this.poll(async()=>{const s=await this.settledSnapshot(this.config.binding.confirmationTitle);return this.absence(s);},15);
    await this.identity();return absent;
   }
   await this.absent();
   await this.press(this.button(await this.snapshot(),'Add'),'add');
   let sheet=await this.waitSheet(this.config.binding.pickerTitle);
   await this.select(this.pickerItem(sheet,'file:///Applications','Applications selection'),'applications');
   sheet=await this.waitSheet(this.config.binding.pickerTitle);
   await this.select(this.pickerItem(sheet,'file:///Applications/Modaliser.app','exact picker identity'),'file');
   sheet=await this.waitSheet(this.config.binding.pickerTitle);
   const selected=this.pickerItem(sheet,'file:///Applications/Modaliser.app','selected file identity');
   if(selected.selected!==true) throw Error('picker selection not retained');
   await this.press(this.unique(this.flat([sheet],sheet.parents).filter(x=>x.role==='AXButton'&&x.label==='Open'),'Open'),'open');
   const current=await this.poll(async()=>{
    const s=await this.settledSnapshot(this.config.binding.pickerTitle);
    if(!this.flat(s.roots).some(x=>x.identifier==='Modaliser_Toggle'))throw new Pending('new row not published');
    return this.row(s);
   },15);
   if(current.box.value===0) await this.toggle(1);
   await this.identity();
   return this.row(await this.snapshot());
  } finally { this.busy=false; }
 }
 checkTime() { if(this.io.now()>=this.deadline) throw Error('semantic deadline; no retry'); }
 async identity() {
  this.checkTime();const actual=await this.io.identity();this.checkTime();
  const expected=this.config.identity;
  if(expected.path!=='/Applications/Modaliser.app'||!expected.bundleID||!expected.requirement||!/^[0-9a-f]{64}$/.test(expected.sha256)) throw Error('invalid installed identity contract');
  for(const k of ['path','bundleID','requirement','sha256']) if(actual[k]!==expected[k]) throw Error(`installed identity mismatch: ${k}`);
 }
 flat(roots, parents=[]) {
  const all=[];
  const walk=(n,parents=[])=>{if(all.length>=1200||parents.length>24)throw Error('bounded tree exceeded');all.push({...n,parents:parents.map(x=>({key:x.key,role:x.role}))});for(const c of n.children??[])walk(c,[n,...parents]);};
  for(const r of roots)walk(r,parents);
  if(new Set(all.map(x=>x.key)).size!==all.length)throw Error('duplicate snapshot identity');return all;
 }
 unique(nodes,what) {if(nodes.length!==1)throw Error(`expected unique ${what}`);return nodes[0];}
 async snapshot(allowSheet=false) {
  this.checkTime();const start=this.io.now();const s=await this.io.snapshot(this.deadline);this.io.journal({phase:'snapshot',start,time:this.io.now(),duration:this.io.now()-start,snapshot:s});this.checkTime();
  if(s.complete!==true)throw Error('incomplete enumeration');
  if(s.frontPID!==this.config.codePID||s.settingsPID!==this.config.settingsPID)throw Error('focus/process identity changed');
  const nodes=this.flat(s.roots);
  if(!allowSheet&&nodes.some(x=>x.role==='AXSheet'||x.role==='AXDialog'))throw Error('unexpected prompt');
  this.unique(nodes.filter(x=>x.role==='AXWindow'&&x.title==='Accessibility'),'Accessibility pane');
  return s;
 }
 row(s) {
  const all=this.flat(s.roots);const raw=this.unique(all.filter(x=>x.identifier==='Modaliser_Toggle'),'Modaliser checkbox');
  const box={...raw,value:typeof raw.value==='boolean'?Number(raw.value):raw.value};
  if(box.role!=='AXCheckBox'||![0,1].includes(box.value))throw Error('checkbox role/value');
  const rows=box.parents.map(p=>all.find(x=>x.key===p.key)).filter(x=>x.role===this.config.binding.rowRole);
  const row=this.unique(rows,'enclosing row');
  if(row.url!=='file:///Applications/Modaliser.app')throw Error('row identity unavailable or wrong');
  return {row,box};
 }
 button(s,label) {
  const b=this.unique(this.flat(s.roots).filter(x=>x.role==='AXButton'&&x.label===label),label);
  if(JSON.stringify(b.parents.slice(0,2).map(x=>x.role))!==JSON.stringify(this.config.binding.parentRoles))throw Error('button parent relation');
  return b;
 }
 sheet(s,title) {
  if(typeof title!=='string'||!title)throw Error('undeclared sheet title');
  const sheets=this.flat(s.roots).filter(x=>x.role==='AXSheet'||x.role==='AXDialog');
  if(sheets.length===0)throw new Pending('expected unique declared sheet');
  const sheet=this.unique(sheets,'declared sheet');
  if(sheet.role!=='AXSheet')throw Error('changed prompt sheet');
  if(sheet.title!==title)throw Error('changed prompt sheet');return sheet;
 }
 async prompt(label,id) {
  const sheet=await this.waitSheet(this.config.binding[id+'Title']);
  await this.capture();
  await this.press(this.unique(this.flat([sheet],sheet.parents).filter(x=>x.role==='AXButton'&&x.label===label),`declared ${label} prompt`),id);
 }
 async mutate(target,operation,id) {
  // SettingsAX.walk keys encode every ancestor; never dispatch a shortened chain.
  if(typeof target.key!=='string'||!/^(0|[1-9][0-9]*)(\.(0|[1-9][0-9]*))*$/.test(target.key))throw Error('invalid native target key');
  const parts=target.key.split('.');const expected=[];
  while(parts.length>1){parts.pop();expected.push(parts.join('.'));}
  if(!Array.isArray(target.parents)||target.parents.length!==expected.length||target.parents.some((p,i)=>p?.key!==expected[i]||typeof p.role!=='string'||!p.role))throw Error('incomplete semantic parent chain');
  this.checkTime();if(this.mutations.has(id))throw Error('second mutation forbidden');
  if(operation==='press'&&target.enabled!==true)throw Error('disabled semantic control');
  this.mutations.add(id);
  this.io.journal({phase:'action-enter',time:this.io.now(),id,target,operation});
  const receipt=await this.io.mutate(target,operation,this.deadline);
  this.io.journal({phase:'action-return',time:this.io.now(),id,receipt});
  if(receipt.error!==0)throw Error(`native action failed: ${receipt.error}`);
 }
 async press(target,id) {
  if(!target.actions.includes('AXPress'))throw Error('press not exposed');
  await this.mutate(target,'press',id);
 }
 async select(target,id) {
  if(!['AXRow','AXColumn'].includes(target.role)||target.selectable!==true||typeof target.selected!=='boolean')throw Error('selection not exposed');
  if(!target.selected) await this.mutate(target,'select',id);
  await this.poll(async()=>{
   const s=await this.snapshot(id==='applications'||id==='file');
   if(id==='applications'||id==='file')this.sheet(s,this.config.binding.pickerTitle);
   const actual=this.unique(this.flat(s.roots).filter(x=>x.key===target.key),'selection readback');
   if(actual.role!==target.role||actual.url!==target.url)throw Error('selection identity changed');
   if(actual.selected!==true)throw new Pending('selection postcondition failed');
   return actual;
  },15);
 }
 async absent() {return this.absence(await this.snapshot());}
 absence(s) {
  if(this.flat(s.roots).some(x=>x.identifier==='Modaliser_Toggle'||x.url==='file:///Applications/Modaliser.app'))throw new Pending('row still present');
  return s;
 }
 async capture() {
  try {await this.io.capture();}catch(error){this.io.journal({phase:'capture-failed',time:this.io.now(),error:error.message,evidenceComplete:false});}
 }
 pickerItem(sheet,url,what) {
  return this.unique(this.flat([sheet],sheet.parents).filter(x=>['AXRow','AXColumn'].includes(x.role)&&x.url===url),what);
 }
 async waitSheet(title) {return this.poll(async()=>this.sheet(await this.snapshot(true),title),15);}
 async settledSnapshot(title) {
  const s=await this.snapshot(true);
  if(this.flat(s.roots).some(x=>x.role==='AXSheet'||x.role==='AXDialog')) {
   this.sheet(s,title);throw new Pending('declared sheet still present');
  }
  return s;
 }
 async poll(read,seconds) {
  const end=Math.min(this.deadline,this.io.now()+seconds);let last;
  for(let n=0;n<100&&this.io.now()<end;n++) {
   try{return await read();}catch(e){if(!(e instanceof Pending))throw e;last=e;}
   if(this.io.now()<end)await this.io.sleep(Math.min(0.02,end-this.io.now()));
  }
  throw Error(`postcondition did not settle: ${last?.message??'deadline'}`);
 }
 async toggle(desired) {
  const {box}=this.row(await this.snapshot());
  if(box.value===desired)throw Error('switch already in requested state');
  await this.press(box,'toggle');
  if(this.config.binding.later) await this.prompt('Later','later');
  const end=Math.min(this.deadline,this.io.now()+2);
  for(let n=0;n<100&&this.io.now()<end;n++) {
   let s;try{s=await this.settledSnapshot(this.config.binding.laterTitle);}catch(e){if(!(e instanceof Pending))throw e;await this.io.sleep(0.02);continue;}const current=this.row(s);
   if(current.box.value===desired)return s;
   await this.io.sleep(0.02);
  }
  throw Error('checkbox postcondition did not settle');
 }
}
