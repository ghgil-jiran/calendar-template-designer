import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const remoteCode=fs.readFileSync(new URL('../apps/designer-studio/template-remote-persistence.js',import.meta.url),'utf8');
const perfCode=fs.readFileSync(new URL('../apps/designer-studio/template-save-performance.js',import.meta.url),'utf8');
const marker=id=>'acdl-asset://'+id;
const ids=Array.from({length:82},(_,i)=>String(i+1).padStart(8,'0')+'-1111-4111-8111-111111111111');
function fixture(){
 const calls=[];let nextUrl=0;
 const root={location:{hostname:'fixture.invalid'},crypto:globalThis.crypto,ACDLAdminAuth:{accessToken:()=> 'fixture'},fetch:async(path,options={})=>{
  calls.push({path,method:options.method||'GET'});
  const url=new URL(path,'https://fixture.invalid');
  if(url.searchParams.has('content'))return new Response(new Blob([Uint8Array.of(1,2,3)],{type:'image/png'}));
  if(path.startsWith('data:'))return fetch(path);
  if(path==='/api/template-assets'&&options.method==='POST')return Response.json({asset:{id:ids[81]}});
  if(path==='/api/templates'&&options.method==='POST')return Response.json({template:{id:'fixture'},version:{projectData:JSON.parse(options.body).projectData}});
  throw Error('Unexpected '+path);
 },URL:{createObjectURL:()=> 'blob:fixture-'+(++nextUrl)},performance};
 const context={window:root,structuredClone,URL,Map,Set,Promise,TextEncoder,Uint8Array,performance,console};
 vm.runInNewContext(remoteCode,context);vm.runInNewContext(perfCode,context);
 return {root,calls,remote:root.ACDLTemplateRemotePersistence,perf:root.ACDLTemplateSavePerformance};
}
function document(){return {settings:{year:2027},template:{remoteVersionNumber:1,metadata:{name:'fixture'},masters:{calendar:{font:'A'}},resources:{}},book:{pageInstances:Array.from({length:28},(_,i)=>({id:'p'+i,role:i===0?'cover-front':i===1?'cover-back':i===2?'school-symbols':i===27?'back-cover':i%2?'monthly-front':'monthly-back'})),elementsByPage:Object.fromEntries(Array.from({length:28},(_,i)=>['p'+i,[{id:'e'+i,text:'original'}]]))}};}
test('82 immutable assets are downloaded once, reopening and save rehydration reuse them',async()=>{
 const {remote,calls}=fixture(),source={template:{resources:{}},book:{elementsByPage:{cover:ids.map(id=>({src:marker(id)}))}}};
 const first=await remote.hydrateProjectData(source);assert.equal(calls.length,82);
 calls.length=0;const reopened=await remote.hydrateProjectData(source);assert.equal(calls.length,0);
 reopened.book.elementsByPage.cover[0].x=10;
 const result=await remote.save({state:'draft',projectData:reopened});assert.equal(calls.filter(c=>c.path==='/api/template-assets').length,0);
 calls.length=0;await remote.hydrateProjectData(result.version.projectData,{reuseProject:reopened,uploadedSources:result.uploadedSources});assert.equal(calls.length,0);
 assert.match(first.book.elementsByPage.cover[0].src,/^blob:/);
});
test('publication reuses certified pages and invalidates single-page and global edits',async()=>{
 const {perf}=fixture(),p=document();let captures=0;
 const capture=async(_,index)=>{captures++;return 'data:image/png;base64,'+index};
 await perf.refresh(p,{capture});assert.equal(captures,8);
 captures=0;await perf.refresh(p,{capture,all:true});assert.equal(captures,20);
 captures=0;await perf.refresh(p,{capture,all:true});assert.equal(captures,0);
 p.book.elementsByPage.p9[0].text='changed';captures=0;await perf.refresh(p,{capture,all:true});assert.equal(captures,1);
 p.template.masters.calendar.font='B';captures=0;await perf.refresh(p,{capture,all:true});assert.equal(captures,28);
 p.settings.year=2028;captures=0;await perf.refresh(p,{capture,all:true});assert.equal(captures,28);
});
test('only valid preview certificates survive canonical asset conversion',async()=>{
 const {perf,remote,calls}=fixture(),p=document();
 p.book.elementsByPage.p0[0].src='data:image/png;base64,AQID';
 const capture=async()=> 'data:image/png;base64,BQYH';
 await perf.refresh(p,{capture});
 const before=await perf.fingerprints(p);
 const result=await remote.save({state:'draft',projectData:p});
 const saved=result.version.projectData,after=await perf.fingerprints(saved);
 assert.notEqual(before.get('p0'),after.get('p0'));
 assert.ok(saved.template.savedPagePreviews.pages.every(e=>e.fingerprint===after.get(e.pageId)));
 const hydrated=await remote.hydrateProjectData(saved,{uploadedSources:result.uploadedSources});
 assert.equal((await perf.fingerprints(hydrated)).get('p0'),after.get('p0'));
});
test('signatures detect actual edits, not generated timestamps; deleted pages are removed',async()=>{
 const {perf}=fixture(),p=document(),capture=async()=> 'data:image/png;base64,AQID';
 const first=await perf.signature(p);await perf.refresh(p,{capture});assert.equal(await perf.signature(p),first);
 p.book.elementsByPage.p3[0].text='new';assert.notEqual(await perf.signature(p),first);
 p.book.pageInstances.splice(3,1);delete p.book.elementsByPage.p3;await perf.refresh(p,{capture,all:true});assert.ok(!p.template.savedPagePreviews.pages.some(e=>e.pageId==='p3'));
});
