// The native transport owns AX handles only for one request. No removed handle survives.
export class SettingsHelper {
 constructor(io, config) { this.io=io; this.config=config; this.busy=false; }
 async run(mode) {
  if(this.busy) throw Error('outstanding semantic operation');
  if(!['inspect','off','on','remove','add','absent'].includes(mode)) throw Error('unknown operation');
  if(typeof this.config.binding.confirmation!=='boolean'||typeof this.config.binding.later!=='boolean') throw Error('undeclared prompt branch');
  this.busy=true; this.deadline=this.io.now()+15; this.mutations=new Set();
  try {
   await this.identity();
   if(mode==='inspect') return await this.snapshot();
   if(mode==='absent') return await this.absent();
   if(mode==='off'||mode==='on') return await this.toggle(mode==='on'?1:0);
   if(mode==='remove') {
    const s=await this.snapshot();const {row,box}=this.row(s);
    if(box.value!==1) throw Error('row must initially be enabled');
    await this.io.capture();
    await this.select(row,'row');
    await this.press(this.button(await this.snapshot(),'Remove'),'remove');
    if(this.config.binding.confirmation) await this.prompt('Remove','confirmation');
    if(this.config.binding.later) await this.prompt('Later','later');
    const absent=await this.poll(()=>this.absent(),15);
    await this.identity();return absent;
   }
   await this.absent();
   await this.press(this.button(await this.snapshot(),'Add'),'add');
   let s=await this.snapshot(true);
   let sheet=this.sheet(s,this.config.binding.pickerTitle);
   await this.select(this.unique(this.flat([sheet]).filter(x=>x.url==='file:///Applications'),'Applications selection'),'applications');
   s=await this.snapshot(true);sheet=this.sheet(s,this.config.binding.pickerTitle);
   const file=this.unique(this.flat([sheet]).filter(x=>x.url==='file:///Applications/Modaliser.app'),'exact picker identity');
   await this.select(file,'file');
   s=await this.snapshot(true);sheet=this.sheet(s,this.config.binding.pickerTitle);
   const selected=this.unique(this.flat([sheet]).filter(x=>x.url==='file:///Applications/Modaliser.app'),'selected file identity');
   if(selected.selected!==true) throw Error('picker selection not retained');
   await this.press(this.unique(this.flat([sheet]).filter(x=>x.role==='AXButton'&&x.label==='Open'),'Open'),'open');
   s=await this.snapshot(this.config.binding.later);
   const current=this.row(s);
   if(current.box.value===0) await this.toggle(1,false);
   else if(current.box.value!==1) throw Error('unknown new checkbox value');
   if(this.config.binding.later) await this.prompt('Later','later');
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
 flat(roots) {
  const all=[];
  const walk=(n,parents=[])=>{if(all.length>=1200||parents.length>24)throw Error('bounded tree exceeded');all.push({...n,parents:parents.map(x=>({key:x.key,role:x.role}))});for(const c of n.children??[])walk(c,[n,...parents]);};
  for(const r of roots)walk(r);
  if(new Set(all.map(x=>x.key)).size!==all.length)throw Error('duplicate snapshot identity');return all;
 }
 unique(nodes,what) {if(nodes.length!==1)throw Error(`expected unique ${what}`);return nodes[0];}
 async snapshot(allowSheet=false) {
  this.checkTime();const s=await this.io.snapshot(this.deadline);this.checkTime();this.io.journal({phase:'snapshot',time:this.io.now(),snapshot:s});
  if(s.complete!==true)throw Error('incomplete enumeration');
  if(s.frontPID!==this.config.codePID||s.settingsPID!==this.config.settingsPID)throw Error('focus/process identity changed');
  const nodes=this.flat(s.roots);
  if(!allowSheet&&nodes.some(x=>x.role==='AXSheet'||x.role==='AXDialog'))throw Error('unexpected prompt');
  this.unique(nodes.filter(x=>x.role==='AXWindow'&&x.title==='Accessibility'),'Accessibility pane');
  return s;
 }
 row(s) {
  const all=this.flat(s.roots);const box=this.unique(all.filter(x=>x.identifier==='Modaliser_Toggle'),'Modaliser checkbox');
  if(box.role!=='AXCheckBox'||![0,1].includes(box.value))throw Error('checkbox role/value');
  const rows=box.parents.map(p=>all.find(x=>x.key===p.key)).filter(x=>x.role===this.config.binding.rowRole);
  const row=this.unique(rows,'enclosing row');
  if(row.url!=='file:///Applications/Modaliser.app')throw Error('row identity unavailable or wrong');
  return {row,box};
 }
 button(s,label) {
  const b=this.unique(this.flat(s.roots).filter(x=>x.role==='AXButton'&&x.label===label),label);
  if(JSON.stringify(b.parents.slice(0,2).map(x=>x.role))!==JSON.stringify(this.config.binding.parentRoles)||JSON.stringify(this.config.binding.parentRoles)!==JSON.stringify(['AXGroup','AXScrollArea']))throw Error('button parent relation');
  return b;
 }
 sheet(s,title) {
  if(typeof title!=='string'||!title)throw Error('undeclared sheet title');
  const sheet=this.unique(this.flat(s.roots).filter(x=>x.role==='AXSheet'),'declared sheet');
  if(sheet.title!==title)throw Error('changed prompt sheet');return sheet;
 }
 async prompt(label,id) {
  const s=await this.snapshot(true);const sheet=this.sheet(s,this.config.binding[id+'Title']);
  await this.io.capture();
  await this.press(this.unique(this.flat([sheet]).filter(x=>x.role==='AXButton'&&x.label===label),`declared ${label} prompt`),id);
 }
 async mutate(target,operation,id) {
  this.checkTime();if(this.mutations.has(id))throw Error('second mutation forbidden');
  if(target.enabled!==true)throw Error('disabled semantic control');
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
  const s=await this.snapshot(id==='applications'||id==='file');
  const actual=this.unique(this.flat(s.roots).filter(x=>x.key===target.key),'selection readback');
  if(actual.selected!==true)throw Error('selection postcondition failed');
 }
 async absent() {
  const s=await this.snapshot();
  if(this.flat(s.roots).some(x=>x.identifier==='Modaliser_Toggle'||x.url==='file:///Applications/Modaliser.app'))throw Error('row still present');
  return s;
 }
 async poll(read,seconds) {
  const end=Math.min(this.deadline,this.io.now()+seconds);let last;
  for(let n=0;n<100&&this.io.now()<end;n++) {
   try{return await read();}catch(e){if(!/row still present/.test(e.message))throw e;last=e;}
   await this.io.sleep(0.02);
  }
  throw Error(`postcondition did not settle: ${last?.message??'deadline'}`);
 }
 async toggle(desired,handleLater=true) {
  const {box}=this.row(await this.snapshot());
  if(box.value===desired)throw Error('switch already in requested state');
  await this.press(box,'toggle');
  if(handleLater&&this.config.binding.later) await this.prompt('Later','later');
  const end=Math.min(this.deadline,this.io.now()+2);
  for(let n=0;n<100&&this.io.now()<end;n++) {
   const s=await this.snapshot();const current=this.row(s);
   if(current.box.value===desired)return s;
   await this.io.sleep(0.02);
  }
  throw Error('checkbox postcondition did not settle');
 }
}
