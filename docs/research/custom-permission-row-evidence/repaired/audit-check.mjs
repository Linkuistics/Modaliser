// Scratch-file mutations verify the auditor, never native permission behavior.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { auditSubject } from './audit.mjs';
const hash = value => createHash('sha256').update(value).digest('hex');
const bootstrap = ['LifecycleLibrary.swift', 'PermissionOnboardingWindow.swift', 'RequiredPermission.swift',
  'ModaliserAppDelegate.swift', 'main.swift', 'Scheme/root.scm'].map(p => 'Sources/Modaliser/' + p);
const outcomes = [];
function check(name, mutate, expected) {
  const repo = mkdtempSync(join(tmpdir(), 'permission-subject-audit-'));
  const put = (path, value) => { mkdirSync(dirname(join(repo,path)), { recursive: true }); writeFileSync(join(repo,path), value); };
  const json = (path, value) => put(path, JSON.stringify(value));
  const before = Object.fromEntries([...bootstrap, 'Package.swift', 'Package.resolved', '.build/workspace-state.json',
    '.build/checkouts/dependency/source.swift', 'Sources/Modaliser/SchemeEngine.swift'].map(p => {
    const bytes = p.endsWith('SchemeEngine.swift') ? '        // Register primitive libraries' : p;
    put(p,bytes); return [p,hash(bytes)];
  }));
  const native = 'Sources/Modaliser/Injected.swift';
  const subject = { replacements: { [native]: 'Native.swift' } };
  put('origin/Native.swift','native'); json('origin/subject.json',subject);
  const during = {...before, [native]:hash('native')};
  during['Sources/Modaliser/SchemeEngine.swift'] = hash('        try context.libraries.register(libraryType: FocusEventExperimentLibrary.self)\n        try context.environment.import(FocusEventExperimentLibrary.name)\n        // Register primitive libraries');
  put('binary','compiled');
  const build = {variant:'candidate',status:0,before,during,binary:join(repo,'binary'),binarySHA256:hash('compiled')};
  json('origin/repaired-build.json',build); json('origin/rejected-build.json',build);
  const files = ['Native.swift','subject.json','repaired-build.json','rejected-build.json'].map(n=>{
    const source='origin/'+n, copy='baseline/'+n, bytes=readFileSync(join(repo,source));
    put(copy,bytes); return {source,copy,sha256:hash(bytes)};
  });
  const map={schema:1,scopes:['baseline'],sourceScopes:['origin'],files,subject:'baseline/subject.json',repairedBuild:'baseline/repaired-build.json',rejectedBuild:'baseline/rejected-build.json'};
  mutate({repo,put,json,map,build,subject,files});
  try {
    if(expected) {
      const result=auditSubject(repo,map);
      assert.equal(result.copyVerified,true); assert.equal(result.bootstrap.length,6);
      assert.equal(result.binaries.every(b=>b.available),name !== 'missing-temporary-binary');
      assert.equal(result.nativeAdmission,false); assert.equal(result.nativeQualification,false);
    } else assert.throws(()=>auditSubject(repo,map),undefined,name);
    outcomes.push({name,passed:true});
  } finally { rmSync(repo,{recursive:true,force:true}); }
}
check('complete-subject',()=>{},true);
check('changed-copy',({put})=>put('baseline/Native.swift','changed'),false);
check('changed-origin',({put})=>put('origin/Native.swift','changed'),false);
check('missing-copy',({repo})=>rmSync(join(repo,'baseline/Native.swift')),false);
check('extra-copy',({put})=>put('baseline/unlisted.swift','extra'),false);
check('extra-origin',({put})=>put('origin/unlisted.swift','extra'),false);
check('duplicate-copy',({map})=>map.files.push(map.files[0]),false);
check('bootstrap-source-drift',({put})=>put(bootstrap[0],'changed'),false);
check('dependency-drift',({put})=>put('.build/checkouts/dependency/source.swift','changed'),false);
check('extra-build-source',({put})=>put('Sources/Modaliser/Extra.swift','extra'),false);
check('binary-mismatch',({put})=>put('binary','wrong executable'),false);
check('missing-temporary-binary',({repo})=>rmSync(join(repo,'binary')),true);
function rewrite({put,json,map},name,value) {
  const bytes=JSON.stringify(value); put('origin/'+name,bytes); put('baseline/'+name,bytes);
  map.files.find(f=>f.copy==='baseline/'+name).sha256=hash(bytes);
}
check('rejected-bootstrap-mismatch',c=>{const b=structuredClone(c.build);b.before[bootstrap[0]]=hash('different');rewrite(c,'rejected-build.json',b);},false);
check('compiled-replacement-mismatch',c=>{c.build.during['Sources/Modaliser/Injected.swift']=hash('other');rewrite(c,'repaired-build.json',c.build);},false);
check('unmapped-replacement',c=>{c.subject.replacements['Sources/Modaliser/Injected.swift']='unlisted.swift';rewrite(c,'subject.json',c.subject);},false);
check('unexpected-compiled-input',c=>{c.build.during['extra']=hash('extra');rewrite(c,'repaired-build.json',c.build);},false);
check('bootstrap-replacement',c=>{c.subject.replacements[bootstrap[0]]='Native.swift';rewrite(c,'subject.json',c.subject);},false);
check('missing-bootstrap-everywhere',c=>{
  rmSync(join(c.repo,bootstrap[0]));delete c.build.before[bootstrap[0]];delete c.build.during[bootstrap[0]];
  rewrite(c,'repaired-build.json',c.build);rewrite(c,'rejected-build.json',c.build);
},false);
console.log(JSON.stringify({scope:'synthetic file provenance only',outcomes,nativeQualification:false},null,2));
