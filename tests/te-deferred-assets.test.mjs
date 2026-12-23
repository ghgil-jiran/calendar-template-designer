import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../apps/designer-studio/template-remote-persistence.js',import.meta.url),'utf8');
const id=i=>String(i).padStart(8,'0')+'-1111-4111-8111-111111111111', marker=i=>'acdl-asset://'+id(i), MiB=1048576;
function fixture(){
 const assets=[],elements=[],sizes=new Map();
 const put=(i,size)=>{sizes.set(id(i),size);return marker(i)};
 for(let i=1;i<=36;i++){
  const src=put(i,4*MiB),previewSrc=put(i+100,.08*MiB|0),assetId=id(i);
  assets.push({id:'photo-'+i,origin:'editor-monthly-photo',kind:'image',assetId,src,previewSrc,originalPreserved:true});
  elements.push({id:'frame-'+i,type:'image-frame',image:{assetId,src,previewSrc,originalPreserved:true,fit:'cover',scale:1.1}});
 }
 for(let i=37;i<=60;i++){const src=put(i,2*MiB),previewSrc=put(i+100,.08*MiB|0);assets.push({id:'unused-'+i,origin:'editor-monthly-photo',kind:'image',src,previewSrc,originalPreserved:true,assetId:id(i)})}
 const cover=put(201,100000),derivative=put(202,100000),background=put(203,200000);
 const pages=Array.from({length:28},(_,i)=>({id:'p'+i}));
 const doc={book:{pageInstances:pages,elementsByPage:Object.fromEntries(pages.map((p,i)=>[p.id,i===0?[{id:'bg',src:background}]:elements.filter((_,j)=>j%27===i-1)]))},template:{resources:{assets},thumbnail:{dataUrl:cover},savedPagePreviews:{pages:[{pageId:'p0',dataUrl:cover},{pageId:'p1',dataUrl:derivative}]}}};
 return {doc,sizes};
}
function runtime(sizes,{signFails=false}={}){
 const calls=[],stored=[];let n=0;
 const window={location:{hostname:'preview.example.com'},ACDLAdminAuth:{accessToken:()=> 'test',currentUser:()=>({id:'test-admin'})},URL:{createObjectURL:()=> 'blob:test-'+(++n)},crypto:globalThis.crypto,performance:globalThis.performance};
 window.fetch=async (path,opt={})=>{
  const url=new URL(path,'https://preview.example.com'),content=url.searchParams.get('content'),ids=url.searchParams.get('ids');calls.push({path,method:opt.method||'GET',body:opt.body});
  if(content){const size=sizes.get(content);assert.ok(size);await new Promise(r=>setTimeout(r,Math.max(1,Math.ceil(size/MiB*3))));return {ok:true,blob:async()=>({size})}}
  if(ids){if(signFails)return {ok:false,status:503,json:async()=>({})};await new Promise(r=>setTimeout(r,2));return {ok:true,json:async()=>({assets:ids.split(',').map(id=>({id,url:'https://storage.example/signed/'+id}))})}}
  if(url.pathname==='/api/templates'&&opt.method==='POST'){const body=JSON.parse(opt.body);stored.push(body.projectData);return {ok:true,json:async()=>({template:{id:'draft'},version:{id:'v2',versionNumber:2,projectData:body.projectData}})}}
  if(url.pathname==='/api/template-versions')return {ok:true,json:async()=>({versions:[{id:'v1',versionNumber:1}]})};
  if(url.pathname==='/api/template-restore')return {ok:true,json:async()=>({version:{id:'v3',projectData:stored[0]}})};
  throw Error('unexpected '+path);
 };
 vm.runInNewContext(source,{window,structuredClone,console,URL,AbortSignal});return {remote:window.ACDLTemplateRemotePersistence,calls,stored};
}
test('editor cold open defers originals and derivatives, full print resolves identical original references',async()=>{
 const {doc,sizes}=fixture(),before=runtime(sizes),after=runtime(sizes);let a,b;
 await before.remote.hydrateProjectData(doc,{onMetrics:m=>a=m});
 const opened=await after.remote.hydrateProjectData(doc,{mode:'editor',onMetrics:m=>b=m});
 assert.ok(b.downloadedBytes<a.downloadedBytes/5);assert.equal(b.deferred,85);
 assert.equal(opened.book.pageInstances.length,28);
 const frame=opened.book.elementsByPage.p1[0];assert.ok(frame.image.src.startsWith('https://storage.example'));assert.ok(frame.image.previewSrc.startsWith('blob:'));
 const saved=await after.remote.prepareProjectData(opened);
 assert.equal(JSON.stringify(saved),JSON.stringify(doc));
 const full=await after.remote.hydrateProjectData(opened,{mode:'full',reuseProject:opened});
 assert.ok(full.book.elementsByPage.p1[0].image.src.startsWith('blob:'));
 assert.equal(after.remote.canonicalAssetSource(full.book.elementsByPage.p1[0].image.src),marker(1));
 assert.equal(JSON.stringify(await after.remote.prepareProjectData(full)),JSON.stringify(doc));
 console.log('TE_COLD_OPEN_MODEL',JSON.stringify({full:a,editor:b,fixture:'synthetic network latency; not production stopwatch'}));
});
test('a shared output reference overrides the deferred classification and unsigned sources fall back to binary',async()=>{
 const {doc,sizes}=fixture();doc.book.sharedImage=marker(1);
 const {remote}=runtime(sizes,{signFails:true});assert.equal(remote.editorAssetPlan(doc).deferred.has(id(1)),false);
 let metrics;const opened=await remote.hydrateProjectData(doc,{mode:'editor',onMetrics:m=>metrics=m});
 assert.equal(metrics.deferred,0);assert.ok(opened.book.sharedImage.startsWith('blob:'));assert.ok(opened.template.resources.assets[0].src.startsWith('blob:'));
});
test('save, reopen, metadata-only history and restore preserve original and registered photos',async()=>{
 const {doc,sizes}=fixture(),{remote,calls,stored}=runtime(sizes);
 const opened=await remote.hydrateProjectData(doc,{mode:'editor'});
 opened.book.elementsByPage.p1[0].image.scale=1.2;
 const saved=await remote.save({templateId:'draft',state:'draft',projectData:opened});
 assert.equal(saved.uploadedSources.size,0);assert.equal(stored[0].book.elementsByPage.p1[0].image.src,marker(1));
 assert.equal(stored[0].template.resources.assets.length,60);
 const reopened=await remote.hydrateProjectData(saved.version.projectData,{mode:'editor',reuseProject:opened});
 assert.equal(reopened.book.elementsByPage.p1[0].image.scale,1.2);
 const history=await remote.versions('draft');assert.equal(history.versions[0].projectData,undefined);
 assert.ok(calls.some(c=>c.path.includes('metadata=1')));
 const restored=await remote.restore('draft','v1','restore test');assert.equal(restored.version.id,'v3');
 assert.equal(JSON.parse(calls.at(-1).body).versionId,'v1');
});
test('pruning excludes only detached resolver records and retains registered, referenced and unknown resources',()=>{
 const {doc,sizes}=fixture(),{remote}=runtime(sizes);
 doc.template.resources.assets.push({id:'project.asset.detached',origin:'editor',kind:'image',src:marker(401),alt:''},{id:'project.asset.linked',origin:'editor',kind:'image',src:marker(402),alt:''},{id:'project.asset.unknown',origin:'editor',kind:'image',src:marker(403),printSource:{approved:true}});
 doc.book.elementsByPage.p0.push({id:'linked',assetRef:{id:'project.asset.linked'}});
 assert.equal(remote.pruneGeneratedOrphans(doc),1);
 assert.ok(doc.template.resources.assets.some(a=>a.id==='project.asset.linked'));
 assert.ok(doc.template.resources.assets.some(a=>a.id==='project.asset.unknown'));
 assert.equal(doc.template.resources.assets.filter(a=>a.origin==='editor-monthly-photo').length,60);
});
