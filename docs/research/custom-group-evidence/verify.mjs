import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { association } from './association.mjs';

const root = 'docs/research/custom-group-evidence';
const json = path => JSON.parse(readFileSync(path));
const subjects = readdirSync(root).filter(name => name !== 'verification.json')
  .sort().map(name => `${root}/${name}`);
const digest = () => subjects.map(path => ({path,
  sha256:createHash('sha256').update(readFileSync(path)).digest('hex')}));
const frozen = digest();
const load = name => [json(`${root}/${name}-before.json`),
  JSON.parse(gunzipSync(readFileSync(`${root}/${name}-native.json.gz`))),
  json(`${root}/${name}-after.json`)];
const command = result => {
  assert.equal(result.ok, true);
  assert.equal(result.exit_code, 0);
  assert.equal(result.timed_out, false);
};
const cases = ['duplicate-groups', 'moved-groups', 'nested-complete', 'hidden-image'];
const observations = Object.fromEntries(cases.map(name => {
  const sample = load(name);
  for (const [side, offset] of [['before',0],['after',2]]) {
    const result=json(`${root}/${name}-${side}-command.json`);
    command(result);
    assert.deepEqual(JSON.parse(result.stdout), sample[offset]);
    assert(result.command.endsWith(` ${sample[offset].requestId}`), 'request echo mismatch');
  }
  command(json(`${root}/${name}-native-command.json`));
  return [name,association(...sample)];
}));
const byRef = (name, ref) => observations[name].mappings.find(row => row.ref === ref);
for (const ref of [1,2]) {
  for(const later of ['moved-groups','nested-complete','hidden-image']) {
    assert.equal(byRef(later,ref).placeholder,byRef('duplicate-groups',ref).placeholder);
    assert.equal(byRef(later,ref).target,byRef('duplicate-groups',ref).target);
    assert.equal(observations[later].peer,observations['duplicate-groups'].peer);
  }
}
assert.deepEqual(cases.map(name=>byRef(name,1).column),[1,2,3,3]);
assert.deepEqual(cases.map(name=>byRef(name,2).column),[2,1,1,1]);
assert.equal(byRef('nested-complete',3).active,true);
assert.notEqual(byRef('nested-complete',3).content,null);
assert.equal(byRef('hidden-image',3).content,null);
assert.equal(byRef('hidden-image',3).name,'alpha.txt');
for(const name of ['duplicate-groups','moved-groups','nested-complete']) {
  const groups=load(name)[0].after;
  assert.equal(new Set(groups.map(group=>group.tabs.find(tab=>tab.active).uri)).size,1);
}

const base=load('duplicate-groups');
const value=(node,key)=>node.attributes[key]?.value;
const locate=(n,predicate)=>n.nodes.find(predicate);
const tab=(n)=>locate(n,x=>value(x,'AXDOMClassList')?.includes('tab'));
const placeholder=(n)=>locate(n,x=>value(x,'AXDOMIdentifier')?.startsWith('webview-editor-element-'));
const below=(n,root,predicate)=>locate(n,x=>root.path.every((part,i)=>x.path[i]===part)&&predicate(x));
const editor=(n)=>locate(n,x=>value(x,'AXDOMIdentifier')==='workbench.parts.editor');
const mutations=[];
function reject(name,mutate,message) {
  const sample=structuredClone(base);
  mutate(...sample);
  assert.throws(()=>association(...sample),new RegExp(message),name);
  assert.deepEqual(association(...base),observations['duplicate-groups']);
  mutations.push({name,expected:message});
}
reject('changed-peer',(_b,_n,a)=>a.peer+='-stale','peer changed');
reject('obsolete-marker',(b,_n,a)=>{b.nativeId+='-old';a.nativeId=b.nativeId;},'missing or ambiguous peer marker');
reject('foreign-process',(_b,n)=>n.frontmostPid++,'foreign foreground process');
reject('wrong-window',(_b,n)=>n.focusedWindow.node=1,'marker window not focused');
reject('native-gap',(_b,n)=>n.gaps.push({reason:'missing subtree'}),'native coverage gap');
reject('missing-record',(_b,n)=>n.nodes.pop(),'incomplete native record');
reject('stale-public-sample',(b,_n,a)=>a.sample=b.sample,'stale public sample');
reject('layout-orientation',(b,_n,a)=>{b.layout.orientation=1;a.layout.orientation=1;},'orientation mismatch');
reject('groups-in-another-part',(b,_n,a)=>{
  for(const groups of [b.before,b.after,a.before,a.after])
    groups.push({ref:99,column:3,active:false,tabs:[]});
},'public groups span another editor part');
reject('missing-leaf',(_b,n)=>{
  below(n,editor(n),x=>value(x,'AXDOMClassList')?.includes('split-view-container')&&
    value(x,'AXChildren')?.length===2).attributes.AXChildren.value.pop();
},'layout branch count mismatch');
reject('failed-grid-children',(_b,n)=>{
  below(n,editor(n),x=>value(x,'AXDOMClassList')?.includes('monaco-grid-view')).attributes.AXChildren.error=-25204;
},'failed AXChildren read');
reject('wrong-selected-slot',(_b,n)=>tab(n).attributes.AXSelected.value=true,'native selected slot mismatch');
reject('changed-native-name',(_b,n)=>{
  below(n,tab(n),x=>value(x,'AXRole')==='AXStaticText'&&value(x,'AXValue')==='focus.svg').attributes.AXValue.value='other.svg';
},'native slot name mismatch');
reject('missing-link',(_b,n)=>placeholder(n).attributes.AXLinkedUIElements.value=[],'missing or ambiguous image link');
reject('dangling-link',(_b,n)=>placeholder(n).attributes.AXLinkedUIElements.value[0].node=-1,'dangling native reference');
reject('shared-image',(_b,n)=>{
  const p=n.nodes.filter(x=>value(x,'AXDOMIdentifier')?.startsWith('webview-editor-element-'));
  p[1].attributes.AXLinkedUIElements.value=structuredClone(p[0].attributes.AXLinkedUIElements.value);
},'shared resolved image content');
reject('duplicate-marker',(b,n)=>{
  const marker=structuredClone(locate(n,x=>value(x,'AXDOMIdentifier')===b.nativeId));
  marker.node=n.nodeCount++; n.nodes.push(marker);
},'missing or ambiguous peer marker');
// Node 402 lies between the first image's linked container (399) and content
// (404). Its unread attributes cannot establish that another candidate is absent.
reject('ambiguous-image-content',(_b,n)=>{
  const candidate=locate(n,x=>x.node===402);
  candidate.attributes.AXRole.value='AXWebArea';
  candidate.attributes.AXTitle.value='Image Preview';
},'missing or ambiguous image content');
reject('unread-image-candidate',(_b,n)=>{
  const candidate=locate(n,x=>x.node===402);
  candidate.attributes={}; candidate.attributeNamesError=-25204;
},'failed attribute enumeration');
reject('failed-candidate-role',(_b,n)=>{
  locate(n,x=>x.node===402).attributes.AXRole={error:-25204};
},'failed AXRole read');
reject('failed-candidate-title',(_b,n)=>{
  const candidate=locate(n,x=>x.node===402);
  candidate.attributes.AXRole.value='AXWebArea';
  candidate.attributes.AXTitle={error:-25204};
},'failed AXTitle read');
reject('failed-marker-identifier',(b,n)=>{
  locate(n,x=>value(x,'AXDOMIdentifier')===b.nativeId).attributes.AXDOMIdentifier.error=-25204;
},'failed AXDOMIdentifier read');
const labels=structuredClone(base);
for(const node of labels[1].nodes.filter(x=>value(x,'AXDOMClassList')?.includes('tab')))
  node.attributes.AXDescription.value='misleading name, Editor Group 99';
assert.deepEqual(association(...labels),observations['duplicate-groups']);

const auxiliary=load('auxiliary-complete');
for(const [side,index] of [['before',0],['after',2]]) {
  const result=json(`${root}/auxiliary-complete-${side}-command.json`);
  command(result);
  assert.deepEqual(JSON.parse(result.stdout),auxiliary[index]);
  assert(result.command.endsWith(` ${auxiliary[index].requestId}`));
}
command(json(`${root}/auxiliary-complete-native-command.json`));
assert.throws(()=>association(...auxiliary),/marker window not focused/);
assert.equal(auxiliary[1].windowCount,2);
assert.equal(auxiliary[0].after.length,4);
assert.equal(auxiliary[0].layout.groups.length,1);
assert.equal(auxiliary[0].layout.groups[0].groups,undefined);
assert.equal(auxiliary[0].after.find(group=>group.active).column,4);

for(const location of ['host','guest']) {
  const before=json(`${root}/before-${location}.json`),after=json(`${root}/after-${location}.json`);
  assert.equal(new Set(before.map(row=>row.path)).size,before.length);
  assert.deepEqual(after,before,`${location} subject changed`);
}
const host=new Map(json(`${root}/before-host.json`).map(row=>[row.path,row.sha256]));
const guest=new Map(json(`${root}/before-guest.json`).map(row=>[row.path,row.sha256]));
for(const [local,remote] of [
  [`${root}/marker.cjs`,'/tmp/k51-marker.cjs'],[`${root}/sample.mjs`,'/tmp/k51-sample.mjs'],
  ['/tmp/k49-ax-relations','/tmp/k51-ax-relations'],
  ['/tmp/k51-extension.js','/tmp/k41-extensions/antony.modaliser-companion-dev/out/src/extension.js'],
  ['/tmp/k51-package.json','/tmp/k41-extensions/antony.modaliser-companion-dev/package.json'],
]) {
  assert.match(host.get(local)??'',/^[a-f0-9]{64}$/,`missing host input: ${local}`);
  assert.equal(host.get(local),guest.get(remote),`guest input differs: ${remote}`);
}
for(const [path,hash] of host) if(path.startsWith('vscode-extension/out/src/')&&!path.endsWith('/extension.js'))
  assert.equal(guest.get(path.replace('vscode-extension','/tmp/k41-extensions/antony.modaliser-companion-dev')),hash,path);
for(const row of json(`${root}/source-identities.json`)) assert.equal(host.get(row.path),row.sha256);
assert.equal(json(`${root}/clone-stop.json`).ok,true);
assert.deepEqual(digest(),frozen,'verification subjects changed during run');
const result={observations,mutations,labelIndependence:true,auxiliaryRefusal:'marker window not focused',
  hostInputs:host.size,guestInputs:guest.size,subjects:frozen};
writeFileSync(`${root}/verification.json`,JSON.stringify(result,null,2));
console.log(JSON.stringify({cases:cases.length+1,mutations:mutations.length,labelIndependence:true,
  hostInputs:host.size,guestInputs:guest.size,spans:Object.fromEntries(cases.map(name=>[name,observations[name].spanMs]))}));
